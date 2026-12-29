param([string]$Folder,[switch]$Landscapes,[switch]$Atmosphere,[switch]$Streets,[switch]$Identity)
$edition=if($Identity){'Identity'}elseif($Streets){'Streets'}elseif($Atmosphere){'Atmosphere'}elseif($Landscapes){'Landscapes'}else{'Roadside'}
$version=if($Identity){'10.6'}elseif($Streets){'10.5'}elseif($Atmosphere){'10.4'}elseif($Landscapes){'10.3'}else{'10.2'}
if(!$Folder){$Folder=Join-Path ([Environment]::GetFolderPath('Desktop')) "Switchback Reality $version"}
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$launcher="$root\out\${edition}Runtime\Launch.cmd"
$client="$root\out\$($edition.ToLowerInvariant())-client\assets\index.html"
$review="$root\out\${edition}Review"
$renderer="$root\out\$edition\Saved\Reality\Windows\Pass\Binaries\Win64\Pass.exe"
foreach($asset in $launcher,$client,$renderer,"$review\Compare.html","$review\Cape Tour.html","$review\$edition.mp4"){
 if(!(Test-Path -LiteralPath $asset -PathType Leaf)){throw "Missing release file $asset"}
}
$folderPath=(New-Item -Path $Folder -ItemType Directory -Force).FullName
$ws=New-Object -ComObject WScript.Shell
function Add-RoadsideShortcut([string]$Name,[string]$Target,[string]$Flags=''){
 $file=Join-Path $folderPath "$Name.lnk"
 $lnk=$ws.CreateShortcut($file)
 $lnk.TargetPath=(Resolve-Path -LiteralPath $Target).Path
 $lnk.WorkingDirectory=$root
 $lnk.Arguments=$Flags
 $lnk.Save()
 $verify=$ws.CreateShortcut($file)
 if($verify.Arguments -ne $Flags -or !(Test-Path -LiteralPath $verify.TargetPath)){throw "Invalid shortcut $Name"}
}
Add-RoadsideShortcut '1 - PC demo' $launcher
Add-RoadsideShortcut '2 - Phone host' $launcher 'phone'
if($Identity -or $Streets -or $Landscapes -or $Atmosphere){Add-RoadsideShortcut '3 - Ride lab' "$root\out\meridian-client\Meridian Lab.html"}
Add-RoadsideShortcut 'Eco - Phone host' $launcher 'phone eco'
if($Identity -or $Streets){
 Add-RoadsideShortcut 'Quiet - PC demo' $launcher 'demo quiet'
 Add-RoadsideShortcut 'Quiet - Phone host' $launcher 'phone quiet'
}
Add-RoadsideShortcut 'Manual pairing - PC viewer' $client
foreach($name in 'Compare.html','Cape Tour.html',"$edition.mp4"){
 $dest=Join-Path $folderPath $name
 $from=Join-Path $review $name
 Copy-Item -LiteralPath $from -Destination $dest -Force
 if((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath $from).Hash){throw "Copy failed for $name"}
}
$guide=if($Identity){"$PSScriptRoot\..\identity\Start here.txt"}elseif($Streets){"$PSScriptRoot\..\streets\Start here.txt"}elseif($Atmosphere){"$PSScriptRoot\..\atmosphere\Start here.txt"}elseif($Landscapes){"$PSScriptRoot\..\landscapes\Start here.txt"}else{"$PSScriptRoot\Start here.txt"}
Copy-Item -LiteralPath $guide -Destination $folderPath -Force
Write-Output $folderPath
