$ErrorActionPreference='Stop'
$target="$PSScriptRoot\..\out\PassAtlas"
New-Item -ItemType Directory -Force "$target\Saved" | Out-Null
foreach($part in 'Source','Config','Pass.uproject','build.ps1'){
 Copy-Item "$PSScriptRoot\$part" -Destination $target -Recurse -Force
}
& "$target\build.ps1"
exit $LASTEXITCODE
