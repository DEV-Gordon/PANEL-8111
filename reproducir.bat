@echo off
REM Reproduce la última grabación de grabaciones\ en la tablet, como si fuera el juego (no manda teclas).
REM Otra grabación:  reproducir.bat 2026-12-19_193342.jsonl.gz      Más rápido:  reproducir.bat ultima --speed 2
REM Cierra antes run.bat (usan el mismo puerto).
cd /d "%~dp0"
set G=%1
if "%G%"=="" set G=ultima
.venv\Scripts\python -m backend --replay %G% %2 %3 %4
pause
