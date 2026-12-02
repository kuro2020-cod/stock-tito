@echo off
chcp 65001 >nul
set "URL=%~1"
if not "%URL%"=="" goto abrir
echo.
echo Abre el sistema con impresion directa de tickets.
echo La impresora de tickets tiene que ser la predeterminada de Windows.
echo.
set /p URL=Direccion del sistema (ej. http://192.168.1.20:3001): 
:abrir
if "%URL%"=="" set "URL=http://localhost:3001"
wscript.exe "%~dp0abrir-navegador-impresion.vbs" "%URL%"
