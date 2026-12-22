param([string]$Folder = (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Switchback Apex 9.0'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot\..\..").Path
$dir=(New-Item -ItemType Directory -Force -Path $Folder).FullName
$ws=New-Object -ComObject WScript.Shell
function Add-ApexShortcut([string]$Name,[string]$Target,[string]$Flags=''){
 $file=Join-Path $dir "$Name.lnk"
 $lnk=$ws.CreateShortcut($file)
 $lnk.TargetPath=(Resolve-Path -LiteralPath $Target).Path
 $lnk.WorkingDirectory=$root
 $lnk.Arguments=$Flags
 $lnk.Save()
 $saved=$ws.CreateShortcut($file)
 if($saved.Arguments -ne $Flags -or !(Test-Path -LiteralPath $saved.TargetPath)){throw "Invalid shortcut $Name"}
}
$launch="$PSScriptRoot\Launch.cmd"
Add-ApexShortcut '1 - PC Demo' $launch
Add-ApexShortcut '2 - Phone host' $launch 'phone'
Add-ApexShortcut 'Classic rider - PC Demo' $launch 'classic'
Add-ApexShortcut 'Eco - PC Demo' $launch 'eco'
Add-ApexShortcut 'Eco - Phone host' $launch 'phone eco'
Add-ApexShortcut 'Ultra - Phone host' $launch 'phone ultra'
Add-ApexShortcut 'Manual pairing - PC viewer' "$root\out\apex-client\assets\index.html"
Copy-Item -LiteralPath "$PSScriptRoot\Ride guide.txt" -Destination $dir
$movie="$root\out\apex-review\genesis\Apex.mp4"
if(Test-Path -LiteralPath $movie){
 Copy-Item -LiteralPath $movie -Destination "$dir\3 - Chapmans Peak.mp4"
}
Write-Output $dir
