@echo off
title Anti-Clyde Desktop
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies for Anti-Clyde Desktop...
  call npm install
)
echo Launching Clyde on your Windows desktop...
call npm start
