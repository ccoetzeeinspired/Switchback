// Render a shareable score graphic for the isolated Sea Point demo only.
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'../../out/pulse-review');
const data=JSON.parse(fs.readFileSync(path.join(dir,'race-data.js'),'utf8').split('const replay=')[1]);
const {samples,events,length}=data;
if(!samples.length||Math.abs(length-600)>1)throw Error('Expected 600 m demo');
const lines=["[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nScaledBorderAndShadow: yes\nWrapStyle: 2\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Score,Segoe UI,34,&H00FFFFFF,&H00FFFFFF,&H0,&H0,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text"].filter(Boolean);
function stamp(t){
 let n=Math.round(Math.max(0,t)*100);
 return Math.floor(n/360000)+':'+String(Math.floor(n/6000)%60).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
function draw(layer,start,end,body){
 if(end>start)lines.push('Dialogue: '+layer+','+stamp(start)+','+stamp(end)+',Score,,0,0,0,,'+body);
}
function color(hex){return '&H'+hex.match(/../g).reverse().join('')+'&'}
const ink='062E2F',warm='FF8449',ivory='FFFAED',muted='C2DDD5';
function box(a,b,x,y,w,h,hex,alpha='08',layer=0){
 draw(layer,a,b,'{\\pos('+x+','+y+')\\an7\\1c'+color(hex)+'\\1a&H'+alpha+'&\\p1}m 0 0 l '+w+' 0 '+w+' '+h+' 0 '+h);
}
function label(a,b,x,y,value,size,hex=ivory,align=7){
 draw(3,a,b,'{\\pos('+x+','+y+')\\an'+align+'\\fs'+size+'\\1c'+color(hex)+'}'+String(value).replace(/[{}\\\r\n]/g,''));
}
const end=samples.at(-1).t;
box(0,end,54,46,339,64,ink);
box(0,end,54,46,9,64,warm,'00',1);
label(0,end,80,57,'SWITCHBACK',38);
label(0,end,370,63,'6.2',29,warm,9);
box(0,end,54,110,339,49,'104645');
label(0,end,77,119,'SEA POINT   /   600 M',27);
box(0,end,1516,46,350,64,ink);
box(0,end,1516,46,111,64,warm,'00',1);
box(0,end,1516,110,350,7,'437070');
box(0,end,54,935,455,94,ink);
label(0,end,77,946,'SPEED',22,muted);
label(0,end,242,946,'POWER',22,muted);
label(0,end,379,946,'CADENCE',22,muted);
box(0,end,1648,983,218,46,ink);
label(0,end,1757,990,'VIRTUAL RACE',25,ivory,8);
const calls={attack:'attacks',chase:'leads the chase',caught:'is caught',breakaway:'goes clear',sprint:'opens the sprint',finish:'finishes'};
for(let i=0;i<samples.length-1;i++){
 const r=samples[i],a=r.t,b=samples[i+1].t;
 label(a,b,1571,56,'P'+r.rank,40,ink,8);
 label(a,b,1844,59,Math.ceil(Math.max(0,length-r.d))+' m left',34,ivory,9);
 box(a,b,1516,110,Math.max(1,Math.round(350*r.d/length)),7,warm,'00',1);
 label(a,b,77,971,r.kph.toFixed(1),41);
 label(a,b,242,971,Math.round(r.w)+' W',41);
 label(a,b,379,971,Math.round(r.rpm),41);
 const focus=r.cam.startsWith('follow')&&r.field[+r.cam.slice(6)];
 const e=events.filter(x=>x.time<=a&&a-x.time<4.2&&calls[x.type]).at(-1);
 const copy=focus?focus.name+'   /   '+focus.role:e?e.name+' '+calls[e.type]:a<5?'Promenade sprint':length-r.d<105?'Sprint to the line':'';
 if(copy){
  box(a,b,54,179,388,55,ink,'19');box(a,b,54,179,7,55,warm,'00',1);
  label(a,b,76,189,copy,29);
 }
}
fs.writeFileSync(path.join(dir,'race.ass'),lines.join('\n')+'\n');
