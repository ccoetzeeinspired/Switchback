param([string]$Blender='blender')
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot\..\.."
try {
 foreach($pose in 'down','up'){
  & $Blender -b --factory-startup --python-exit-code 1 -t 8 -P unreal/genesis/studio.py -- rider human expression texture transfer runtime $pose
  if($LASTEXITCODE){throw "Failed to bake $pose"}
 }
 node unreal/apex/pack.cjs
 if($LASTEXITCODE){throw 'Pose topology mismatch'}
 node unreal/apex/athlete.test.cjs
 if($LASTEXITCODE){throw 'Invalid rider export'}
}finally{Pop-Location}
