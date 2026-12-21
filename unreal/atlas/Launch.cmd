@echo off
setlocal
cd /d "%~dp0..\.."
title Switchback Atlas 5.1 - Chapman's Peak
echo.
echo   SWITCHBACK   /   ATLAS 5.1                   CHAPMAN'S PEAK
echo   =========================================================
echo   Keep this window open. Use a trusted home network.
echo.
set "PASS_IP="
for /f "usebackq tokens=*" %%a in (`powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "PASS_IP=%%a"
set "SCREEN=--hd"
if /I "%~1"=="--720p" set "SCREEN=--eco"
if /I "%~1"=="--ultra" set "SCREEN=--hd --ultra"
if /I "%~1"=="--eco" set "SCREEN=--eco"
echo   Default: adaptive 1080p. Options: --eco or --ultra.
if defined PASS_IP (
 node out\AtlasRuntime\host.cjs --lan --ride %SCREEN%
) else (
 node out\AtlasRuntime\host.cjs --ride %SCREEN%
)
if errorlevel 1 pause
