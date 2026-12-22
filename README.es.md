# Panel 8111

[English](README.md) · **Español**

Panel de cabina estilo F/A-18 para una tablet al lado del PC mientras juegas **War Thunder** en modo simulador.
Lee los datos que el juego publica en su puerto local 8111 y los muestra en dos MFD en el navegador de la tablet. Los botones también pueden pulsar tus teclas del juego.

![Panel con el mapa y la página de actitud](docs/panel.jpg)

*Las capturas son del modo demo incluido.*

> **Proyecto no oficial.** No está afiliado a Gaijin Entertainment ni aprobado por ellos. **Úsalo bajo tu responsabilidad** y lee antes [Normas del juego](#normas-del-juego).

## Antes de volar: revisa las teclas

El panel trae **las teclas del autor, no las que War Thunder tiene por defecto**. Un botón pulsa lo que esa tecla haga en *tu* juego.
Abre el menú de teclas (icono de teclado, barra de abajo) y haz que coincidan con tus controles de War Thunder, o cambia los controles en el juego.

![Menú de teclas](docs/keys.jpg)

## Qué necesitas

- PC con Windows y War Thunder, con [Python 3.11 o más nuevo](https://www.python.org/downloads/) (marca **Add python.exe to PATH**).
- Una tablet con un Chrome reciente, en la misma red. Está pensado para una de 11" en horizontal (Redmi Pad 2).

## Instalar

1. Descarga este repositorio (**Code → Download ZIP**) y descomprímelo.
2. Doble clic en `run.bat`. La primera vez instala lo que necesita: tarda un poco y hace falta internet.
3. Si pregunta el Firewall de Windows, permite solo **redes privadas**.
4. En la consola sale una dirección, por ejemplo `http://192.168.1.20:8080`, y un **PIN de 6 cifras**. Abre la dirección en la tablet.
5. Escribe el PIN la primera vez que uses una tecla del juego. Se pide una vez por tablet.

No abras este puerto a internet: es para la red de tu casa. Cualquiera en esa red puede ver el panel, pero necesita el PIN para mandar teclas.

## Páginas

| MFD izquierda | MFD derecha |
|---|---|
| **SA** mapa · **RDR** radar · **HSI** navegación · **WYPT** lista · **ILS** aterrizaje | **ADI** actitud · **FCS** superficies y teclas de vuelo · **ENG** motor · **FUEL** combustible |

- **Distribución de páginas, idioma (español/inglés), sonido, voces e intercambio de las MFD:** en la barra de abajo.
- **Botones libres:** cinco botones que defines tú, por ejemplo para grabar con NVIDIA u OBS. Un toque = una combinación, sin secuencias.
- **Unidades:** el botón UNIT de ADI cambia entre métrico e imperial.
- **Avisos:** BINGO, FUEL LO, STALL, OVER G, WHEELS, ALTITUDE, PULL UP. Usan la voz sintética de la tablet, que necesita una voz en inglés instalada. Pruébalos en `/sonidos.html`, en la dirección del panel. Puedes poner tus archivos como explica `frontend/voz/LEEME.txt`.
- **Grabaciones:** cada vuelo se guarda en `grabaciones/` (unos 46 MB por hora, las últimas 20) y `reproducir.bat` reproduce la última. Para desactivarlo, pon `"record": false` en `config.json`. Llevan nombres de otros jugadores: no las compartas tal cual.

## Normas del juego

- **Teclas:** un toque manda una tecla o combinación, solo con el juego al frente. No hay secuencias, repeticiones ni automatismos, y ningún botón viene puesto para disparar o soltar armas.
  Las [condiciones de Gaijin](https://legal.gaijin.net/termsofservice) prohíben macros y scripts que automaticen el juego o den ventaja. **No encontramos respuesta oficial** sobre paneles de un toque = una tecla como este.
- **Los aviones enemigos en RDR vienen ocultos.** En mayo de 2024, una [respuesta del foro](https://forum.warthunder.com/t/tools-using-data-provided-on-port-8111/106664) que parece del equipo de Gaijin dijo que mostrar datos del 8111 está bien, pero que no aprueban usarlos para marcar enemigos en una brújula superpuesta.
  Puedes activarlos con el círculo tachado de la barra de abajo, bajo tu responsabilidad. SA muestra lo mismo que el mapa del juego.
- Si tienes dudas, pregunta al [soporte de Gaijin](https://support.gaijin.net) antes de usarlo.

## Límites conocidos

- Probado sobre todo con el F-35A. Otros aviones publican más o menos datos; ENG solo lee el primer motor.
- Si el avión no publica su actitud, el ADI estima alabeo y cabeceo (lo indica con `ACT·EST`).
- El juego no publica el estado del radar ni la altitud de los demás. RDR se dibuja con el mapa, no con tu radar.
- Los mensajes del HUD y los objetivos llegan en el idioma del juego. Con el juego en español, los habituales se traducen si el panel está en inglés. En otros idiomas salen como los manda el juego.
- PULL UP es aproximado: el juego no publica la altura del terreno, así que sobre terreno alto puede llegar tarde o no saltar. No te fíes de él.

## Si algo falla

| Problema | Prueba |
|---|---|
| La tablet no carga la página | Misma Wi-Fi, red de Windows en *Privada* y Python permitido en el firewall |
| Los botones destellan en rojo | El juego tiene que estar al frente. Si War Thunder corre como administrador, abre `run.bat` también como administrador |
| La pantalla de la tablet se apaga o no deja instalarlo como app | En el Chrome de la tablet abre `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, añade la dirección del panel y reinicia Chrome |
| PIN nuevo | Borra `acceso.json` y reinicia. Todas las tablets tendrán que escribirlo otra vez |
| Otro puerto | Copia `config.example.json` como `config.json` y cambia `listen_port` |

## Desarrollo

Backend en Python + FastAPI, frontend en HTML y JavaScript puro.

```
.venv\Scripts\python tests\test_acceso.py
node tests\test_actitud.mjs
```

## Licencia

[MIT](LICENSE) © 2026 DEV-Gordon. La fuente B612 Mono usa la [SIL Open Font License](frontend/fuentes/OFL.txt).
War Thunder es una marca de su propietario.
