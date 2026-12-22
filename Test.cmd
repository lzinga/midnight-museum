@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 or newer from https://nodejs.org/ and try again. & pause & exit /b 1)
node --test
set "result=%errorlevel%"
pause
exit /b %result%
