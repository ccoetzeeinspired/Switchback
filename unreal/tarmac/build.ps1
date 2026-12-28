param([switch]$Offline, [switch]$SkipEditor, [switch]$MapsOnly)
$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\..\out\Tarmac")
if(!$Offline){
 python "$PSScriptRoot\fetch.py"
 if($LASTEXITCODE){throw 'Scan retrieval failed'}
}
node "$PSScriptRoot\stage.cjs"
if($LASTEXITCODE){throw 'Project preparation failed'}
$project="$target\Pass.uproject"
if(!$SkipEditor){
 & "$engine\Build\BatchFiles\Build.bat" PassEditor Win64 Development "-Project=$project" -WaitMutex -MaxParallelActions=6
 if($LASTEXITCODE){throw 'Editor build failed'}
}
& "$engine\Binaries\Win64\UnrealEditor-Cmd.exe" $project -run=pythonscript "-script=$target\ShadersAtlas\materials.py" -EnablePlugins=PythonScriptPlugin -unattended -nop4 -nosplash -nullrhi -stdout
if($LASTEXITCODE -or !(Test-Path "$target\Content\Pass\M_Horizon.uasset")){throw 'Material build failed'}
if($MapsOnly){return}
& "$engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" "-stagingdirectory=$target\Saved\Reality" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -nodebuginfo -unattended -nocompileeditor -utf8output "-ubtargs=-MaxParallelActions=6"
if($LASTEXITCODE){throw 'Packaging failed'}
node "$PSScriptRoot\runtime.cjs"
if($LASTEXITCODE){throw 'Desktop install failed'}
