@echo off
chcp 65001 >nul
title Almacen - Diagnostico de Node.js
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    DIAGNOSTICO: ¿ESTA NODE.JS EN ESTA COMPUTADORA?
echo  ============================================================
echo.

echo  1) Buscando "node" en el PATH de esta ventana...
where node >nul 2>&1
if errorlevel 1 (
    echo        [ NO ]  No aparece en el PATH de esta ventana.
    echo                Esto NO significa que falte: puede estar
    echo                instalado pero Windows aun no lo cargo.
) else (
    for /f "delims=" %%i in ('where node') do echo        [ SI ]  %%i
)

echo.
echo  2) Busqueda profunda (registro + carpetas conocidas)...
call "%~dp0_buscar-node.bat"

if defined NODE_EXE (
    echo        [ SI ]  node.exe : %NODE_EXE%
    for /f "tokens=*" %%v in ('"%NODE_EXE%" --version 2^>nul') do echo                version  : %%v
) else (
    echo        [ NO ]  No se encontro node.exe por ningun lado.
)

if defined NPM_CMD (
    echo        [ SI ]  npm.cmd  : %NPM_CMD%
) else (
    echo        [ NO ]  No se encontro npm.cmd
)

echo.
echo  3) Carpetas revisadas:
if exist "%ProgramFiles%\nodejs\node.exe" (echo        [ SI ]  %ProgramFiles%\nodejs) else (echo        [ -- ]  %ProgramFiles%\nodejs)
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (echo        [ SI ]  %LOCALAPPDATA%\Programs\nodejs) else (echo        [ -- ]  %LOCALAPPDATA%\Programs\nodejs)
if exist "C:\nodejs\node.exe" (echo        [ SI ]  C:\nodejs) else (echo        [ -- ]  C:\nodejs)

echo.
echo  4) Registro de Windows:
reg query "HKLM\SOFTWARE\Node.js" /v InstallPath >nul 2>&1
if errorlevel 1 (
    echo        [ -- ]  Node.js no figura como instalado en el registro.
) else (
    for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\Node.js" /v InstallPath 2^>nul ^| findstr /i "InstallPath"') do echo        [ SI ]  %%b
)

echo.
echo  ============================================================
echo    RESULTADO
echo  ============================================================
echo.

if defined NPM_CMD goto :todo_bien

echo    Node.js NO se encuentra en esta computadora.
echo.
echo    QUE HACER:
echo    ----------
echo    * Si crees que YA lo instalaste:
echo         REINICIA LA COMPUTADORA y vuelve a probar.
echo         Windows necesita reiniciar para "ver" los programas
echo         nuevos en el PATH.
echo.
echo    * Si no lo tienes:
echo         1. Entra a  https://nodejs.org
echo         2. Descarga el boton verde grande "LTS"
echo         3. Instalalo SIN cambiar ninguna opcion
echo         4. Reinicia la computadora
echo.
echo    * Consejo: NO ejecutes estos archivos como Administrador.
echo      Si instalaste Node solo para tu usuario, el modo
echo      Administrador no lo encuentra.
echo.
color 0E
goto :fin

:todo_bien
echo    TODO CORRECTO. Node.js y npm estan disponibles.
echo.
echo    Ya puedes ejecutar:  INSTALAR.bat
echo.
color 0A

:fin
pause
