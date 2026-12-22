$ErrorActionPreference='Stop'
$dir="$env:LOCALAPPDATA\SwitchbackSDK"
New-Item -ItemType Directory -Force -Path $dir|Out-Null
$v='4.5.15'
$base="https://download.blender.org/release/Blender4.5/blender-$v"
$name="blender-$v-windows-x64"
if(!(Test-Path "$dir\$name\blender.exe")){
 $sha=(curl.exe -fsSL "$base.sha256"|Select-String "$name.zip").Line.Split(' ')[0]
 if($sha.Length -ne 64){throw 'No official checksum'}
 curl.exe -fsSL --retry 2 "$base-windows-x64.zip" -o "$dir\$name.zip"
 if($LASTEXITCODE -or (Get-FileHash "$dir\$name.zip").Hash -ne $sha){throw 'Download or checksum failed'}
 tar.exe -xf "$dir\$name.zip" -C $dir
 if($LASTEXITCODE){throw 'Extraction failed'}
 Remove-Item -LiteralPath "$dir\$name.zip"
}
& "$dir\$name\blender.exe" --version|Select-Object -First 1
