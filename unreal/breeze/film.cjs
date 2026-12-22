const fs=require('node:fs');
const base='out/breeze-review/after/circuit';
const {samples}=JSON.parse(fs.readFileSync(base+'.json'));
let script='[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n'+
'[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+
'Style: Info,Segoe UI,38,&H00FFFFFF,&H00FFFFFF,&H001C3420,&H001C3420,-1,0,0,0,100,100,0,0,3,12,0,1,64,64,60,1\n'+
'[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
for(const [i,row] of samples.entries()){
 const sec=n=>'0:00:'+String(n).padStart(2,'0')+'.00';
 script+='Dialogue: 0,'+sec(i)+','+sec(i+1)+',Info,,0,0,0,,{\\c&H64AAFF&}BREEZE  /  6.6     {\\c&HFFFFFF&}Compass Circuit     |     '+row.wind.replaceAll('   /   ','     |     ')+'\n';
}
fs.writeFileSync(base+'.ass',script);
