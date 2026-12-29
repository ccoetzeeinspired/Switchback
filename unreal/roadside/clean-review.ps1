# Only known temporary takes, after the separately saved release is verified.
param([switch]$Apply,[string]$Folder,[switch]$Landscapes,[switch]$Atmosphere,[switch]$Streets,[switch]$Identity)
$edition=if($Identity){'Identity'}elseif($Streets){'Streets'}elseif($Atmosphere){'Atmosphere'}elseif($Landscapes){'Landscapes'}else{'Roadside'}
$version=if($Identity){'10.6'}elseif($Streets){'10.5'}elseif($Atmosphere){'10.4'}elseif($Landscapes){'10.3'}else{'10.2'}
if(!$Folder){$Folder=Join-Path ([Environment]::GetFolderPath('Desktop')) "Switchback Reality $version"}
$takes=if($Identity){'streets','identity'}elseif($Streets){'atmosphere','streets'}elseif($Atmosphere){'landscapes','atmosphere'}elseif($Landscapes){'roadside','landscapes'}else{'tarmac','roadside'}
$shots=if($Identity -or $Streets -or $Landscapes -or $Atmosphere){'city','avenue','promenade','stelvio','water','fork','summit'}else{'city','peak','stelvio','rain','water','fork','summit'}
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$review="$root\out\${edition}Review"
foreach($path in "$root\out",$review,"$review\$($takes[0])","$review\$($takes[1])"){
 $item=Get-Item -LiteralPath $path
 if($item.FullName -ne $path -or !$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Unexpected directory $path"}
}
foreach($name in 'Compare.html','Cape Tour.html',"$edition.mp4"){
 $dest=Join-Path $Folder $name
 if((Get-FileHash -LiteralPath "$review\$name").Hash -ne (Get-FileHash -LiteralPath $dest).Hash){throw 'Verify the desktop release first'}
}
$size=0
foreach($shot in $shots){
 $files=@("$review\cut-$shot.mp4")
 foreach($take in $takes){
  foreach($ext in 'webm','mkv','rtp.json','h264'){$files+="$review\$take\$shot.$ext"}
 }
 foreach($file in $files){
  if(!(Test-Path -LiteralPath $file -PathType Leaf)){continue}
  $item=Get-Item -LiteralPath $file
  if($item.FullName -ne $file -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Unexpected file $file"}
  $size+=$item.Length
  if($Apply){Remove-Item -LiteralPath $item.FullName}
 }
}
Write-Output ("Matched {0:N1} MiB of intermediate takes, apply = $Apply" -f ($size/1MB))
