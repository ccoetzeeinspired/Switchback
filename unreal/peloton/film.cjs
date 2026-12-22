const fs=require('node:fs');
const folder='out/peloton-review/';
const replay=JSON.parse(fs.readFileSync(folder+'race-data.js','utf8').split('const replay=')[1]);
let script='[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n'+
'[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'+
'Style: Info,Segoe UI,38,&H00FFFFFF,&H00FFFFFF,&H0033350B,&H0033350B,-1,0,0,0,100,100,0,0,3,12,0,1,64,64,60,1\n'+
'[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
const sec=t=>'0:'+String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');
const calls={attack:'attacks',chase:'chases',leadout:'launches the sprint',pursuit:'leads the pursuit',relay:'takes a turn',train:'sets up the train',caught:'is caught',breakaway:'breaks away',finish:'finishes',sprint:'starts sprinting'};
for(let i=0;i<replay.samples.length;i+=2){
 const row=replay.samples[i],event=replay.events.filter(e=>e.time<=row.t&&row.t-e.time<5).at(-1);
 const active=row.field.find(b=>['Leadout','Train','Pursuit','Pull'].includes(b.action));
 const radio=event?event.name+' '+(calls[event.type]||event.type):active?active.name+'  /  '+active.team+'  /  '+active.action:'Cape Town   /   600 m sprint';
 const text='{\\c&H64AAFF&}PELOTON    6.8     {\\c&HFFFFFF&}P'+row.rank+'    |    '+Math.round(replay.length-row.d)+' m left    |    '+Math.round(row.kph)+' km/h    |    '+Math.round(row.w)+' W     {\\c&H8EEBBD&}'+radio;
 script+='Dialogue: 0,'+sec(row.t)+','+sec(replay.samples[i+2]?.t??row.t+.4)+',Info,,0,0,0,,'+text+'\n';
}
fs.writeFileSync(folder+'after/final.ass',script);
