@echo off
chcp 65001 >nul
title Almacen - Publicar catalogo en internet
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    PUBLICAR TU CATALOGO EN INTERNET
echo  ============================================================
echo.
echo    NOTA: si instalaste con el archivo .exe, es mas comodo usar
echo    el menu "Catalogo" dentro de la propia aplicacion.
echo.
echo    Esto crea una direccion web para que tus clientes vean
echo    tus productos y precios desde cualquier lugar, aunque
echo    NO esten conectados a tu WiFi.
echo.
echo    Solo se publica el CATALOGO. El resto del sistema
echo    (ventas, ganancias, ajustes) queda bloqueado.
echo.

rem ---- Buscar en que puerto esta el Almacen -------------------------
rem  3000 = instalado con INSTALAR.bat   4123 = version con instalador .exe
echo  [1/3] Buscando el Almacen...
set "ALM_PORT="
for %%p in (3000 4123) do (
    if not defined ALM_PORT (
        powershell -NoProfile -Command "try{Invoke-WebRequest -Uri 'http://localhost:%%p/api/health' -TimeoutSec 4 -UseBasicParsing ^| Out-Null; exit 0}catch{exit 1}" >nul 2>&1
        if not errorlevel 1 set "ALM_PORT=%%p"
    )
)

if not defined ALM_PORT (
    color 0C
    echo.
    echo    El sistema no esta abierto.
    echo.
    echo    Abre primero el icono "Almacen" del Escritorio,
    echo    espera a que cargue, y vuelve a ejecutar este archivo.
    echo.
    pause
    exit /b 1
)
echo        Encontrado en el puerto %ALM_PORT%.

rem ---- Descargar cloudflared la primera vez -------------------------
echo.
echo  [2/3] Preparando el conector...
if not exist "cloudflared.exe" (
    echo        Descargando ^(unos 40 MB, solo la primera vez^)...
    powershell -NoProfile -Command "try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile 'cloudflared.exe' -UseBasicParsing}catch{exit 1}"
    if errorlevel 1 (
        color 0C
        echo.
        echo    No se pudo descargar. Revisa tu conexion a internet.
        echo.
        echo    Tambien puedes bajarlo a mano desde:
        echo      https://github.com/cloudflare/cloudflared/releases/latest
        echo    Busca "cloudflared-windows-amd64.exe", renombralo a
        echo    "cloudflared.exe" y ponlo en esta misma carpeta.
        echo.
        pause
        exit /b 1
    )
    echo        Listo.
) else (
    echo        Ya estaba preparado.
)

rem ---- Abrir el tunel -----------------------------------------------
echo.
echo  [3/3] Abriendo la direccion publica...
echo.
color 0A
echo  ============================================================
echo    IMPORTANTE
echo  ============================================================
echo.
echo    * Busca abajo una direccion que termina en
echo      .trycloudflare.com
echo.
echo    * Compartela con tus clientes ANADIENDO  /catalogo
echo      Ejemplo:
echo        https://algo-algo.trycloudflare.com/catalogo
echo.
echo    * NO CIERRES esta ventana: si la cierras, la direccion
echo      deja de funcionar.
echo.
echo    * La direccion CAMBIA cada vez que ejecutas este archivo.
echo.
echo  ============================================================
echo.

cloudflared.exe tunnel --url http://localhost:%ALM_PORT% --no-autoupdate

echo.
color 0E
echo    La direccion publica se cerro. Tus clientes ya no pueden verla.
echo.
pause
