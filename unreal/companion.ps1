$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$t="$env:LOCALAPPDATA\SwitchbackSDK"
$env:JAVA_HOME=(Get-ChildItem $t -Directory -Filter 'jdk-17*')[0].FullName
$jar="$t\android-35\android.jar"
$env:Path="$env:JAVA_HOME\bin;$t\android-15;$env:Path"
function Invoke-PassTool($program){ & $program @args; if($LASTEXITCODE){throw "$program failed"} }
Invoke-PassTool node unreal/stage.cjs
Invoke-PassTool javac -encoding UTF-8 --release 8 -classpath $jar -d out/pass out/pass/Ride.java ClickInput.java ClickPair.java Sensors.java SensorFrames.java DirectPower.java
Invoke-PassTool jar cf out/pass/classes.jar -C out/pass local
Invoke-PassTool d8.bat --lib $jar --min-api 26 --output out/pass out/pass/classes.jar
Invoke-PassTool aapt2 compile --dir res -o out/pass/res.zip
Invoke-PassTool aapt2 link -I $jar --manifest out/pass/AndroidManifest.xml -A out/pass/assets -o out/pass/base.apk out/pass/res.zip
Invoke-PassTool jar uf out/pass/base.apk -C out/pass classes.dex
Invoke-PassTool zipalign -f 4 out/pass/base.apk out/pass/aligned.apk
Invoke-PassTool apksigner.bat sign --ks "$t\personal.jks" --ks-pass "file:$t\keypass" --out out/pass/Switchback-Pass.apk out/pass/aligned.apk
Invoke-PassTool apksigner.bat verify --verbose out/pass/Switchback-Pass.apk
Copy-Item out/pass/Switchback-Pass.apk "$PSScriptRoot\Switchback-Pass.apk"
