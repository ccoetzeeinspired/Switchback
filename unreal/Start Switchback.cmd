@echo off
setlocal
cd /d "%~dp0"
title Switchback Pass - 3.0 RC1
echo.
echo    SWITCHBACK   /   PASS                           3.0 RC1
echo    ======================================================
echo    Use a trusted home network. Keep this window open.
echo.
for /f "usebackq tokens=*" %%a in (`powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "PASS_IP=%%a"
set "QUALITY=--hd"
if /I "%~1"=="--720p" set "QUALITY="
if defined PASS_IP (
  node host.cjs --lan --ride %QUALITY%
) else (
  echo    No gateway. Starting PC-only mode.
  node host.cjs --ride %QUALITY%
)
if errorlevel 1 pause
