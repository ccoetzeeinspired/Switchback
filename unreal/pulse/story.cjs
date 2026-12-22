// Race history is a spectator. Keep its samples outside the physics state.
function installStory(){
 const runs=new WeakMap();
 function point(s,d){
  return [Math.round(s.clock*10),Math.round(d),...s.field.map(b=>b.d-d)];
 }
 function capture(s,d){
  if(!s||!Number.isFinite(d)||s.field.length!==8)return;
  let log=runs.get(s);
  if(!log){
   log={stride:1,rows:[Array(10).fill(0)],moves:[],last:0};
   runs.set(s,log);
  }
  // Preserve early attacks even after the radio's rolling window advances.
  const e=s.events?.at(-1);
  if(e&&e.seq>log.last){
   for(const event of s.events){
    if(event.seq<=log.last||event.type!=='attack'||log.moves.length>=10)continue;
    log.moves.push([Math.round(event.time*10),event.id]);
   }
   log.last=e.seq;
  }
  if(s.clock*10+.001<log.rows.at(-1)[0]+log.stride*10)return;
  log.rows.push(point(s,d));
  if(log.rows.length>=96){
   log.rows=log.rows.filter((_,i)=>i%2===0);
   log.stride*=2;
  }
 }
 function saveStory(s,d){
  const log=runs.get(s);
  if(!log||s.clock<.1)return;
  const rows=log.rows.slice(),last=point(s,d);
  if(last[0]===rows.at(-1)[0])rows.pop();
  rows.push(last);
  // 24 bytes per snapshot. Use a shared quantization step so long climbs
  // can exceed 32 km separation while bunch finishes keep sub-metre detail.
  const max=Math.max(...rows.flatMap(r=>r.slice(2).map(Math.abs)));
  const unit=Math.max(1,Math.ceil(max*10/32767));
  const bytes=new Uint8Array(24*rows.length),buf=new DataView(bytes.buffer);
  rows.forEach(([t,m,...delta],i)=>{
   buf.setUint32(i*24,t);buf.setUint32(i*24+4,m);
   delta.forEach((x,k)=>buf.setInt16(i*24+8+k*2,Math.round(x*10/unit)));
  });
  return {unit,names:s.field.map(b=>b.name),moves:log.moves.slice(),data:btoa(String.fromCharCode(...bytes))};
 }
 function unpack(story){
  if(!story||typeof story.data!=='string'||story.data.length>3072||!Number.isInteger(story.unit)||story.unit<1||story.unit>10000||
    !Array.isArray(story.names)||story.names.length!==8||story.names.some(n=>typeof n!=='string'||n.length>32))return;
  let raw;
  try{raw=atob(story.data)}catch{return}
  if(raw.length<48||raw.length%24)return;
  const buf=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer),rows=[];
  for(let i=0;i<raw.length;i+=24){
   const t=buf.getUint32(i)/10;
   if(rows.length?t<=rows.at(-1).t:t!==0)return;
   rows.push({t,d:buf.getUint32(i+4),g:Array.from({length:8},(_,k)=>buf.getInt16(i+8+2*k)*story.unit/10)});
  }
  return rows;
 }
 function mount(card,r){
  const race=r.race,story=race?.story;
  if(!race)return;
  const rows=unpack(story);
  const events={attack:'attacks',chase:'chases',breakaway:'breaks away',sprint:'sprints',caught:'caught',finish:'finishes'};
  function make(tag,parent,text){
   const e=document.createElement(tag);parent.append(e);
   if(text!==undefined)e.textContent=text;
   return e;
  }
  // Old race entries have splits but no historical opponent distances.
  if(!rows){
   if(!race.splits?.length)return;
   const details=make('details',card);details.className='sbStory';
   make('summary',details,'Race checkpoints');
   make('p',details,'Recorded positions only. This race has no gap samples.');
   for(const split of race.splits)make('div',details,fmt(split.time)+' · '+split.m+' m · P'+split.place);
   return;
  }
  const details=make('details',card);details.className='sbStory';
  make('summary',details,'Race replay · '+fmt(rows.at(-1).t));
  let built=false,stop=()=>{};
  details.ontoggle=()=>{
   if(!details.open){stop();return}
   if(built)return;
   built=true;
   const end=rows.at(-1).t;
   const readout=make('div',details);readout.className='sbClock';
   const canvas=make('canvas',details);canvas.width=800;canvas.height=244;
   canvas.setAttribute('aria-label','Rival gaps over time. Above the centre line is ahead of you.');
   const ctx=canvas.getContext('2d');
   const range=make('input',details);range.type='range';range.min=0;range.max=end;range.value=0;range.step='any';
   range.setAttribute('aria-label','Race time in seconds');
   const controls=make('div',details);controls.className='sbStoryControls';
   const play=make('button',controls,'Play'),rate=make('select',controls);
   rate.setAttribute('aria-label','Replay speed');
   play.type='button';
   for(const n of [1,4,16,64,256])rate.add(new Option(n+'×',n));
   rate.value=String([1,4,16,64,256].find(n=>end/n<=65)||256);
   const cast=make('select',controls);cast.setAttribute('aria-label','Highlight rival');
   story.names.forEach((name,i)=>cast.add(new Option(name,i)));
   const cardText=make('p',details);
   const chips=make('div',details);chips.className='sbActionsStory';
   const keyframes=[];
   const note=make('p',details,'Time runs left to right. Gaps above the line are ahead of you. The bright line follows the selected rider. Positions between samples are estimates.');
   const span=Math.max(5,...rows.flatMap(s=>s.g.map(Math.abs)));
   const x=t=>t/end*800,y=g=>122-110*g/span;
   function paint(){
    const t=+range.value,id=+cast.value;
    const index=Math.max(1,rows.findIndex(row=>row.t>=t)),a=rows[index-1],b=rows[index];
    const f=(t-a.t)/(b.t-a.t),lerp=(m,n)=>m+(n-m)*f;
    const gaps=a.g.map((m,i)=>lerp(m,b.g[i]));
    const rank=t>=end?race.place:1+gaps.filter(g=>g>0).length;
    readout.textContent=fmt(Math.floor(t))+' · '+(lerp(a.d,b.d)/1000).toFixed(2)+' km · P'+rank+' / 9';
    const gap=gaps[id],amt=Math.abs(gap);
    cardText.textContent=story.names[id]+' · '+(amt<.5?'Level with you':(amt>=1000?(amt/1000).toFixed(2)+' km':Math.round(amt)+' m')+(gap>0?' ahead':' behind'));
    ctx.fillStyle='#103b35';ctx.fillRect(0,0,800,244);
    ctx.fillStyle='#71958b';ctx.fillRect(0,121,800,2);
    for(const k of [...gaps.keys()].filter(k=>k!==id).concat(id)){
     ctx.strokeStyle=k===id?'#ff965e':'#a4cdc06b';ctx.lineWidth=k===id?5:2;ctx.beginPath();
     rows.forEach((s,i)=>ctx[i?'lineTo':'moveTo'](x(s.t),y(s.g[k])));
     ctx.stroke();
    }
    ctx.fillStyle='#fff';ctx.fillRect(Math.min(797,x(t)),0,3,244);
    ctx.beginPath();ctx.arc(x(t),y(gap),9,0,2*Math.PI);ctx.fill();
   }
   let handle=0,last=0;
   stop=()=>{cancelAnimationFrame(handle);handle=0;play.textContent='Play'};
   function step(now){
    if(!details.open||!details.isConnected||document.hidden||inRide){stop();return}
    range.value=Math.min(end,+range.value+(now-last)*.001*Number(rate.value));
    last=now;paint();
    if(+range.value>=end)stop();else handle=requestAnimationFrame(step);
   }
   play.onclick=()=>{
    if(handle){stop();return}
    if(+range.value>=end)range.value=0;
    last=performance.now();play.textContent='Pause';handle=requestAnimationFrame(step);
   };
   range.oninput=()=>{stop();paint()};cast.onchange=paint;
   canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();range.value=(e.clientX-rect.left)/rect.width*end;range.oninput();
   };
   if(Array.isArray(story.moves))for(const m of story.moves.slice(0,10)){
    if(Array.isArray(m))keyframes.push({time:m[0]/10,id:m[1],type:'attack'});
   }
   if(Array.isArray(race.radio))keyframes.push(...race.radio.slice(-24));
   const seen=new Set();
   for(const e of keyframes.filter(Boolean).sort((a,b)=>a.time-b.time)){
    if(!Object.hasOwn(events,e.type)||!Number.isInteger(e.id)||e.id<0||e.id>7||!Number.isFinite(e.time)||e.time<0||e.time>end+.1)continue;
    const key=e.type+'-'+e.id+'-'+Math.round(e.time*10);
    if(seen.has(key)||seen.size>=14)continue;
    seen.add(key);
    const button=make('button',chips,fmt(Math.floor(e.time))+' · '+story.names[e.id]+' '+events[e.type]);
    button.type='button';button.onclick=()=>{range.value=e.time;cast.value=e.id;range.oninput()};
   }
   paint();
  };
 }
 window.pulseStory={capture,saveStory,mount};
}
module.exports=({dir,read,save})=>{
 const app=dir+'app.js',file=dir+'release.js',client=dir+'link.js',css=dir+'link.css';
 const render=read(app),ui=read(file);
 if(!render.includes('guideStep(before, dt);')||!ui.includes('...Race.results(raceState, dist),')||!ui.includes('function statsHistory(el, card, r) {'))throw Error('Missing race replay hook');
 save(app,render.replace('guideStep(before, dt);','if (raceState) window.pulseStory?.capture(raceState,dist);\n    guideStep(before, dt);'));
 save(file,ui.replace('...Race.results(raceState, dist),','...Race.results(raceState, dist),story:window.pulseStory?.saveStory(raceState,dist),')
  .replace('function statsHistory(el, card, r) {','function statsHistory(el, card, r) {\n  window.pulseStory?.mount(card,r);'));
 save(client,read(client)+'\n;('+installStory.toString()+')();\n');
 save(css,read(css)+`
.sbStory{min-width:0;max-width:100%;margin:10px 0}
.sbStory summary{cursor:pointer;font-weight:700}
.sbStory .sbClock{margin:12px 0 6px;font-weight:700;font-variant-numeric:tabular-nums}
.sbStory canvas{display:block;width:100%;border-radius:12px;cursor:crosshair}
.sbStory input[type=range]{width:100%;margin:0;min-height:36px;accent-color:#f87939}
.sbStory .sbStoryControls{display:grid;grid-template-columns:70px 74px minmax(0,1fr);gap:5px}
.sbStory button,.sbStory select{font-size:14px;min-height:42px;min-width:0;max-width:100%;padding:7px;margin:0}
.sbStory .sbActionsStory{display:flex;gap:6px;flex-wrap:wrap;max-height:145px;overflow:auto}
.sbStory .sbActionsStory button{background:#fae5cc;color:#663b19;overflow-wrap:anywhere}
.sbStory p{font-size:14px;line-height:1.4}
`);
};
