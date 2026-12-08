@echo off
chcp 65001 >nul
title Almacen - Crear instalador
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    GENERADOR DE INSTALADOR PARA WINDOWS (.exe)
echo  ============================================================
echo.
echo    Esto crea un archivo instalador que puedes copiar a
echo    cualquier computadora con Windows.
echo.
echo    Tarda entre 5 y 15 minutos la primera vez.
echo.
pause

echo.
echo  [0/4] Buscando Node.js...
call "%~dp0_buscar-node.bat"
if not defined NPM_CMD (
    color 0C
    echo.
    echo    No se encontro Node.js.
    echo    Ejecuta primero:  COMPROBAR-NODE.bat
    echo.
    pause
    exit /b 1
)
echo        Encontrado: %NODE_EXE%

echo.
echo  [1/4] Instalando componentes de la aplicacion...
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [2/4] Compilando la aplicacion en modo escritorio...
set BUILD_DESKTOP=1
call "%NPM_CMD%" run build
if errorlevel 1 goto :error
set BUILD_DESKTOP=

echo.
echo  [3/4] Instalando herramientas de empaquetado...
cd escritorio
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [4/4] Generando el instalador...
call "%NPM_CMD%" run dist
if errorlevel 1 goto :error

cd ..
color 0A
echo.
echo  ============================================================
echo    INSTALADOR CREADO CORRECTAMENTE
echo  ============================================================
echo.
echo    Lo encontraras en la carpeta:
echo       escritorio\instalador\
echo.
echo    El archivo se llama:
echo       Almacen-Instalador-1.0.0.exe
echo.
echo    Copia ese archivo a cualquier PC con Windows,
echo    haz doble clic y se instalara como un programa normal.
echo.
echo    La base de datos va INCLUIDA: la PC donde se instale
echo    no necesita PostgreSQL ni ningun otro programa.
echo.
start "" "%~dp0escritorio\instalador"
pause
exit /b 0

:error
cd /d "%~dp0"
color 0C
echo.
echo  ============================================================
echo    OCURRIO UN ERROR
echo  ============================================================
echo.
echo    Revisa que tengas conexion a internet y vuelve a intentar.
echo.
pause
exit /b 1
