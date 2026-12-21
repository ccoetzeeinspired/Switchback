$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\.."
$log="$PSScriptRoot\baselineHost.log"
$server=Start-Process -WindowStyle Hidden -PassThru node -ArgumentList 'out/SummitRuntime/host.cjs --ride --hd' -RedirectStandardOutput $log -RedirectStandardError "$PSScriptRoot\baselineHostErr.log"
try {
 for($i=0;$i -lt 65;$i++){
  if($server.HasExited){throw '6.0 not available'}
  if(Select-String 'Unreal connected' $log -Quiet){break}
  Start-Sleep -Seconds 1
 }
 node unreal/velum/benchmark.cjs --baseline
 if($LASTEXITCODE){throw 'Benchmark failed'}
}finally{if(!$server.HasExited){$server.Kill()}}
