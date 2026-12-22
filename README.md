# Panel 8111

**English** · [Español](README.es.md)

An F/A-18-style cockpit panel for a tablet sitting next to your PC while you play **War Thunder** in simulator mode.
It reads the data the game publishes on its local port 8111 and shows it on two MFDs in the tablet's browser. The buttons can also press your game keys.

![Panel with the map and the attitude page](docs/panel.jpg)

*Screenshots use the built-in demo mode.*

> **Unofficial project.** Not affiliated with or endorsed by Gaijin Entertainment. **Use it at your own risk** and read [Game rules](#game-rules) first.

## Before you fly: check the keys

The panel comes with **the author's own key bindings, not War Thunder's defaults**. A button presses whatever that key does in *your* game.
Open the keys menu (keyboard icon, bottom bar) and make every key match your War Thunder controls, or change the controls in the game.

![Keys menu](docs/keys.jpg)

## What you need

- Windows PC running War Thunder, with [Python 3.11 or newer](https://www.python.org/downloads/) (tick **Add python.exe to PATH**).
- A tablet with a recent Chrome, on the same network. It is designed for an 11" tablet in landscape (Redmi Pad 2).

## Install

1. Download this repository (**Code → Download ZIP**) and unzip it.
2. Double-click `run.bat`. The first run installs what it needs, so it takes a while and needs internet.
3. If Windows Firewall asks, allow **private networks** only.
4. The console shows an address such as `http://192.168.1.20:8080` and a **6-digit PIN**. Open the address on the tablet.
5. Type the PIN the first time you use a game key. It is asked once per tablet.

Do not open this port to the internet: it is meant for your home network. Anyone on that network can see the panel, but needs the PIN to press keys.

## Pages

| Left MFD | Right MFD |
|---|---|
| **SA** map · **RDR** scope · **HSI** navigation · **WYPT** list · **ILS** landing | **ADI** attitude · **FCS** surfaces and flight keys · **ENG** engine · **FUEL** fuel |

- **Page layout, language (English/Spanish), sound, voices and swapping the MFDs** are in the bottom bar.
- **Free buttons:** five buttons you define, for example to start a recording in NVIDIA or OBS. One tap = one key combination, no sequences.
- **Units:** the UNIT button on ADI switches between metric and imperial.
- **Warnings:** BINGO, FUEL LO, STALL, OVER G, WHEELS, ALTITUDE, PULL UP. They use the tablet's text-to-speech voice, so it needs an English voice installed. Try them at `/sonidos.html` on the panel's address. You can add your own files as explained in `frontend/voz/LEEME.txt` (Spanish).
- **Recordings:** each flight is saved in `grabaciones/` (about 46 MB per hour, last 20 kept) and `reproducir.bat` replays the latest. Set `"record": false` in `config.json` to turn it off. They contain other players' names: do not share them as they are.

## Game rules

- **Keys:** one tap sends one key or combination, only while the game window is in front. There are no sequences, repeats or automation, and no button is set up to fire or release weapons.
  Gaijin's [terms](https://legal.gaijin.net/termsofservice) forbid macros and scripts that automate the game or give an advantage. We found **no official answer** on one-tap-one-key panels like this one.
- **Enemy aircraft on RDR are hidden by default.** In May 2024 a [forum reply](https://forum.warthunder.com/t/tools-using-data-provided-on-port-8111/106664) that appears to come from Gaijin staff said that showing 8111 data is fine, but that they do not approve of using it to mark enemies on a compass overlay.
  You can turn them on with the crossed circle in the bottom bar, at your own risk. SA shows what the game's own map shows.
- If in doubt, ask [Gaijin support](https://support.gaijin.net) before using it.

## Known limits

- Tested mostly with the F-35A. Other aircraft publish more or less data; ENG only reads the first engine.
- When the aircraft does not publish its attitude, the ADI estimates bank and pitch (it shows `ACT·EST`).
- The game does not publish radar state or altitude of other aircraft. RDR is drawn from the map, not from your radar.
- HUD messages and objectives come in the game's language. With the game in Spanish, the common ones are translated when the panel is in English. In other languages they appear as the game sends them.
- PULL UP is approximate: the game does not publish terrain height, so over high ground it may come late or not at all. Do not rely on it.

## If something fails

| Problem | Try |
|---|---|
| The tablet does not load the page | Same Wi-Fi, Windows network set to *Private*, Python allowed in the firewall |
| Buttons flash red | The game must be in front. If War Thunder runs as administrator, run `run.bat` as administrator too |
| The tablet screen turns off or it cannot be installed as an app | In Chrome on the tablet, open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add the panel's address and restart Chrome |
| New PIN | Delete `acceso.json` and restart. Every tablet will have to enter it again |
| Another port | Copy `config.example.json` to `config.json` and change `listen_port` |

## Development

Python + FastAPI backend, plain HTML and JavaScript frontend. Code comments are in Spanish.

```
.venv\Scripts\python tests\test_acceso.py
node tests\test_actitud.mjs
```

## Licence

[MIT](LICENSE) © 2026 DEV-Gordon. The B612 Mono font is under the [SIL Open Font License](frontend/fuentes/OFL.txt).
War Thunder is a trademark of its owner.
