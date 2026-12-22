"""Grabar y reproducir vuelos.

Grabación: cada mensaje que el backend manda a la tablet se guarda tal cual, una línea JSON por mensaje,
en grabaciones/AAAA-MM-DD_HHMMSS.jsonl.gz. Se abre un archivo al llegar el primer dato de vuelo válido
y se cierra tras `idle` segundos sin datos válidos (fin de partida, hangar). La imagen del mapa va en
la misma grabación como {"type": "map_img", ...} para poder reproducir sin el juego.
Se guardan las últimas `keep` grabaciones (~30 MB por hora de vuelo).

Reproducción: replay() vuelve a mandar esos mensajes con sus tiempos originales (o más rápido con
speed; los huecos de más de 1 s se saltan), como si vinieran del juego. Durante la reproducción no se pulsan teclas (ver app.py).
"""
import asyncio
import base64
import gzip
import json
import logging
import time
from pathlib import Path

log = logging.getLogger("panel8111.grabacion")


class Recorder:
    def __init__(self, folder: Path, keep: int = 20, idle: float = 30.0):
        self.folder = Path(folder)
        self.keep = keep
        self.idle = idle
        self.fh = None
        self.path: Path | None = None
        self.last_valid = 0.0
        self.map_line: str | None = None  # imagen del mapa vigente, para repetirla al abrir archivo

    def _open(self) -> None:
        self.folder.mkdir(parents=True, exist_ok=True)
        self.path = self.folder / time.strftime("%Y-%m-%d_%H%M%S.jsonl.gz")
        self.fh = gzip.open(self.path, "at", encoding="utf-8", compresslevel=5)
        log.info("grabando en %s", self.path)
        if self.map_line:
            self.fh.write(self.map_line + "\n")
        old = sorted(self.folder.glob("*.jsonl.gz"))[: -self.keep]
        for p in old:
            try:
                p.unlink()
            except OSError:
                pass

    def close(self) -> None:
        if self.fh:
            self.fh.close()
            log.info("grabación cerrada: %s", self.path)
        self.fh = None

    def write(self, msg: str, valid: bool) -> None:
        now = time.monotonic()
        if valid:
            self.last_valid = now
            if not self.fh:
                self._open()
        elif self.fh and now - self.last_valid > self.idle:
            self.close()
        if self.fh:
            self.fh.write(msg + "\n")

    def map_img(self, gen, content_type: str, data: bytes) -> None:
        self.map_line = json.dumps({"type": "map_img", "gen": gen, "ct": content_type,
                                    "b64": base64.b64encode(data).decode("ascii")})
        if self.fh:
            self.fh.write(self.map_line + "\n")


def resolve(arg: str, folder: Path) -> Path:
    """'ultima' = la grabación más reciente; si no, una ruta (relativa a la carpeta o al proyecto)."""
    if arg in ("ultima", "última", "last"):
        files = sorted(Path(folder).glob("*.jsonl.gz"))
        if not files:
            raise SystemExit(f"No hay grabaciones en {folder}")
        return files[-1]
    p = Path(arg)
    if not p.exists() and (Path(folder) / arg).exists():
        p = Path(folder) / arg
    if not p.exists():
        raise SystemExit(f"No existe la grabación {arg}")
    return p


async def replay(path: Path, speed: float, loop: bool, broadcast, latest: dict, map_img: dict,
                 hud: dict | None = None, mission: dict | None = None) -> None:
    """Manda la grabación a la tablet con los tiempos originales (los huecos de más de 1 s se saltan)."""
    name = path.name
    while True:
        log.info("reproduciendo %s (x%s)", name, speed)
        prev_t = None
        base = None  # (hora real, t grabado) de referencia: cada mensaje sale a su hora, sin acumular retraso
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            for line in fh:
                try:
                    d = json.loads(line)
                except ValueError:
                    continue
                if d.get("type") == "map_img":
                    map_img.update(gen=d["gen"], bytes=base64.b64decode(d["b64"]), type=d.get("ct", "image/jpeg"))
                    continue
                t = d.get("t")
                if isinstance(t, (int, float)):
                    now = time.monotonic()
                    if base is None or prev_t is None or not (0 <= t - prev_t <= 1.0):
                        base = (now, t)  # inicio, salto atrás o hueco de más de 1 s: se reprograma desde aquí
                    wait = base[0] + (t - base[1]) / speed - now
                    if wait > 0:
                        await asyncio.sleep(wait)
                    prev_t = t
                d["replay"] = name
                kind = d.get("type")
                if kind == "st":
                    latest["state"] = d.get("state")
                elif kind == "hud":
                    if hud is not None:
                        for k in ("events", "damage"):
                            hud[k] = (hud[k] + (d.get(k) or []))[-30:]
                elif kind == "mission":
                    if mission is not None:
                        mission.update(data=d.get("mission"), raw=None)
                else:
                    latest.clear()
                    latest.update(d)
                await broadcast(json.dumps(d))
        if not loop:
            log.info("fin de la reproducción")
            return
        await asyncio.sleep(1.0)
