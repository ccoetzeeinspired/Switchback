$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
& "$engine\Build\BatchFiles\Build.bat" PassEditor Win64 Development "-Project=$PSScriptRoot\Pass.uproject" -WaitMutex -MaxParallelActions=6
exit $LASTEXITCODE
