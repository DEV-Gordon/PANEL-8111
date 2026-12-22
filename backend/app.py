"""Backend del panel: lee el 8111 de War Thunder y lo reparte a la tablet.

- Sondea /state, /indicators, /map_obj.json y /map_info.json (poll_hz veces por segundo).
- Cuando cambia map_info["map_generation"] vuelve a bajar /map.img (el mapa de la partida).
- Envía cada lectura a los clientes por WebSocket en /ws.
- Recibe por el mismo WebSocket {"type": "key", "action": "gear"} y pulsa la tecla
  solo si la acción está en la lista blanca de config.json.
- Lee /hudmsg cada 1 s (solo lo nuevo, con lastEvt/lastDmg) y /mission.json cada 2,5 s y los manda como
  {"type": "hud", ...} y {"type": "mission", ...}. Al conectarse una tablet recibe lo último de ambos.
- Sirve el frontend (carpeta frontend/) en la raíz.
- Graba los vuelos en grabaciones/ (ver grabacion.py) y, con `python -m backend --replay ultima`,
  reproduce una grabación en lugar de leer el juego (en ese modo no se pulsa ninguna tecla).
"""
import asyncio
import contextlib
import ctypes
import json
import logging
import sys
import time

import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .acceso import Access, same_origin
from .config import DEFAULT_KEYS, MACROS, ROOT, clean_macro, load_config, save_keys
from .grabacion import Recorder, replay
from .keys import KeySender, clean_combo

log = logging.getLogger("panel8111")
CFG = load_config()
KEYS = KeySender(CFG.get("keys", {}), CFG.get("wt_window", "War Thunder"))
ACCESS = Access(ROOT / "acceso.json")
BASE = f"http://{CFG['wt_host']}:{CFG['wt_port']}"
ROUTES = {"state": "/state", "indicators": "/indicators", "map_obj": "/map_obj.json", "map_info": "/map_info.json"}

latest: dict = {"online": False}
clients: set[WebSocket] = set()
map_img: dict = {"gen": None, "bytes": None, "type": "image/jpeg"}
# Modo de arranque: __main__ pone aquí la grabación a reproducir (None = leer el juego en vivo).
# Mensajes del HUD (últimos 30) y misión. Formato real (muestras/hudmsg_*.json, mission_*.json):
# hudmsg = {"events": [...], "damage": [...]}, cada uno {"id", "msg", "sender", "enemy", "mode", "time"};
# mission = {"status": "running", "objectives": [{"primary", "status", "text"}]}.
HUD_KEEP = 30
hud: dict = {"evt": 0, "dmg": 0, "events": [], "damage": []}
mission: dict = {"data": None, "raw": None}
MODE: dict = {"replay": None, "speed": 1.0, "loop": True}
REC = Recorder(ROOT / CFG.get("record_dir", "grabaciones"), keep=CFG.get("record_keep", 20)) if CFG.get("record", True) else None


def _json(r: httpx.Response):
    try:
        return r.json()
    except ValueError:
        return None


def _keys_msg() -> str:
    """Teclas actuales y de fábrica, para el menú de teclas de la tablet."""
    return json.dumps({"type": "keys", "keys": {a: KEYS.mapping.get(a, "") for a in DEFAULT_KEYS}, "def": DEFAULT_KEYS, "macros": CFG["macros"]})


def _set_keys(new, macros=None) -> str | None:
    """Cambia teclas y botones libres (todo lo que venga o nada), las guarda en config.json y valen al momento. Devuelve el error o None."""
    if not isinstance(new, dict) or not new or not set(new) <= set(DEFAULT_KEYS):
        return "bad"
    clean = {a: clean_combo(c) for a, c in new.items()}
    if None in clean.values():
        return "bad"
    macros = {} if macros is None else macros
    if not isinstance(macros, dict) or not set(macros) <= set(MACROS):
        return "bad"
    names = {a: clean_macro(m) for a, m in macros.items()}
    if None in names.values():
        return "bad"
    keys = {**CFG["keys"], **clean}
    names = {**CFG["macros"], **names}
    try:
        save_keys(keys, names)
    except (OSError, ValueError):
        log.exception("no se pudo guardar config.json")
        return "save"
    CFG["keys"] = keys
    CFG["macros"] = names
    KEYS.set_mapping(keys)
    log.info("teclas cambiadas: %s", ", ".join(f"{a} = {c or 'sin tecla'}" for a, c in clean.items()))
    return None


async def _broadcast(msg: str) -> None:
    for ws in list(clients):
        try:
            await ws.send_text(msg)
        except Exception:
            clients.discard(ws)


async def _emit(msg: str, state) -> None:
    """Manda a la tablet y, si está activada, graba (solo mientras hay datos de vuelo válidos)."""
    await _broadcast(msg)
    if REC:
        try:
            REC.write(msg, bool(state) and state.get("valid") is not False)
        except Exception:
            log.exception("no se pudo grabar")


def _hud_reset() -> None:
    hud.update(evt=0, dmg=0, events=[], damage=[])


async def _poll_hud(client) -> None:
    """Trae solo los mensajes nuevos del HUD y los manda."""
    r = await client.get(BASE + "/hudmsg", params={"lastEvt": hud["evt"], "lastDmg": hud["dmg"]})
    d = _json(r)
    if not isinstance(d, dict):
        return
    new = {}
    for key, last in (("events", "evt"), ("damage", "dmg")):
        items = [m for m in (d.get(key) or []) if isinstance(m, dict) and isinstance(m.get("id"), int) and m["id"] > hud[last]]
        if items:
            hud[last] = max(m["id"] for m in items)
            hud[key] = (hud[key] + items)[-HUD_KEEP:]
        new[key] = items[-HUD_KEEP:]
    if new["events"] or new["damage"]:
        await _emit(json.dumps({"type": "hud", "t": time.time(), **new}), None)


async def _poll_mission(client) -> None:
    r = await client.get(BASE + "/mission.json")
    if r.status_code != 200 or r.text == mission["raw"]:
        return
    d = _json(r)
    if not isinstance(d, dict):
        return
    mission.update(data=d, raw=r.text)
    await _emit(json.dumps({"type": "mission", "t": time.time(), "mission": d}), None)


async def poll_loop() -> None:
    # /state va al ritmo del juego (~50 por segundo): tras cada muestra nueva se espera un poco y luego se
    # pregunta hasta que cambie, así no se pierden muestras ni se mandan repetidas. Va sola, como
    # {"type": "st", ...} (~450 bytes). Cada 1/poll_hz s se leen también las demás rutas y se manda el
    # paquete completo. Las pausas cortas dependen del temporizador de 1 ms que pide lifespan().
    full_period = 1 / max(1, CFG["poll_hz"])
    # state_hz 50 = cada muestra del juego. Más bajo (p. ej. 25) gasta menos CPU pero el alabeo es menos fino.
    gap = max(0.012, 1 / max(1, CFG.get("state_hz", 50)) - 0.008)
    last_full = 0.0
    last_state = None
    last_hud = last_mis = 0.0

    async def get(client, path):
        r = await client.get(BASE + path)
        return r, time.time()  # hora de llegada (la de /state se usa para integrar el alabeo)

    async with httpx.AsyncClient(timeout=0.5) as client:
        while True:
            try:
                if time.monotonic() - last_full >= full_period:
                    last_full = time.monotonic()
                    res = await asyncio.gather(*(get(client, p) for p in ROUTES.values()))
                    data = {"online": True, "t": res[0][1]}
                    data.update({k: _json(r) for k, (r, _t) in zip(ROUTES, res)})
                    last_state = res[0][0].text
                    gen = (data.get("map_info") or {}).get("map_generation")
                    if gen is not None and map_img["gen"] is not None and gen != map_img["gen"]:
                        _hud_reset()  # otra partida: los ids del HUD vuelven a empezar
                        mission.update(data=None, raw=None)
                    if gen is not None and gen != map_img["gen"]:
                        try:
                            r = await client.get(f"{BASE}/map.img", params={"gen": gen}, timeout=3.0)
                            if r.status_code == 200 and r.content:
                                map_img.update(gen=gen, bytes=r.content, type=r.headers.get("content-type", "image/jpeg"))
                                if REC:
                                    REC.map_img(gen, map_img["type"], r.content)
                        except httpx.HTTPError:
                            pass  # el mapa se reintenta en la próxima vuelta; no tira la telemetría ya leída
                    data["map_gen"] = map_img["gen"]
                    latest.clear()
                    latest.update(data)
                    await _emit(json.dumps(data), data.get("state"))
                    now = time.monotonic()
                    if now - last_hud >= 1.0:
                        last_hud = now
                        with contextlib.suppress(httpx.HTTPError):
                            await _poll_hud(client)
                    if now - last_mis >= 2.5:
                        last_mis = now
                        with contextlib.suppress(httpx.HTTPError):
                            await _poll_mission(client)
                    continue
                r, t = await get(client, ROUTES["state"])
                if r.text == last_state:
                    await asyncio.sleep(0.005)  # todavía no hay muestra nueva: preguntar enseguida otra vez
                    continue
                last_state = r.text
                st = _json(r)
                latest["state"] = st
                await _emit(json.dumps({"type": "st", "online": True, "t": t, "state": st}), st)
                await asyncio.sleep(gap)  # la próxima muestra del juego llega en ~20 ms
            except httpx.HTTPError as e:
                data = {"online": False, "error": type(e).__name__, "t": time.time()}
                latest.clear()
                latest.update(data)
                await _emit(json.dumps(data), None)
                last_full = time.monotonic()
                await asyncio.sleep(full_period)


@contextlib.asynccontextmanager
async def lifespan(_app: FastAPI):
    # En Windows una pausa dura como mínimo ~15 ms salvo que se pida resolución de 1 ms (timeBeginPeriod,
    # solo mientras corre este proceso). Sin esto se pierden muestras en vivo y la reproducción va lenta.
    if sys.platform == "win32":
        with contextlib.suppress(Exception):
            ctypes.windll.winmm.timeBeginPeriod(1)
    if MODE["replay"]:
        task = asyncio.create_task(replay(MODE["replay"], MODE["speed"], MODE["loop"], _broadcast, latest, map_img, hud, mission))
    else:
        task = asyncio.create_task(poll_loop())
    yield
    task.cancel()
    if REC:
        REC.close()


app = FastAPI(lifespan=lifespan)


@app.middleware("http")
async def no_cache(request, call_next):
    """Que la tablet pida siempre la última versión del panel (si no, Chrome reusa el JS viejo de la caché)."""
    resp = await call_next(request)
    if not request.url.path.startswith("/map.img"):
        resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.get("/api/latest")
async def api_latest():
    return JSONResponse(latest)


@app.get("/api/keys")
async def api_keys():
    return {"actions": sorted(KEYS.mapping), "macros": CFG["macros"]}


@app.get("/map.img")
async def get_map_img():
    if not map_img["bytes"]:
        return Response(status_code=404)
    return Response(map_img["bytes"], media_type=map_img["type"], headers={"Cache-Control": "no-store"})


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    if not same_origin(ws.headers.get("origin"), ws.headers.get("host")):
        await ws.close(code=1008)  # una página de otro sitio abierta en un navegador de la red
        return
    await ws.accept()
    authed = False  # esta conexión ya mostró una llave válida o el PIN
    # lo último del HUD y de la misión, para que la franja no arranque vacía
    if hud["events"] or hud["damage"]:
        await ws.send_text(json.dumps({"type": "hud", "t": time.time(), "events": hud["events"], "damage": hud["damage"]}))
    if mission["data"]:
        await ws.send_text(json.dumps({"type": "mission", "t": time.time(), "mission": mission["data"]}))
    clients.add(ws)
    try:
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except ValueError:
                continue
            if not isinstance(msg, dict):
                continue
            if msg.get("type") == "auth":
                authed = ACCESS.check(msg.get("token"))
                # en reproducción no se mandan teclas: no hace falta pedir el PIN
                await ws.send_text(json.dumps({"type": "auth", "ok": authed or bool(MODE["replay"])}))
            elif msg.get("type") == "pair":
                res = ACCESS.pair(msg.get("pin", ""))
                authed = authed or res["ok"]
                await ws.send_text(json.dumps({"type": "auth", **res}))
            elif msg.get("type") in ("keys_get", "keys_set"):
                if not authed:
                    await ws.send_text(json.dumps({"type": "keys_err", "error": "pin"}))
                elif msg["type"] == "keys_get":
                    await ws.send_text(_keys_msg())
                elif err := _set_keys(msg.get("keys"), msg.get("macros")):
                    await ws.send_text(json.dumps({"type": "keys_err", "error": err}))
                else:
                    await _broadcast(_keys_msg())  # a todas las tablets: el botón se atenúa o se enciende en cada una
            elif msg.get("type") == "key":
                action = str(msg.get("action", ""))
                if MODE["replay"]:
                    sent, why = False, "reproducción: no se mandan teclas"
                elif not authed:
                    sent, why = False, "falta el PIN"
                elif KEYS.allowed(action):
                    sent, why = await asyncio.to_thread(KEYS.press, action)
                else:
                    sent, why = False, "no permitida"
                await ws.send_text(json.dumps({"type": "key_ack", "id": msg.get("id"), "action": action, "sent": sent, "error": why}))
    except WebSocketDisconnect:
        pass
    finally:
        clients.discard(ws)


app.mount("/", StaticFiles(directory=ROOT / "frontend", html=True), name="frontend")
