$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\out\PassRelease")
New-Item -ItemType Directory -Force "$target\Content\Pass" | Out-Null
foreach($part in 'Source','Config','Pass.uproject'){
 Copy-Item "$PSScriptRoot\$part" -Destination $target -Recurse -Force
}
$project="$target\Pass.uproject"
& "$engine\Build\BatchFiles\Build.bat" PassEditor Win64 Development "-Project=$project" -WaitMutex -MaxParallelActions=6
if($LASTEXITCODE){throw "Editor compilation failed"}
if(!(Test-Path "$target\Content\Pass\M_Palette.uasset")){
 & "$engine\Binaries\Win64\UnrealEditor-Cmd.exe" $project -run=pythonscript "-script=$PSScriptRoot\palette.py" -EnablePlugins=PythonScriptPlugin -unattended -nop4 -nosplash -nullrhi -stdout
 if(!(Test-Path "$target\Content\Pass\M_Palette.uasset")){throw "Material generation failed"}
}
& "$engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -nodebuginfo -unattended -nocompileeditor -utf8output "-ubtargs=-MaxParallelActions=6"
if($LASTEXITCODE){throw "Packaging failed"}
