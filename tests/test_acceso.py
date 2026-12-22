"""Prueba del PIN y del origen de la conexión, sin juego y sin pulsar teclas.

  .venv\\Scripts\\python tests\\test_acceso.py
"""
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient  # noqa: E402
from starlette.websockets import WebSocketDisconnect  # noqa: E402

from backend import acceso, app as appmod, config  # noqa: E402
from backend.keys import clean_combo  # noqa: E402

sent = []


class FakeKeys:
    mapping = {"gear": "g"}

    def set_mapping(self, m):
        self.mapping = {k: v for k, v in m.items() if v}

    def allowed(self, a):
        return a in self.mapping

    def press(self, a):
        sent.append(a)
        return True, ""


bad = 0


def ok(name, cond):
    global bad
    bad += not cond
    print("OK    " if cond else "FALLO ", name)


def ask(ws, **msg):
    ws.send_text(json.dumps(msg))
    return json.loads(ws.receive_text())


with tempfile.TemporaryDirectory() as d:
    f = Path(d) / "acceso.json"
    appmod.ACCESS = a = acceso.Access(f)
    appmod.KEYS = FakeKeys()
    c = TestClient(appmod.app)  # sin "with": no arranca la lectura del juego
    wrong = "000000" if a.pin != "000000" else "111111"
    ok("PIN de 6 cifras y guardado", len(a.pin) == 6 and a.pin.isdigit() and acceso.Access(f).pin == a.pin)
    try:
        with c.websocket_connect("/ws", headers={"origin": "http://otra-pagina.example"}):
            pass
        ok("rechaza otra página", False)
    except WebSocketDisconnect:
        ok("rechaza otra página", True)
    with c.websocket_connect("/ws", headers={"origin": "http://testserver"}) as ws:
        ok("sin llave no está autorizada", ask(ws, type="auth", token="")["ok"] is False)
        r = ask(ws, type="key", action="gear", id=1)
        ok("sin PIN no pulsa", r["sent"] is False and r["error"] == "falta el PIN" and not sent)
        ok("PIN incorrecto", ask(ws, type="pair", pin=wrong) == {"type": "auth", "ok": False, "error": "pin"})
        ws.send_text("[1,2]")  # basura: no debe cortar la conexión
        r = ask(ws, type="pair", pin=a.pin)
        token = r.get("token")
        ok("PIN correcto da llave", r["ok"] and bool(token))
        ok("con PIN pulsa", ask(ws, type="key", action="gear", id=2)["sent"] and sent == ["gear"])
        ok("fuera de la lista no", ask(ws, type="key", action="fire", id=3)["error"] == "no permitida" and sent == ["gear"])
    ok("la llave no queda en el archivo", token not in f.read_text(encoding="utf-8"))
    appmod.ACCESS = a = acceso.Access(f)  # como al reiniciar el backend
    with c.websocket_connect("/ws") as ws:
        ok("tras reiniciar no pide PIN", ask(ws, type="auth", token=token)["ok"] and ask(ws, type="key", action="gear", id=4)["sent"])
    # menú de teclas: config.json de prueba, no el de verdad
    cf = Path(d) / "config.json"
    cf.write_text('{"wt_port": 8111, "keys": {"gear": "k"}}', encoding="utf-8")
    real, config.ROOT = config.ROOT, Path(d)
    appmod.CFG = config.load_config()
    appmod.KEYS.set_mapping(appmod.CFG["keys"])
    before = cf.read_text(encoding="utf-8")
    with c.websocket_connect("/ws") as ws:
        ok("teclas: sin PIN no", ask(ws, type="keys_set", keys={"gear": "p"})["error"] == "pin" and cf.read_text(encoding="utf-8") == before)
        ask(ws, type="auth", token=token)
        r = ask(ws, type="keys_get")
        ok("teclas: las suyas sobre las de fábrica", r["keys"]["gear"] == "k" and r["keys"]["flaps"] == "f" and r["def"]["gear"] == "g")
        bad_sets = [{"gear": "win+r"}, {"gear": "alt+f4"}, {"fire": "a"}, {"gear": "mouse_left"}, {"gear": "a+b+c+d"}, {"gear": 5}, {"gear": "p", "flaps": "??"}, {}, None]
        ok("teclas: rechaza las malas y no guarda nada", all(ask(ws, type="keys_set", keys=k).get("error") == "bad" for k in bad_sets) and cf.read_text(encoding="utf-8") == before)
    ok("teclas: orden normal", clean_combo("Z + ALT+mouse_middle") == "alt+z+mouse_middle" and clean_combo("") == "")
    # el aviso va a todas las conexiones; se comprueba sin depender del orden de llegada
    ok("teclas: cambia, quita y guarda", appmod._set_keys({"gear": "o+ctrl", "flaps": ""}) is None and appmod.KEYS.mapping["gear"] == "ctrl+o" and "flaps" not in appmod.KEYS.mapping)
    j = json.loads(cf.read_text(encoding="utf-8"))
    ok("teclas: respeta el resto de config.json", j["wt_port"] == 8111 and j["keys"]["gear"] == "ctrl+o" and config.load_config()["keys"]["flaps"] == "")
    # botones libres
    ok("libres: nombre, tecla y doble toque", appmod._set_keys({"macro_1": "alt+f9"}, {"macro_1": {"name": " REC ", "confirm": True}}) is None
       and config.load_config()["macros"]["macro_1"] == {"name": "REC", "confirm": True} and appmod.KEYS.mapping["macro_1"] == "alt+f9")
    before = cf.read_text(encoding="utf-8")
    bad_macros = [{"macro_1": {"name": "SIETE77"}}, {"macro_6": {"name": "A"}}, {"macro_1": {"name": 3}}, {"macro_1": {"name": "A\nB"}}, {"macro_1": {"name": "A", "confirm": "si"}}, ["x"]]
    ok("libres: rechaza lo malo", all(appmod._set_keys({"macro_1": "a"}, b) == "bad" for b in bad_macros) and cf.read_text(encoding="utf-8") == before)
    appmod._set_keys({"gear": "g"})
    ok("libres: cambiar otra tecla no los toca", config.load_config()["macros"]["macro_1"]["name"] == "REC")
    config.ROOT = real
    with c.websocket_connect("/ws") as ws:
        ok("llave inventada no vale", ask(ws, type="auth", token="abc")["ok"] is False)
        rs = [ask(ws, type="pair", pin=wrong) for _ in range(acceso.MAX_FAILS)]
        ok("5 fallos: espera", rs[-1]["error"] == "wait")
        ok("en la espera ni el PIN bueno", ask(ws, type="pair", pin=a.pin).get("error") == "wait")
        a.until = 0
        ok("pasada la espera, sí", ask(ws, type="pair", pin=a.pin)["ok"])
print("\nTodo bien" if not bad else f"\n{bad} fallos")
sys.exit(bool(bad))
