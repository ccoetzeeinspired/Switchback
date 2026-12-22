param([string]$FFmpeg='ffmpeg')
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\..\out\genesis"
foreach($part in 'side','crank','front'){
 for($n=1;$n -le 20;$n++){
  if(!(Test-Path ('{0}_{1:0000}.png' -f $part,$n))){throw "Missing frame $part $n"}
 }
}
Copy-Item "$PSScriptRoot\film.ass" Genesis.ass -Force
& $FFmpeg -loglevel error -framerate 30 -i side_%04d.png -framerate 30 -i crank_%04d.png -framerate 30 -i front_%04d.png -filter_complex '[0:v]loop=loop=5:size=20:start=0,setpts=N/(30*TB)[a];[1:v]loop=loop=5:size=20:start=0,setpts=N/(30*TB)[b];[2:v]loop=loop=5:size=20:start=0,setpts=N/(30*TB)[c];[a][b][c]concat=n=3:v=1:a=0,ass=Genesis.ass,fade=t=in:d=0.35,fade=t=out:st=11.6:d=0.4[out]' -map '[out]' -r 30 -pix_fmt yuv420p -c:v libx264 -crf 16 -preset fast -threads 6 -movflags +faststart -y Genesis.mp4
if($LASTEXITCODE){throw 'Film encoding failed'}
