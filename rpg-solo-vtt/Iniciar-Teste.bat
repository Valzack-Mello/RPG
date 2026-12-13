@echo off
cd /d "%~dp0"
set "ELECTRON=%~dp0node_modules\electron\dist\electron.exe"
if not exist "%ELECTRON%" (
  echo Abra o jogo uma vez pelo Iniciar.bat antes de usar o modo de teste.
  pause
  exit /b
)
start "" "%ELECTRON%" "%~dp0." --teste
exit /b
