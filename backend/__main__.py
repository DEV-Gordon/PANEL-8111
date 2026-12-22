"""Arranque.

  python -m backend                       lee el juego en vivo (y graba los vuelos en grabaciones/)
  python -m backend --replay ultima       reproduce la última grabación (o una ruta) en vez del juego
  python -m backend --replay X --speed 2  ...al doble de velocidad; --once para no repetirla
"""
import argparse
import logging
import socket

import uvicorn

from . import app as appmod
from .app import CFG, app
from .grabacion import resolve


def lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    ap = argparse.ArgumentParser(prog="python -m backend")
    ap.add_argument("--replay", metavar="GRABACION", help="'ultima' o la ruta de un .jsonl.gz de grabaciones/")
    ap.add_argument("--speed", type=float, default=1.0, help="velocidad de reproducción (1 = tiempo real)")
    ap.add_argument("--once", action="store_true", help="reproducir una sola vez (por defecto se repite)")
    ap.add_argument("--port", type=int, help="puerto de escucha (por defecto el de config.json)")
    args = ap.parse_args()
    if args.replay:
        path = resolve(args.replay, appmod.ROOT / CFG.get("record_dir", "grabaciones"))
        appmod.MODE.update(replay=path, speed=max(0.1, args.speed), loop=not args.once)
        appmod.REC = None  # no grabar mientras se reproduce
        print(f"\n  REPRODUCIENDO {path.name} (x{args.speed}). No se mandan teclas al juego.")
    port = args.port or CFG["listen_port"]
    print(f"\n  Panel 8111 listo. En la tablet abre / On the tablet open:  http://{lan_ip()}:{port}")
    if not args.replay:
        print(f"  PIN:  {appmod.ACCESS.pin}   (una vez por tablet / once per tablet)")
    print()
    uvicorn.run(app, host=CFG["listen_host"], port=port, log_level="warning")
