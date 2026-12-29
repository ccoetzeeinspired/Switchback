# Preview by default. Only remove compiler outputs in known UE projects.
param([switch]$Apply,[switch]$MeridianOnly,[switch]$TarmacOnly,[switch]$RoadsideOnly,[switch]$LandscapesOnly,[switch]$AtmosphereOnly,[switch]$StreetsOnly,[switch]$IdentityOnly)
$ErrorActionPreference='Stop'
if(Get-Process Pass,PassClear,PassMeridian,UnrealEditor,cl,link,UnrealBuildTool -ErrorAction SilentlyContinue){throw 'Close renderers and finish builds first.'}
$root=(Resolve-Path "$PSScriptRoot\..\out").Path
function Test-LocalOutput([string]$file){
 $item=Get-Item -LiteralPath $file
 if(!$item.FullName.StartsWith("$root\",[StringComparison]::OrdinalIgnoreCase)){throw $file}
 while($item){
  if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Link in $file"}
  if($item.FullName -eq $root){return}
  $item=if($item -is [IO.DirectoryInfo]){$item.Parent}else{$item.Directory}
 }
 throw $file
}
$bytes=0
foreach($project in 'PassRelease','Horizon','Horizon44','Atlas51','Atlas52','Atlas53','Atlas60','Atlas61','Atlas62','Atlas63','Atlas64','Atlas65','Apex90','Meridian','Tarmac','Roadside','Landscapes','Atmosphere','Streets','Identity'){
 if($IdentityOnly -and $project -ne 'Identity'){continue}
 if($StreetsOnly -and $project -ne 'Streets'){continue}
 if($AtmosphereOnly -and $project -ne 'Atmosphere'){continue}
 if($LandscapesOnly -and $project -ne 'Landscapes'){continue}
 if($RoadsideOnly -and $project -ne 'Roadside'){continue}
 if($TarmacOnly -and $project -ne 'Tarmac'){continue}
 if($MeridianOnly -and $project -ne 'Meridian'){continue}
 $dir="$root\$project"
 $bin="$dir\Binaries\Win64"
 $items=@()
 if(Test-Path "$bin\Pass.pdb"){$items+="$bin\Pass.pdb"}
 if(Test-Path "$dir\Intermediate\Build"){
  $items+=@(Get-ChildItem "$dir\Intermediate\Build" -Recurse -File -Filter 'SharedPCH*.pch' | Select-Object -ExpandProperty FullName)
 }
 if((Test-Path "$bin\Pass.exe") -and (Test-Path "$dir\Saved")){
  Test-LocalOutput "$bin\Pass.exe"
  $loose=Get-Item "$bin\Pass.exe"
  $search=if($project -eq 'Meridian'){"$root\Apex90\Saved\Atlas\Windows\Pass\Binaries\Win64"}else{"$dir\Saved"}
  if(!(Test-Path -LiteralPath $search)){continue}
  foreach($copy in Get-ChildItem -LiteralPath $search -File -Recurse -Filter 'Pass*.exe'){
   if($copy.Length -ne $loose.Length -or $copy.Name -notin 'Pass.exe','PassClear.exe','PassMeridian.exe'){continue}
   Test-LocalOutput $copy.FullName
   if((Get-FileHash $copy.FullName).Hash -eq (Get-FileHash $loose.FullName).Hash){$items+=$loose.FullName;break}
  }
 }
 foreach($p in $items){
  Test-LocalOutput $p
  $bytes+=(Get-Item -LiteralPath $p).Length
  Write-Output "$project $([IO.Path]::GetFileName($p))"
  if($Apply){Remove-Item -LiteralPath $p}
 }
}
Write-Output ("Matched {0:N2} GiB, apply = $Apply" -f ($bytes/1GB))
