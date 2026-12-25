@echo off
setlocal
cd /d "%~dp0"
node tools\desktop-server.cjs
if errorlevel 1 pause
