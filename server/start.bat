@echo off
:: start.bat -- Start server silently in the background (no window, no log).

set "DIR=%~dp0"
set "VBS=%TEMP%\__start_server.vbs"

echo Set sh = CreateObject("WScript.Shell") > "%VBS%"
echo sh.Run "cmd /c cd /d ""%DIR%"" && node main.js > nul 2>&1", 0, False >> "%VBS%"

cscript //nologo "%VBS%"
del "%VBS%"
echo Server started.
timeout /t 2 >nul
