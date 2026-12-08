@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node is not installed. Get it free at https://nodejs.org, then double-click this file again. & start https://nodejs.org & pause & exit /b 1)
node bin\serve.mjs --open
