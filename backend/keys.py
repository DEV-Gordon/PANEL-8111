"""Envío de teclas al juego.

Solo se envían las acciones que estén en config.json -> "keys" (lista blanca).
En Windows usa pydirectinput (scancodes, funciona con juegos DirectX).
Fuera de Windows, o sin pydirectinput, solo registra lo que habría enviado.
Antes de pulsar se revisa que la ventana al frente sea la del juego (su título contiene
config.json -> "wt_window", por defecto "War Thunder"); si no, no se pulsa nada: si no, la tecla
caería en otra aplicación (Ctrl+Shift+T reabre una pestaña del navegador, por ejemplo).
Una combinación se escribe con + ("alt+u"); mouse_middle = botón de la rueda del ratón ("z+mouse_middle"). Los botones
izquierdo y derecho no se admiten a propósito: suelen ser disparo.
Si War Thunder corre como administrador, este backend también tiene que correr como administrador.
"""
import ctypes
import logging
import sys
import time

log = logging.getLogger("panel8111.keys")
MOUSE_MIDDLE = "mouse_middle"
MODS = ("ctrl", "shift", "alt")
# números del teclado numérico: pydirectinput no los trae (códigos de tecla estándar)
NUMPAD = {"num0": 0x52, "num1": 0x4F, "num2": 0x50, "num3": 0x51, "num4": 0x4B, "num5": 0x4C, "num6": 0x4D, "num7": 0x47, "num8": 0x48, "num9": 0x49}
# teclas "extendidas": necesitan una marca que pydirectinput solo pone a las flechas; se mandan aquí (código sin el prefijo E0)
EXTENDED = {"insert": 0x52, "delete": 0x53, "home": 0x47, "end": 0x4F, "pageup": 0x49, "pagedown": 0x51, "divide": 0x35, "printscreen": 0x37}
HOLD_S = 0.06  # los botones libres se mantienen un poco: OBS mira el teclado cada tantos ms y se pierde un toque muy corto
# lo que se puede elegir desde el menú de teclas del panel (sin Esc ni la tecla de Windows)
VALID = {*MODS, *NUMPAD, MOUSE_MIDDLE, *"abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./", *(f"f{i}" for i in range(1, 13)),
         *("backspace tab capslock enter space up down left right insert delete home end pageup pagedown "
           "divide multiply subtract add decimal printscreen").split()}
# cierran el juego o lo mandan atrás
BLOCKED = ({"alt", "f4"}, {"alt", "tab"})


def clean_combo(combo) -> str | None:
    """Combinación en su forma normal (modificadores primero), "" si va sin tecla, None si no se puede usar."""
    if not isinstance(combo, str):
        return None
    parts = [p.strip().lower() for p in combo.split("+") if p.strip()]
    if len(parts) > 3 or len(set(parts)) != len(parts) or not set(parts) <= VALID or any(b <= set(parts) for b in BLOCKED):
        return None
    return "+".join([m for m in MODS if m in parts] + [p for p in parts if p not in MODS])


def foreground_title() -> str | None:
    """Título de la ventana al frente (None si no se puede saber, p. ej. fuera de Windows)."""
    if sys.platform != "win32":
        return None
    try:
        u = ctypes.windll.user32
        h = u.GetForegroundWindow()
        n = u.GetWindowTextLengthW(h)
        buf = ctypes.create_unicode_buffer(n + 1)
        u.GetWindowTextW(h, buf, n + 1)
        return buf.value
    except Exception:
        return None


class KeySender:
    def __init__(self, mapping: dict, window: str = "War Thunder"):
        self.set_mapping(mapping)
        self.window = window
        self.pdi = None
        if sys.platform == "win32":
            try:
                import pydirectinput  # type: ignore

                pydirectinput.PAUSE = 0.02
                pydirectinput.KEYBOARD_MAPPING.update(NUMPAD)
                self.pdi = pydirectinput
            except ImportError:
                log.warning("pydirectinput no está instalado: las teclas solo se registran")

    def set_mapping(self, mapping: dict) -> None:
        self.mapping = {k: v for k, v in mapping.items() if v}

    def allowed(self, action: str) -> bool:
        return action in self.mapping

    def _ext(self, k: str, up: bool) -> None:
        p = self.pdi
        flags = p.KEYEVENTF_SCANCODE | p.KEYEVENTF_EXTENDEDKEY | (p.KEYEVENTF_KEYUP if up else 0)
        ii = p.Input_I()
        ii.ki = p.KeyBdInput(0, EXTENDED[k], flags, 0, ctypes.pointer(ctypes.c_ulong(0)))
        x = p.Input(ctypes.c_ulong(1), ii)
        p.SendInput(1, ctypes.pointer(x), ctypes.sizeof(x))
        time.sleep(0.02)

    def _down(self, k: str) -> None:
        if k == MOUSE_MIDDLE:
            self.pdi.mouseDown(button="middle")
        elif k in EXTENDED:
            self._ext(k, False)
        else:
            self.pdi.keyDown(k)

    def _up(self, k: str) -> None:
        if k == MOUSE_MIDDLE:
            self.pdi.mouseUp(button="middle")
        elif k in EXTENDED:
            self._ext(k, True)
        else:
            self.pdi.keyUp(k)

    def press(self, action: str) -> tuple[bool, str]:
        """Pulsa la tecla de la acción. Devuelve (enviada, motivo si no se envió)."""
        combo = self.mapping.get(action)
        if not combo:
            return False, "no permitida"
        parts = [p.strip().lower() for p in combo.split("+") if p.strip()]
        *mods, key = parts
        if self.pdi is None:
            log.info("[simulado] %s -> %s", action, combo)
            return False, "sin pydirectinput"
        title = foreground_title()
        if title is not None and self.window.lower() not in title.lower():
            log.info("%s no enviada: al frente está %r", action, title)
            return False, "el juego no está al frente"
        try:
            for m in mods:
                self._down(m)
            try:
                hold = action.startswith("macro_")
                if hold or key == MOUSE_MIDDLE or key in EXTENDED:
                    self._down(key)
                    try:
                        if hold:
                            time.sleep(HOLD_S)
                    finally:
                        self._up(key)
                else:
                    self.pdi.press(key)
            finally:
                for m in reversed(mods):
                    self._up(m)
        except Exception:
            log.exception("no se pudo enviar %s -> %s", action, combo)
            return False, "error al pulsar"
        log.info("%s -> %s", action, combo)
        return True, ""
