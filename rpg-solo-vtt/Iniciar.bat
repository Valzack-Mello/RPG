@echo off
cd /d "%~dp0"
set "ELECTRON=%~dp0node_modules\electron\dist\electron.exe"
if exist "%ELECTRON%" goto abrir

where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao esta instalado. Baixe em https://nodejs.org e tente de novo.
  pause
  exit /b
)
if not exist node_modules (
  echo Instalando o programa pela primeira vez. Pode levar alguns minutos...
  call npm install
)
rem Garante o download do Electron (o npm novo bloqueia esse passo automatico)
if not exist "%ELECTRON%" (
  echo Baixando o Electron...
  call node node_modules\electron\install.js
)
if not exist "%ELECTRON%" (
  echo Nao consegui instalar o Electron. Veja a mensagem acima.
  pause
  exit /b
)

:abrir
rem Cria (uma vez) o atalho "RPG Solo" nesta pasta: ele abre o programa SEM janela preta.
if not exist "%~dp0RPG Solo.lnk" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%~dp0RPG Solo.lnk'); $s.TargetPath='%ELECTRON%'; $s.Arguments='\"%~dp0.\"'; $s.WorkingDirectory='%~dp0'; $s.Save()" >nul 2>nul
)
rem Abre o programa e fecha esta janela (erros ficam em Documentos\RPG Solo\registro-de-erros.log)
start "" "%ELECTRON%" "%~dp0."
exit /b
