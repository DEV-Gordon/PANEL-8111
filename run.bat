@echo off
REM Arranca el backend del panel. La primera vez crea el entorno e instala dependencias.
cd /d "%~dp0"
if exist .venv\listo.txt goto run
if exist .venv\Scripts\python.exe .venv\Scripts\python -c "import fastapi, uvicorn, httpx, pydirectinput" >nul 2>nul && goto ok
py -3 -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>nul
if errorlevel 1 (
  echo Falta Python 3.11 o mas nuevo / Python 3.11 or newer is needed:  https://www.python.org/downloads/
  pause
  exit /b 1
)
echo Instalando, solo la primera vez / Installing, first run only...
py -3 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
if errorlevel 1 (
  echo No se pudo instalar. Revisa internet y vuelve a abrir run.bat / Install failed. Check your connection and run it again.
  pause
  exit /b 1
)
:ok
echo ok> .venv\listo.txt
:run
.venv\Scripts\python -m backend
pause
