@echo off
setlocal
cd /d "%~dp0..\.."
title Switchback Apex 9.0
echo Switchback Apex 9.0
echo Keep this window open. Press Q then Enter when finished.
echo Close other Switchback hosts first.
echo.
if /I "%~1"=="phone" goto phone
set "FLAGS=--demo --hd"
if /I "%~1"=="classic" set "FLAGS=--demo --hd --classic"
if /I "%~1"=="eco" set "FLAGS=--demo --eco"
echo Your browser opens when the renderer is ready.
goto start
:phone
echo Pair the Android companion on your trusted home network.
set "FLAGS=--lan --hd"
if /I "%~2"=="eco" set "FLAGS=--lan --eco"
if /I "%~2"=="ultra" set "FLAGS=--lan --hd --ultra"
set "PASS_IP="
for /f "usebackq tokens=*" %%a in (`powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "PASS_IP=%%a"
:start
node out\ApexRuntime\host.cjs --ride %FLAGS%
if errorlevel 1 pause
