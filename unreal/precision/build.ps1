$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\.."
node unreal/precision/prepare.cjs
if($LASTEXITCODE){throw 'Staging failed'}
node --test unreal/precision/response.test.cjs unreal/precision/dynamics.test.cjs unreal/precision/meter.test.cjs unreal/precision/ride.test.cjs unreal/precision/capture.test.cjs unreal/precision/endurance.test.cjs
if($LASTEXITCODE){throw 'Replay failed'}
$tool="$env:LOCALAPPDATA\SwitchbackSDK"
$env:JAVA_HOME=(Get-ChildItem $tool -Directory -Filter 'jdk-17*')[0].FullName
$env:Path="$env:JAVA_HOME\bin;$tool\android-15;$env:Path"
$dir='out/precision-client'
$tests="$dir/check"
New-Item $tests -ItemType Directory -Force|Out-Null
$java=Get-Content "$dir/Ride.java" -Raw -Encoding UTF8
("package local.switchback.ride;"+"$([Environment]::NewLine)"+$java.Substring($java.IndexOf("class Frames {")))|Set-Content "$tests/Frames.java" -Encoding ascii
javac -encoding UTF-8 --release 8 -d $tests "$tests/Frames.java" SensorFrames.java ClickInput.java DirectPower.java TestFrames.java TestDirect.java
if($LASTEXITCODE){throw 'Frame test compilation failed'}
java -cp $tests local.switchback.ride.TestFrames
if($LASTEXITCODE){throw 'Frame test failed'}
& "$dir/apk.ps1"
function Get-CompanionSigner([string]$apk){
 $cert=apksigner.bat verify --print-certs $apk |Select-String 'Signer #1 certificate SHA-256 digest:'
 if($LASTEXITCODE -or !$cert){throw 'Signing check failed'}
 return $cert.Line
}
$prior='../Switchback-Road.apk'
if(Test-Path $prior){
 if((Get-CompanionSigner $prior) -ne (Get-CompanionSigner "$dir/Switchback-Precision.apk")){throw 'Unexpected signing key'}
 Write-Output 'Same signer as Precision 7.2'
}
Copy-Item "$dir/Switchback-Precision.apk" '../Switchback-Field.apk' -Force
