param([string]$Folder=(Join-Path ([Environment]::GetFolderPath('Desktop')) 'Switchback Reality 10.2'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$launcher="$root\out\RoadsideRuntime\Launch.cmd"
$client="$root\out\roadside-client\assets\index.html"
$review="$root\out\RoadsideReview"
$renderer="$root\out\Roadside\Saved\Reality\Windows\Pass\Binaries\Win64\Pass.exe"
foreach($asset in $launcher,$client,$renderer,"$review\Compare.html","$review\Cape Tour.html","$review\Roadside.mp4"){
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
Add-RoadsideShortcut 'Eco - Phone host' $launcher 'phone eco'
Add-RoadsideShortcut 'Manual pairing - PC viewer' $client
foreach($name in 'Compare.html','Cape Tour.html','Roadside.mp4'){
 $dest=Join-Path $folderPath $name
 $from=Join-Path $review $name
 Copy-Item -LiteralPath $from -Destination $dest -Force
 if((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath $from).Hash){throw "Copy failed for $name"}
}
Copy-Item -LiteralPath "$PSScriptRoot\Start here.txt" -Destination $folderPath -Force
Write-Output $folderPath
