@echo off
chcp 65001 >nul
title Almacen - Instalar sucursal
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    ALMACEN · Instalar una sucursal
echo  ============================================================
echo.
echo    Esto conecta esta computadora con la TIENDA PRINCIPAL.
echo.
echo    Trabajaras con los mismos productos, precios y ventas.
echo    Los datos NO se guardan aqui: viven en la tienda principal.
echo.
echo    ------------------------------------------------------------
echo    Necesitas el ENLACE que te dio el dueno, sacado de:
echo      Ajustes  ^>  Acceso para tus otras tiendas  ^>  Copiar enlace
echo.
echo    Tiene esta forma:
echo      https://algo.trycloudflare.com/api/sucursal?clave=XXXX
echo    ------------------------------------------------------------
echo.

set "ENLACE="
set /p ENLACE="  Pega aqui el enlace y pulsa ENTER: "

if "%ENLACE%"=="" (
    color 0C
    echo.
    echo    No escribiste nada. Vuelve a ejecutar este archivo.
    echo.
    pause
    exit /b 1
)

rem ---- Comprobacion basica del enlace --------------------------------
echo %ENLACE% | findstr /i "/api/sucursal?clave=" >nul
if errorlevel 1 (
    color 0E
    echo.
    echo    AVISO: ese enlace no parece el correcto.
    echo    Debe contener  /api/sucursal?clave=
    echo.
    set /p SEGUIR="    Continuar de todas formas? (S/N): "
    if /i not "%SEGUIR%"=="S" exit /b 1
    color 0B
)

rem ---- Probar que la tienda principal responda ------------------------
echo.
echo  [1/2] Probando la conexion con la tienda principal...
powershell -NoProfile -Command "try{$u=[uri]'%ENLACE%'; $b=$u.Scheme+'://'+$u.Authority+'/api/health'; $r=Invoke-WebRequest -Uri $b -TimeoutSec 15 -UseBasicParsing; exit 0}catch{exit 1}" >nul 2>&1
if errorlevel 1 (
    color 0C
    echo.
    echo    No se pudo conectar con la tienda principal.
    echo.
    echo    Revisa que:
    echo      * La computadora de la tienda principal este ENCENDIDA
    echo      * Tenga el Almacen abierto
    echo      * Tenga activado "Activar para internet"
    echo      * Esta computadora tenga internet
    echo.
    echo    Ojo: el enlace CAMBIA cada vez que la tienda principal
    echo    reinicia la conexion. Pidele al dueno el enlace actual.
    echo.
    pause
    exit /b 1
)
echo        Conexion correcta.

rem ---- Crear el acceso directo ----------------------------------------
echo.
echo  [2/2] Creando el icono en el Escritorio...

> "%~dp0enlace-sucursal.txt" echo %ENLACE%

powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Almacen Sucursal.lnk'); $s.TargetPath='%ENLACE%'; $s.IconLocation='%SystemRoot%\System32\SHELL32.dll,18'; $s.Description='Almacen - Sucursal'; $s.Save()" >nul 2>&1

if errorlevel 1 (
    color 0E
    echo        No se pudo crear el icono automaticamente.
    echo        Guarda el enlace en los favoritos de tu navegador.
) else (
    echo        Icono creado.
)

color 0A
echo.
echo  ============================================================
echo    SUCURSAL LISTA
echo  ============================================================
echo.
echo    Ya tienes un icono "Almacen Sucursal" en el Escritorio.
echo    Haz doble clic ahi para entrar cada dia.
echo.
echo    Cada persona entra con SU usuario y contrasena.
echo.
echo    IMPORTANTE:
echo      * La tienda principal debe estar encendida.
echo      * Esta computadora necesita internet.
echo      * Si el dueno reinicia la conexion, el enlace cambia y
echo        hay que volver a ejecutar este instalador.
echo.
set /p ABRIR="    Abrir el sistema ahora? (S/N): "
if /i "%ABRIR%"=="S" start "" "%ENLACE%"
exit /b 0
