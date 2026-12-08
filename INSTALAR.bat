@echo off
chcp 65001 >nul
title Almacen - Instalacion
color 0A

echo.
echo  ============================================================
echo    ALMACEN · Control de almacen y recursos
echo    Instalacion automatica para Windows
echo  ============================================================
echo.
echo    Este sistema trae su propia base de datos incluida.
echo    NO necesitas instalar PostgreSQL ni ningun otro programa.
echo.

cd /d "%~dp0"

echo  [1/3] Buscando Node.js...

rem Busca Node.js aunque Windows no lo tenga cargado en esta ventana
call "%~dp0_buscar-node.bat"

if not defined NODE_EXE goto :sin_node

for /f "tokens=*" %%v in ('"%NODE_EXE%" --version 2^>nul') do set "NODE_VER=%%v"
echo        Encontrado: %NODE_VER%
echo        Ubicacion : %NODE_EXE%

if not defined NPM_CMD goto :sin_npm

echo.
echo  [2/3] Instalando componentes...
echo        (la primera vez tarda varios minutos, ten paciencia)
echo.
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error_npm

echo.
echo  [3/3] Preparando la aplicacion...
call "%NPM_CMD%" run build
if errorlevel 1 goto :error_build

echo.
echo  Creando acceso directo en el Escritorio...
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Almacen.lnk'); $s.TargetPath='%~dp0INICIAR.bat'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%SystemRoot%\System32\shell32.dll,21'; $s.Description='Sistema de Almacen'; $s.Save()" >nul 2>&1

color 0A
echo.
echo  ============================================================
echo    INSTALACION COMPLETADA
echo  ============================================================
echo.
echo    Ya tienes un icono llamado "Almacen" en tu Escritorio.
echo    Haz doble clic ahi para abrir el sistema cuando quieras.
echo.
echo    La primera vez te pedira el nombre de tu negocio y una
echo    contrasena. Puedes elegir el peso cubano (CUP).
echo.
echo    Tus datos se guardaran en la carpeta:
echo       %~dp0datos-almacen
echo    Copia esa carpeta a una USB para tener un respaldo.
echo.
pause

start "" "%~dp0INICIAR.bat"
exit /b 0


:sin_node
color 0C
echo.
echo  ============================================================
echo    NO SE ENCONTRO NODE.JS
echo  ============================================================
echo.
echo    Busque en el PATH, en el registro de Windows y en las
echo    carpetas habituales, pero no aparece Node.js.
echo.
echo    SI YA LO INSTALASTE (lo mas comun):
echo    ------------------------------------
echo    Windows todavia no se ha enterado. Haz esto:
echo.
echo       1. REINICIA LA COMPUTADORA
echo       2. Vuelve a ejecutar este INSTALAR.bat
echo.
echo    Eso resuelve el problema el 95%% de las veces.
echo.
echo    SI NO LO TIENES INSTALADO:
echo    ---------------------------
echo       1. Entra a  https://nodejs.org
echo       2. Descarga el boton verde grande que dice "LTS"
echo       3. Instalalo dejando TODAS las opciones como vienen
echo          (es importante no desmarcar "Add to PATH")
echo       4. Reinicia la computadora
echo       5. Vuelve a ejecutar este INSTALAR.bat
echo.
echo    Para ver un diagnostico detallado, ejecuta:
echo       COMPROBAR-NODE.bat
echo.
choice /c SN /n /m "    Quieres abrir la pagina de descarga ahora? (S/N): "
if errorlevel 2 goto :fin_error
start "" https://nodejs.org
goto :fin_error


:sin_npm
color 0C
echo.
echo  ============================================================
echo    NODE.JS SI ESTA, PERO FALTA NPM
echo  ============================================================
echo.
echo    Se encontro node.exe pero no npm.cmd en:
echo       %NODE_EXE%
echo.
echo    Esto suele pasar cuando la instalacion quedo incompleta.
echo    Solucion: vuelve a instalar Node.js desde https://nodejs.org
echo    (el instalador oficial incluye npm automaticamente).
echo.
goto :fin_error


:error_npm
color 0C
echo.
echo  ============================================================
echo    ERROR AL DESCARGAR LOS COMPONENTES
echo  ============================================================
echo.
echo    Causas mas comunes:
echo      - No hay conexion a internet en este momento
echo      - Un antivirus o firewall bloqueo la descarga
echo.
echo    Revisa tu conexion y vuelve a ejecutar INSTALAR.bat
echo.
goto :fin_error


:error_build
color 0C
echo.
echo  ============================================================
echo    ERROR AL PREPARAR LA APLICACION
echo  ============================================================
echo.
echo    Intenta lo siguiente:
echo      1. Borra la carpeta "node_modules" que esta aqui al lado
echo      2. Vuelve a ejecutar INSTALAR.bat
echo.
goto :fin_error


:fin_error
echo.
pause
exit /b 1
