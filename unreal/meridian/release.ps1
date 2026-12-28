param([string]$Folder = (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Switchback Meridian 10.0'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
Set-Location -LiteralPath $root
$dir='out/meridian-client'
$renderer='out/Apex90/Saved/Atlas/Windows/Pass/Binaries/Win64/PassMeridian.exe'
if(!(Test-Path -LiteralPath $renderer)){throw 'Build the Windows renderer first'}
function Invoke-MeridianTool([string]$program){& $program @args; if($LASTEXITCODE){throw "$program failed"}}
Invoke-MeridianTool node unreal/meridian/client.cjs
Invoke-MeridianTool node unreal/lab/build.cjs --output "$dir/Meridian Lab.html" --meridian --cape
$env:SWITCHBACK_TEST_CLIENT=(Resolve-Path -LiteralPath "$dir/assets/index.html").Path
$env:FIELD_LAB=(Resolve-Path -LiteralPath "$dir/Meridian Lab.html").Path
$tool="$env:LOCALAPPDATA\SwitchbackSDK"
if(!$env:FFMPEG){$env:FFMPEG=(Get-ChildItem "$tool\media\imageio_ffmpeg\binaries\ffmpeg*.exe")[0].FullName}
Invoke-MeridianTool node --test --test-concurrency=2 unreal/precision/ride.test.cjs unreal/precision/capture.test.cjs unreal/meridian/meridian.test.cjs unreal/roadlab/model.test.cjs unreal/roadlab/ride.test.cjs unreal/coach/coach.test.cjs unreal/footage/match.test.cjs unreal/footage/timing.test.cjs
Invoke-MeridianTool node unreal/coach/check.cjs $dir
Invoke-MeridianTool node unreal/footage/check.cjs $dir
$env:JAVA_HOME=(Get-ChildItem $tool -Directory -Filter 'jdk-17*')[0].FullName
$env:Path="$env:JAVA_HOME\bin;$tool\android-15;$env:Path"
$tests="$dir/check"
New-Item $tests -ItemType Directory -Force|Out-Null
$java=Get-Content "$dir/Ride.java" -Raw -Encoding UTF8
("package local.switchback.ride;"+"$([Environment]::NewLine)"+$java.Substring($java.IndexOf("class Frames {")))|Set-Content "$tests/Frames.java" -Encoding ascii
Invoke-MeridianTool javac -encoding UTF-8 --release 8 -d $tests "$tests/Frames.java" SensorFrames.java ClickInput.java DirectPower.java TestFrames.java TestDirect.java
Invoke-MeridianTool java -cp $tests local.switchback.ride.TestFrames
& "$dir/apk.ps1"
function Get-MeridianSigner([string]$apk){
 $cert=apksigner.bat verify --print-certs $apk |Select-String 'Signer #1 certificate SHA-256 digest:'
 if($LASTEXITCODE -or !$cert){throw 'Signing check failed'}
 return $cert.Line
}
$prior='../Switchback-Field.apk'
$apk="$dir/Switchback-Meridian.apk"
if(Test-Path -LiteralPath $prior){
 if((Get-MeridianSigner $prior) -ne (Get-MeridianSigner $apk)){throw 'Unexpected signing key'}
 Write-Output 'Same signer as the field APK'
}
$folderPath=(New-Item -Path $Folder -ItemType Directory -Force).FullName
$ws=New-Object -ComObject WScript.Shell
function Add-MeridianShortcut([string]$Name,[string]$Target,[string]$Flags=''){
 $file=Join-Path $folderPath "$Name.lnk"
 $lnk=$ws.CreateShortcut($file)
 $lnk.TargetPath=(Resolve-Path -LiteralPath $Target).Path
 $lnk.WorkingDirectory=$root
 $lnk.Arguments=$Flags
 $lnk.Save()
 $verify=$ws.CreateShortcut($file)
 if($verify.Arguments -ne $Flags -or !(Test-Path -LiteralPath $verify.TargetPath)){throw "Invalid shortcut $Name"}
}
$launch='out/MeridianRuntime/Launch.cmd'
Add-MeridianShortcut '1 - PC Demo' $launch
Add-MeridianShortcut '2 - Phone host' $launch 'phone'
Add-MeridianShortcut 'Eco - Phone host' $launch 'phone eco'
Add-MeridianShortcut 'Manual pairing - PC viewer' "$dir/assets/index.html"
Copy-Item -LiteralPath $apk,"$dir/Meridian Lab.html","$PSScriptRoot/Ride guide.txt" -Destination $folderPath -Force
$video='out/MeridianReview/Meridian.mp4'
if(Test-Path -LiteralPath $video){
 Invoke-MeridianTool $env:FFMPEG -v error -xerror -i $video -f null -
 Copy-Item -LiteralPath $video -Destination "$folderPath/3 - Ride preview.mp4" -Force
}
Write-Output $folderPath
