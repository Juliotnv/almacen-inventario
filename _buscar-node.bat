@echo off
rem =====================================================================
rem  _buscar-node.bat
rem  ---------------------------------------------------------------
rem  Localiza Node.js en la computadora AUNQUE Windows todavia no lo
rem  tenga cargado en el PATH de esta ventana.
rem
rem  Esto pasa muy seguido: acabas de instalar Node.js pero la ventana
rem  de comandos (o el Explorador de Windows) sigue usando la lista de
rem  programas que existia ANTES de instalarlo.
rem
rem  Al terminar deja definidas estas variables:
rem     NODE_EXE  -> ruta completa de node.exe   (vacia si no aparece)
rem     NPM_CMD   -> ruta completa de npm.cmd    (vacia si no aparece)
rem =====================================================================

set "NODE_EXE="
set "NPM_CMD="
set "_BN_DIR="

rem ---- 1) Esta en el PATH de esta ventana? ----------------------------
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%i"
if defined NODE_EXE goto :bn_npm

rem ---- 2) Releer el PATH verdadero desde el registro de Windows -------
rem      (arregla el caso "lo instale pero no he reiniciado la ventana")
set "_BN_SYS="
set "_BN_USR="
for /f "tokens=2,*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul ^| findstr /i "REG_"') do set "_BN_SYS=%%b"
for /f "tokens=2,*" %%a in ('reg query "HKCU\Environment" /v Path 2^>nul ^| findstr /i "REG_"') do set "_BN_USR=%%b"
if defined _BN_SYS call set "PATH=%%PATH%%;%%_BN_SYS%%"
if defined _BN_USR call set "PATH=%%PATH%%;%%_BN_USR%%"
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%i"
if defined NODE_EXE goto :bn_npm

rem ---- 3) Preguntarle al registro donde quedo instalado ---------------
for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\Node.js" /v InstallPath 2^>nul ^| findstr /i "InstallPath"') do call :bn_probar "%%b\node.exe"
if defined NODE_EXE goto :bn_npm
for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\WOW6432Node\Node.js" /v InstallPath 2^>nul ^| findstr /i "InstallPath"') do call :bn_probar "%%b\node.exe"
if defined NODE_EXE goto :bn_npm

rem ---- 4) Buscar en las carpetas donde se suele instalar --------------
call :bn_probar "%ProgramFiles%\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "%ProgramW6432%\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "%ProgramFiles(x86)%\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "%LOCALAPPDATA%\Programs\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "%APPDATA%\npm\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "C:\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm
call :bn_probar "C:\Program Files\nodejs\node.exe"
if defined NODE_EXE goto :bn_npm

rem ---- 5) Instalaciones con nvm-windows -------------------------------
if defined NVM_SYMLINK call :bn_probar "%NVM_SYMLINK%\node.exe"
if defined NODE_EXE goto :bn_npm
for /d %%d in ("%APPDATA%\nvm\v*") do if not defined NODE_EXE call :bn_probar "%%~fd\node.exe"
if defined NODE_EXE goto :bn_npm
for /d %%d in ("%ProgramFiles%\nvm\v*") do if not defined NODE_EXE call :bn_probar "%%~fd\node.exe"
if defined NODE_EXE goto :bn_npm
for /d %%d in ("C:\nvm4w\v*") do if not defined NODE_EXE call :bn_probar "%%~fd\node.exe"
if defined NODE_EXE goto :bn_npm

rem No se encontro por ningun lado
goto :bn_fin

:bn_probar
if defined NODE_EXE goto :eof
if exist "%~1" set "NODE_EXE=%~1"
goto :eof

:bn_npm
rem ---- Localizar npm junto a node -------------------------------------
for %%d in ("%NODE_EXE%") do set "_BN_DIR=%%~dpd"
if exist "%_BN_DIR%npm.cmd" set "NPM_CMD=%_BN_DIR%npm.cmd"
if not defined NPM_CMD for /f "delims=" %%i in ('where npm 2^>nul') do if not defined NPM_CMD set "NPM_CMD=%%i"

rem Dejar la carpeta de Node al principio del PATH de esta ventana
set "PATH=%_BN_DIR%;%PATH%"

:bn_fin
exit /b 0
