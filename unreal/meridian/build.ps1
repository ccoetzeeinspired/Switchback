$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\.."
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\..\out\Meridian")
node unreal/meridian/stage.cjs
if($LASTEXITCODE){throw 'Stage failed'}
& "$engine\Build\BatchFiles\Build.bat" Pass Win64 Development "-Project=$target\Pass.uproject" -WaitMutex -MaxParallelActions=4 -NoPDB
if($LASTEXITCODE){throw 'Renderer build failed'}
$exe='out/Apex90/Saved/Atlas/Windows/Pass/Binaries/Win64/PassMeridian.exe'
Copy-Item -LiteralPath "$target\Binaries\Win64\Pass.exe" -Destination $exe -Force
