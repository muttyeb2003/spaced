@echo off
cd /d "%~dp0"
echo Spaced phone preview. Keep this window open. See PHONE.md for USB setup.
node serve.js
if errorlevel 1 pause
