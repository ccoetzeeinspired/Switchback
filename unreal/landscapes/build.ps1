param([switch]$Offline, [switch]$SkipEditor, [switch]$SkipModels, [switch]$MapsOnly, [int]$Jobs=4)
$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\..\out\Landscapes")
if(!$Offline){
 python "$PSScriptRoot\fetch.py"
 if($LASTEXITCODE){throw 'Retrieval failed'}
}
if(!$SkipModels){
 $blender=if($env:BLENDER){$env:BLENDER}else{"$env:LOCALAPPDATA\SwitchbackSDK\blender-4.5.15-windows-x64\blender.exe"}
 & $blender -b --factory-startup --threads $Jobs --python-exit-code 1 --python "$PSScriptRoot\models.py"
 if($LASTEXITCODE){throw 'Model preparation failed'}
}
node "$PSScriptRoot\stage.cjs"
if($LASTEXITCODE){throw 'Project preparation failed'}
$project="$target\Pass.uproject"
if(!$SkipEditor){
 & "$engine\Build\BatchFiles\Build.bat" PassEditor Win64 Development "-Project=$project" -WaitMutex "-MaxParallelActions=$Jobs"
 if($LASTEXITCODE){throw 'Editor build failed'}
}
& "$engine\Binaries\Win64\UnrealEditor-Cmd.exe" $project -run=pythonscript "-script=$target\ShadersAtlas\materials.py" -EnablePlugins=PythonScriptPlugin -unattended -nop4 -nosplash -nullrhi -stdout -NoSound
if($LASTEXITCODE -or !(Test-Path "$target\Content\Pass\M_Horizon.uasset")){throw 'Material build failed'}
if($MapsOnly){return}
$started=[DateTime]::UtcNow
& "$engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" "-stagingdirectory=$target\Saved\Reality" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -nodebuginfo -unattended -nocompileeditor -utf8output "-ubtargs=-MaxParallelActions=$Jobs"
if($LASTEXITCODE){throw 'Packaging failed'}
$logs=Get-ChildItem -LiteralPath "$engine\Programs\AutomationTool\Saved" -File -Filter 'Cook-*.txt' | Where-Object {$_.LastWriteTimeUtc -ge $started}
foreach($log in $logs){
 if(Select-String -LiteralPath $log.FullName -Pattern 'Failed to compile Material|Default Material will be used' -Quiet){throw 'Material fallback in cooked build'}
}
node "$PSScriptRoot\runtime.cjs"
if($LASTEXITCODE){throw 'Desktop install failed'}
