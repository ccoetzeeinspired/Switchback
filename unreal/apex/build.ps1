$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\..\out\Apex90")
node "$PSScriptRoot\runtime.cjs"
if($LASTEXITCODE){throw 'Runtime stage failed'}
& "$engine\Build\BatchFiles\Build.bat" Pass Win64 Development "-Project=$target\Pass.uproject" -WaitMutex -MaxParallelActions=6
if($LASTEXITCODE){throw 'Renderer build failed'}
$bin="$target\Saved\Atlas\Windows\Pass\Binaries\Win64"
Copy-Item "$target\Binaries\Win64\Pass.exe" "$bin\PassClear.exe" -Force
