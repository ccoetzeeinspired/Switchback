param([string]$Folder=(Join-Path ([Environment]::GetFolderPath('Desktop')) 'Switchback Reality 10.1'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$launcher="$root\out\TarmacRuntime\Launch.cmd"
$client="$root\out\tarmac-client\assets\index.html"
$review="$root\out\TarmacReview"
$renderer="$root\out\Tarmac\Saved\Reality\Windows\Pass\Binaries\Win64\Pass.exe"
foreach($asset in $launcher,$client,$renderer,"$review\Compare.html","$review\Tarmac.mp4"){
 if(!(Test-Path -LiteralPath $asset -PathType Leaf)){throw "Missing release file $asset"}
}
$folderPath=(New-Item -Path $Folder -ItemType Directory -Force).FullName
$ws=New-Object -ComObject WScript.Shell
function Add-TarmacShortcut([string]$Name,[string]$Target,[string]$Flags=''){
 $file=Join-Path $folderPath "$Name.lnk"
 $lnk=$ws.CreateShortcut($file)
 $lnk.TargetPath=(Resolve-Path -LiteralPath $Target).Path
 $lnk.WorkingDirectory=$root
 $lnk.Arguments=$Flags
 $lnk.Save()
 $verify=$ws.CreateShortcut($file)
 if($verify.Arguments -ne $Flags -or !(Test-Path -LiteralPath $verify.TargetPath)){throw "Invalid shortcut $Name"}
}
Add-TarmacShortcut '1 - PC demo' $launcher
Add-TarmacShortcut '2 - Phone host' $launcher 'phone'
Add-TarmacShortcut 'Eco - Phone host' $launcher 'phone eco'
Add-TarmacShortcut 'Manual pairing - PC viewer' $client
foreach($name in 'Compare.html','Tarmac.mp4'){
 $dest=Join-Path $folderPath $name
 $from=Join-Path $review $name
 Copy-Item -LiteralPath $from -Destination $dest -Force
 if((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath $from).Hash){throw "Copy failed for $name"}
}
Copy-Item -LiteralPath "$PSScriptRoot\Start here.txt" -Destination $folderPath -Force
Write-Output $folderPath
