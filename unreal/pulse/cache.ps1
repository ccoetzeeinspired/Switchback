# Report by default. Only remove generated Unreal compiler headers.
param([switch]$Clear)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$files=@()
foreach($build in 'PassRelease','PassAtlas','Horizon','Horizon44','Atlas51','Atlas52','Atlas53','Atlas60','Atlas61','Atlas62','Atlas63','Atlas64','Atlas65'){
 $dir=$root
 foreach($part in 'out',$build,'Intermediate','Build','Win64','x64'){
  $dir=Join-Path $dir $part
  if(!(Test-Path -LiteralPath $dir)){break}
  if((Get-Item -LiteralPath $dir).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Linked path $dir"}
 }
 if(!$dir.EndsWith('\x64') -or !(Test-Path -LiteralPath $dir)){continue}
 foreach($target in 'Pass\Development\Engine','PassEditor\Development\UnrealEd','Pass\Development\Core','PassEditor\Development\Core'){
  $base=$dir
  foreach($part in $target.Split('\')){
   $base=Join-Path $base $part
   if(!(Test-Path -LiteralPath $base)){break}
   if((Get-Item -LiteralPath $base).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Linked path $base"}
  }
  if(!(Test-Path -LiteralPath $base)){continue}
  $files+=@(Get-ChildItem -LiteralPath $base -File -Filter 'SharedPCH.*.h.pch' | Where-Object {
   $_.Name -match '^SharedPCH\.[\w.]+\.h\.pch$' -and $_.DirectoryName -eq $base -and !($_.Attributes -band [IO.FileAttributes]::ReparsePoint)
  })
 }
}
$files|Group-Object {($_.FullName.Substring($root.Length+5) -split '\\')[0]}|ForEach-Object {
 '{0}   {1} files   {2:N2} GiB' -f $_.Name,$_.Count,(($_.Group|Measure-Object Length -Sum).Sum/1GB)
}
if($Clear -and $files.Count){
 if(Get-Process -Name cl,UnrealBuildTool,UnrealEditor -ErrorAction SilentlyContinue){throw 'Wait for the editor and compiler to exit.'}
 foreach($file in $files){Remove-Item -LiteralPath $file.FullName}
 "Removed $($files.Count) generated headers"
}
