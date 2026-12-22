"""Carga config.json (en la raíz del proyecto) con valores por defecto, y guarda ahí las teclas que se cambian desde el panel."""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Teclas de fábrica. config.json -> "keys" manda sobre estas, acción por acción ("" = sin tecla). Son también la lista de
# acciones que se pueden cambiar desde el menú de teclas del panel.
DEFAULT_KEYS = {
    "gear": "g", "flaps": "f", "airbrake": "h", "engine": "i", "drop_tanks": "alt+o", "sas": "n",
    "wpn_ccrp": "alt+u", "wpn_bay": "o", "wpn_laser": "z+mouse_middle", "wpn_next": "1",
    "radar_power": "alt+r", "radar_mode": "alt+b", "radar_sensor": "alt+a", "radar_range": "alt+q", "radar_scan": "alt+d",
    "radar_lock": "alt+f", "radar_next": "alt+t", "radar_acm": "alt+w", "radar_el_up": "up", "radar_el_down": "down",
    "radar_esm": "", "radar_iff": "",
    "macro_1": "", "macro_2": "", "macro_3": "", "macro_4": "", "macro_5": "",
}
# Botones libres: además de la tecla llevan nombre y si piden doble toque (config.json -> "macros")
MACROS = tuple(a for a in DEFAULT_KEYS if a.startswith("macro_"))
MACRO_NAME_MAX = 6


def clean_macro(m) -> dict | None:
    """{"name", "confirm"} de un botón libre, o None si no vale."""
    if not isinstance(m, dict) or not isinstance(m.get("name", ""), str) or not isinstance(m.get("confirm", False), bool):
        return None
    name = m.get("name", "").strip()
    if len(name) > MACRO_NAME_MAX or not name.isprintable():
        return None
    return {"name": name, "confirm": m.get("confirm", False)}

DEFAULTS = {
    "wt_host": "127.0.0.1",
    "wt_port": 8111,
    "poll_hz": 10,    # /indicators, /map_obj.json, /map_info.json
    "state_hz": 50,   # /state (el juego lo actualiza ~cada 20 ms; el alabeo se integra con él)
    "listen_host": "0.0.0.0",
    "listen_port": 8080,
    "wt_window": "War Thunder",  # texto del título de la ventana del juego (las teclas solo van si está al frente)
    "record": True,               # grabar los vuelos en record_dir (se guardan las últimas record_keep)
    "record_dir": "grabaciones",
    "record_keep": 20,
    "keys": {},
}


def load_config() -> dict:
    cfg = dict(DEFAULTS)
    path = ROOT / "config.json"
    if path.exists():
        cfg.update(json.loads(path.read_text(encoding="utf-8")))
    cfg["keys"] = {**DEFAULT_KEYS, **(cfg.get("keys") or {})}
    mac = cfg.get("macros") if isinstance(cfg.get("macros"), dict) else {}
    cfg["macros"] = {a: clean_macro(mac.get(a)) or {"name": "", "confirm": False} for a in MACROS}
    return cfg


def save_keys(keys: dict, macros: dict) -> None:
    """Escribe las teclas y los botones libres en config.json sin tocar lo demás. Va a un archivo aparte y se cambia de golpe, para no dejarlo a medias."""
    path = ROOT / "config.json"
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    data["keys"] = keys
    data["macros"] = macros
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, path)
