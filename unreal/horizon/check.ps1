param([switch]$Sweep,[switch]$Record,[switch]$Endurance)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\.."
$render=if($Sweep){'--sweep --eco'}else{'--hd'}
$hostLog="$PSScriptRoot\host.log"
$server=Start-Process -WindowStyle Hidden -PassThru node -ArgumentList "out/H44Runtime/host.cjs --ride $render" -RedirectStandardOutput $hostLog -RedirectStandardError "$PSScriptRoot\hostErr.log"
try{
 for($i=0;$i -lt 75;$i++){
  if($server.HasExited){throw 'Host stopped before connection'}
  if(Select-String 'Unreal connected' $hostLog -Quiet){break}
  Start-Sleep -Seconds 1
 }
 if($Sweep){
  node unreal/horizon/showcase.cjs --sweep
  if($LASTEXITCODE){throw 'Route traversal failed'}
 }elseif($Endurance){
  node unreal/horizon/showcase.cjs --hd --endurance
  if($LASTEXITCODE){throw 'Continuous ride test failed'}
 }elseif($Record){
  node unreal/horizon/showcase.cjs --hd --video --start=80300
  if($LASTEXITCODE){throw 'Recording failed'}
 }else{
  node unreal/horizon/showcase.cjs --hd --button
  if($LASTEXITCODE){throw 'Connection or pause failed'}
  node unreal/horizon/showcase.cjs --hd --tour
  if($LASTEXITCODE){throw 'Comparison failed'}
 }
}finally{
 if(!$server.HasExited){$server.Kill()}
}
