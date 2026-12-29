param([switch]$SkipEditor, [switch]$ReuseMaterial, [switch]$MapsOnly, [int]$Jobs=4)
$ErrorActionPreference='Stop'
$engine=if($env:SWITCHBACK_ENGINE){$env:SWITCHBACK_ENGINE}else{'C:\Program Files\Epic Games\UE_5.9\Engine'}
$target=[IO.Path]::GetFullPath("$PSScriptRoot\..\..\out\Identity")
node "$PSScriptRoot\stage.cjs"
if($LASTEXITCODE){throw 'Project preparation failed'}
$project="$target\Pass.uproject"
if(!$SkipEditor){
 & "$engine\Build\BatchFiles\Build.bat" PassEditor Win64 Development "-Project=$project" -WaitMutex "-MaxParallelActions=$Jobs"
 if($LASTEXITCODE){throw 'Editor build failed'}
}
if($ReuseMaterial -and !(Test-Path "$target\Content\Pass\M_Horizon.uasset")){
 throw 'Run the material build before reusing it'
}
if(!$ReuseMaterial){
 & "$engine\Binaries\Win64\UnrealEditor-Cmd.exe" $project -run=pythonscript "-script=$target\ShadersAtlas\materials.py" -EnablePlugins=PythonScriptPlugin -unattended -nop4 -nosplash -nullrhi -stdout -NoSound
 if($LASTEXITCODE -or !(Test-Path "$target\Content\Pass\M_Horizon.uasset")){throw 'Material build failed'}
}
if($MapsOnly){return}
$fallback=$false
& "$engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" "-stagingdirectory=$target\Saved\Reality" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -nodebuginfo -unattended -nocompileeditor -utf8output "-ubtargs=-MaxParallelActions=$Jobs" | ForEach-Object {
 # AutomationTool can move the Cook log during staging, even when it
 # returns success after substituting the default material.
 if([string]$_ -match 'Failed to compile Material|Default Material will be used'){$fallback=$true}
 $_
}
if($LASTEXITCODE){throw 'Packaging failed'}
if($fallback){throw 'Material fallback in cooked build'}
node "$PSScriptRoot\runtime.cjs"
if($LASTEXITCODE){throw 'Desktop install failed'}
if((Test-Path "$target\Saved\streets.bin") -and (Test-Path "$target\..\map52\cape-city.osm.pbf")){
 python "$PSScriptRoot\places.py"
 if($LASTEXITCODE){throw 'Building attributes failed'}
}
