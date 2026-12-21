@echo off
setlocal
cd /d "%~dp0"
title Switchback Pass - Unreal
for /f "usebackq tokens=*" %%a in (`powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "PASS_IP=%%a"
node host.cjs --lan --ride
if errorlevel 1 pause
