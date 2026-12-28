# Only known temporary takes, after the separately saved release is verified.
param([switch]$Apply,[string]$Folder=(Join-Path ([Environment]::GetFolderPath('Desktop')) 'Switchback Reality 10.2'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$review="$root\out\RoadsideReview"
foreach($path in "$root\out",$review,"$review\tarmac","$review\roadside"){
 $item=Get-Item -LiteralPath $path
 if($item.FullName -ne $path -or !$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Unexpected directory $path"}
}
foreach($name in 'Compare.html','Cape Tour.html','Roadside.mp4'){
 $dest=Join-Path $Folder $name
 if((Get-FileHash -LiteralPath "$review\$name").Hash -ne (Get-FileHash -LiteralPath $dest).Hash){throw 'Verify the desktop release first'}
}
$size=0
foreach($shot in 'city','peak','stelvio','rain','water','fork','summit'){
 $files=@("$review\cut-$shot.mp4")
 foreach($take in 'tarmac','roadside'){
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
