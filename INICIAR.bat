@echo off
chcp 65001 >nul
title Almacen - En funcionamiento
color 0A

cd /d "%~dp0"

rem Base de datos incluida: no requiere PostgreSQL
rem (las comillas evitan problemas si la ruta tiene espacios)
set "ALMACEN_DB=incluida"
set "ALMACEN_DATA_DIR=%~dp0datos-almacen"

rem Escuchar en toda la red para poder entrar desde el celular por WiFi
set "HOSTNAME=0.0.0.0"
set "PORT=3000"

echo.
echo  ============================================================
echo    SISTEMA DE ALMACEN
echo  ============================================================
echo.

rem Localiza Node.js aunque no este en el PATH de esta ventana
call "%~dp0_buscar-node.bat"

if not defined NPM_CMD (
    color 0C
    echo    No se encontro Node.js en esta computadora.
    echo.
    echo    Ejecuta primero:  COMPROBAR-NODE.bat
    echo    Te dira exactamente que hacer.
    echo.
    pause
    exit /b 1
)

if not exist ".next" (
    color 0C
    echo    La aplicacion todavia no esta preparada.
    echo.
    echo    Ejecuta primero:  INSTALAR.bat
    echo.
    pause
    exit /b 1
)

echo    En esta computadora:
echo       http://localhost:3000
echo.

rem Mostrar la direccion para entrar desde el celular por WiFi
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        if not defined IP_LAN set "IP_LAN=%%b"
    )
)
if defined IP_LAN (
    echo    Desde tu celular o tablet ^(mismo WiFi^):
    echo       http://%IP_LAN%:3000
    echo.
    echo    Tambien puedes ver un codigo QR dentro del sistema,
    echo    en el menu lateral: "Usar en celular".
    echo.
)

echo    ------------------------------------------------------------
echo    NO CIERRES ESTA VENTANA mientras uses el sistema.
echo    Para apagarlo, cierra esta ventana.
echo    ------------------------------------------------------------
echo.
echo    Iniciando... espera unos segundos.
echo.

start "" http://localhost:3000

call "%NPM_CMD%" start

echo.
echo    El sistema se detuvo.
pause
