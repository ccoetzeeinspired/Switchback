@echo off
setlocal
cd /d "%~dp0..\.."
title Switchback Horizon - Chapman's Peak
echo.
echo   SWITCHBACK   /   HORIZON                   CHAPMAN'S PEAK
echo   =========================================================
echo   Keep this window open. Use a trusted home network.
echo.
set "PASS_IP="
for /f "usebackq tokens=*" %%a in (`powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "PASS_IP=%%a"
set "SCREEN=--hd"
if /I "%~1"=="--720p" set "SCREEN="
if defined PASS_IP (
 node out\HorizonRuntime\host.cjs --lan --ride %SCREEN%
) else (
 node out\HorizonRuntime\host.cjs --ride %SCREEN%
)
if errorlevel 1 pause
