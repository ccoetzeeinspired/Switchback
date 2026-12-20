$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$t="$env:LOCALAPPDATA\SwitchbackSDK"
New-Item -ItemType Directory -Force $t | Out-Null
if(Test-Path "$t\android-35\android.jar"){
 $env:JAVA_HOME=(Get-ChildItem $t -Directory -Filter 'jdk-17*')[0].FullName
 $tools="$t\android-15"
 $jar="$t\android-35\android.jar"
}else{
 $tools="$env:ANDROID_HOME\build-tools\35.0.0"
 $jar="$env:ANDROID_HOME\platforms\android-35\android.jar"
}
if(!(Test-Path $jar)){throw "Install Android API 35 and set ANDROID_HOME."}
$env:Path="$env:JAVA_HOME\bin;$tools;$env:Path"
function Invoke-BuildStep($program){ & $program @args; if($LASTEXITCODE){throw "$program failed"} }
Invoke-BuildStep npm.cmd run bundle
if(!(Test-Path assets/personal.js)){New-Item -ItemType File assets/personal.js | Out-Null}
New-Item -ItemType Directory -Force out | Out-Null
Invoke-BuildStep javac -encoding UTF-8 --release 8 -classpath $jar -d out Ride.java ClickInput.java ClickPair.java Sensors.java SensorFrames.java DirectPower.java
New-Item -ItemType Directory -Force out/tests | Out-Null
Invoke-BuildStep javac -encoding UTF-8 -classpath out -d out/tests TestFrames.java TestDirect.java
Invoke-BuildStep java -cp 'out;out/tests' local.switchback.ride.TestFrames
Invoke-BuildStep jar cf out/classes.jar -C out local
Invoke-BuildStep d8.bat --lib $jar --min-api 26 --output out out/classes.jar
Invoke-BuildStep aapt2 compile --dir res -o out/res.zip
Invoke-BuildStep aapt2 link -I $jar --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
Invoke-BuildStep jar uf out/base.apk -C out classes.dex
Invoke-BuildStep zipalign -f 4 out/base.apk out/aligned.apk
$key="$t\personal.jks"
if(!(Test-Path $key)){
 [IO.File]::WriteAllText("$t\keypass",[guid]::NewGuid().ToString('N'))
 Invoke-BuildStep keytool -genkeypair -keystore $key "-storepass:file" "$t\keypass" -alias personal -keyalg RSA -validity 10000 -dname CN=Switchback
}
Invoke-BuildStep apksigner.bat sign --ks $key --ks-pass "file:$t\keypass" --out Switchback.apk out/aligned.apk
Invoke-BuildStep apksigner.bat verify --verbose Switchback.apk
# The secondary APK uses the same signing key and data directory. Only this variant can open a LAN socket.
$xml=(Get-Content AndroidManifest.xml -Raw).Replace('<uses-sdk','<uses-permission android:name="android.permission.INTERNET"/><uses-sdk').Replace('versionName="1.0.1"','versionName="1.0.1-lan"')
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'out/AndroidManifest.xml'),$xml,[Text.UTF8Encoding]::new($false))
Invoke-BuildStep aapt2 link -I $jar --manifest out/AndroidManifest.xml -A assets -o out/lan.apk out/res.zip
Invoke-BuildStep jar uf out/lan.apk -C out classes.dex
Invoke-BuildStep zipalign -f 4 out/lan.apk out/lan-aligned.apk
Invoke-BuildStep apksigner.bat sign --ks $key --ks-pass "file:$t\keypass" --out Switchback-LAN.apk out/lan-aligned.apk
Invoke-BuildStep apksigner.bat verify Switchback-LAN.apk
Invoke-BuildStep node src/desktop.cjs
