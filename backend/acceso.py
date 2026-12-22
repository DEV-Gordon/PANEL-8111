"""Quién puede mandar teclas.

Ver el panel es libre en la red local; para mandar teclas la tablet tiene que escribir una vez el PIN, que se crea solo
la primera vez y sale en la consola. A cambio recibe una llave larga que guarda ella; aquí queda solo su hash.
Todo está en acceso.json (raíz del proyecto, no se publica). Borrarlo y reiniciar = PIN nuevo y todas las tablets fuera.
"""
import hashlib
import hmac
import json
import logging
import secrets
import time
from pathlib import Path
from urllib.parse import urlsplit

log = logging.getLogger("panel8111.acceso")
MAX_FAILS = 5      # fallos seguidos antes de la espera
LOCK_S = 60        # espera en segundos
MAX_TOKENS = 20    # tablets recordadas (las más nuevas)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def same_origin(origin: str | None, host: str | None) -> bool:
    """False si la conexión viene de una página de otro sitio. Sin Origin no es un navegador: vale (igual necesita el PIN)."""
    return origin is None or (bool(host) and urlsplit(origin).netloc.lower() == host.lower())


class Access:
    def __init__(self, path: Path):
        self.path = path
        self.fails = 0
        self.until = 0.0
        data = {}
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            pass
        except (OSError, ValueError):
            log.warning("%s no se puede leer: se crea un PIN nuevo", path.name)
        if not isinstance(data, dict):
            data = {}
        pin, tokens = data.get("pin"), data.get("tokens")
        self.tokens: list[str] = [t for t in tokens if isinstance(t, str)] if isinstance(tokens, list) else []
        ok = isinstance(pin, str) and len(pin) == 6 and pin.isascii() and pin.isdigit()
        self.pin: str = pin if ok else f"{secrets.randbelow(10**6):06d}"
        if not ok:
            self.tokens = []
            self._save()

    def _save(self) -> None:
        try:
            self.path.write_text(json.dumps({"pin": self.pin, "tokens": self.tokens}, indent=2), encoding="utf-8")
        except OSError:
            log.exception("no se pudo guardar %s", self.path.name)

    def check(self, token) -> bool:
        if not isinstance(token, str) or not token:
            return False
        h = _hash(token)
        return any(hmac.compare_digest(h.encode(), t.encode()) for t in self.tokens)

    def pair(self, pin) -> dict:
        """Prueba un PIN. Devuelve {"ok": True, "token"} o {"ok": False, "error": "pin" | "wait", ...}."""
        now = time.monotonic()
        if now < self.until:
            return {"ok": False, "error": "wait", "wait": int(self.until - now) + 1}
        if not hmac.compare_digest(str(pin).encode(), self.pin.encode()):
            self.fails += 1
            if self.fails >= MAX_FAILS:
                self.fails = 0
                self.until = now + LOCK_S
                log.warning("demasiados PIN incorrectos: espera de %d s", LOCK_S)
                return {"ok": False, "error": "wait", "wait": LOCK_S}
            return {"ok": False, "error": "pin"}
        self.fails = 0
        token = secrets.token_urlsafe(32)
        self.tokens = (self.tokens + [_hash(token)])[-MAX_TOKENS:]
        self._save()
        log.info("tablet autorizada")
        return {"ok": True, "token": token}
