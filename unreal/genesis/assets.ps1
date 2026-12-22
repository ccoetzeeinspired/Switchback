$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot '..\..\out\genesis'
New-Item -ItemType Directory -Force $root|Out-Null
$origin='https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data'
function Get-RiderAsset($file,$url,$expected){
 $dest=Join-Path $root $file
 if(!(Test-Path $dest)){curl.exe -fsSL --retry 3 "$origin/$url" -o $dest}
 if((Get-FileHash $dest).Hash -ne $expected){throw "MakeHuman checksum changed: $file"}
}
Get-RiderAsset base.obj 3dobjs/base.obj 8E761E6624B8F54536409135D1636DA63B32486A90D4897F84E121D144F6FB4C
Get-RiderAsset default.mhskel rigs/default.mhskel 99F179BCE0AA850B45D4191A1D0D234C5851F881C057439470DED3BDDF729A24
Get-RiderAsset default_weights.mhw rigs/default_weights.mhw 0F3641D651AE3D00AD6B4CCEE43142EDB109D3BD909D27D9E4139EF1BEED8625
Get-RiderAsset caucasian-male-young.target targets/macrodetails/caucasian-male-young.target 70E228BA7164737DAE664454394536FC5935FA48D333C1A97D77E2DC6EACC5F5
Get-RiderAsset athlete.target targets/macrodetails/universal-male-young-maxmuscle-averageweight.target C171FF9CC95E96273BEB3E3B1969A01988C2D4982EBC6FE04BF81CF72EE3B295
