;(()=>{
 const colors=['#ff9065','#46e8c1','#a9b6ff','#a4bcb6'];
 const labels=['Headwind','Tailwind','Crosswind','Calm'];
 const direction=deg=>['N','NE','E','SE','S','SW','W','NW'][Math.round((deg%360+360)/45)%8];
 const kind=({head,cross})=>Math.hypot(head,cross)<1e-6?3:Math.abs(cross)>Math.abs(head)?2:head>0?0:1;
 const number=n=>Number(n.toFixed(2));
 const coord=(a,b)=>number(a)+' '+number(b);
 const km=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(2)+' km';
 const chart=`
 <style>
 #windPlot .wpWrap{color:#fff9ed;background:#0c302e;border-radius:16px;overflow:hidden;font:14px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:0;text-align:left;margin:12px 0}
 #windPlot .wpTop,#windPlot .wpTitle{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:12px 14px 0}
 #windPlot .wpWrap small{font:700 10px/1.4 system-ui,sans-serif;color:#bcd5cd;letter-spacing:1.2px;text-transform:uppercase}
 #windPlot .wpWrap strong{font-size:14px;color:#fff9ed;letter-spacing:0}
 #windPlot .wpWrap svg{width:100%;height:auto;max-height:none;display:block;overflow:visible}
 #windPlot .wpMap{background:radial-gradient(ellipse at center,#164b45,transparent 72%);margin:8px 0}
 #windPlot .wpShares,#windPlot .wpNow{display:flex;align-items:stretch;gap:3px;margin:0 12px}
 #windPlot .wpShares div,#windPlot .wpNow div{padding:7px 2px;text-align:center;flex:1;min-width:0;background:#163f3a;border-radius:7px}
 #windPlot .wpShares div{border-top:3px solid currentColor;border-radius:2px 2px 7px 7px}
 #windPlot .wpWrap span{display:block;color:#d6e8e2;font:500 11px/1.5 system-ui,sans-serif;letter-spacing:0;text-transform:none}
 #windPlot .wpShares b,#windPlot .wpNow b{font-size:clamp(14px,3.4vw,18px);font-weight:750;color:inherit}
 #windPlot .wpWrap .wpCaption{color:#c4ddd4;font-size:11px;margin:9px 13px 0}
 #windPlot .wpTrack{margin:8px 18px 0}
 #windPlot .wpWrap input[type=range]{display:block;width:100%;min-width:0;height:34px;min-height:0;accent-color:#ffa679;padding:0;margin:0;background:none;cursor:ew-resize}
 #windPlot .wpNow{margin-bottom:12px}
 #windPlot .wpStorm[hidden]{display:none!important}
 #windPlot .wpStorm{margin:8px 18px 0}
 #windPlot .wpLegend{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:2px 6px;margin:10px 0 4px}
 #windPlot .wpLegend b{font-size:12px;color:#8de0ff}
 #windPlot .wpLegend b+b{color:#ffcd86}
 #windPlot .wpLegend:first-child b{color:#b5d5c9}
 #windPlot .wpLegend:first-child b+b{color:#ffbea1}
 #windPlot .wpStorm svg{background:#062927;border-radius:4px}
 #windPlot .wpWrap .wpEffects{font-size:11px;margin:0 14px 12px;color:#c7e9e1}
 #windPlot .wpEffects:empty{display:none}
 </style>
 <div class="wpWrap">
  <div class="wpTop"><small>Wind exposure</small><strong class="wpWind"></strong></div>
  <svg class="wpMap" viewBox="0 0 340 186" role="img" aria-label="Wind exposure along the route, north up">
   <g class="wpField"></g><g class="wpRoad"></g>
   <g transform="translate(24 24)" fill="#d4eee6"><text x="0" y="-7" text-anchor="middle" font-size="12" font-weight="700">N</text><path d="M0 0L-6 18L0 14L6 18Z"/></g>
   <g transform="translate(313 26)"><circle r="18" fill="#143f3d" stroke="#437872"/><path class="wpArrow" d="M0 11V-11M-5 -5L0 -11L5 -5" stroke="#ffdeb1" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
   <g class="wpHere"><circle r="13" fill="#ffffff38"/><circle r="7" fill="#0c302e" stroke="#fff" stroke-width="2"/><path d="M0 -4.7L-3.8 3.7L0 2.1L3.8 3.7Z" fill="white"/></g>
  </svg>
  <div class="wpShares"></div>
  <p class="wpCaption"></p>
  <div class="wpTitle"><strong class="wpDistance"></strong><small class="wpHeading"></small></div>
  <div class="wpTrack"><svg viewBox="0 0 330 44" aria-hidden="true" preserveAspectRatio="none"><g class="wpElev"></g><path class="wpCursor" d="M0 0V44" stroke="white" stroke-width="2.2"/></svg></div>
  <div class="wpStorm" hidden>
   <div class="wpLegend"><b class="wpPeak"></b><b class="wpGust"></b></div>
   <svg viewBox="0 0 330 52" aria-hidden="true">
    <path stroke="#416060" stroke-dasharray="2 5" d="M0 32H330"/>
    <path class="wpBreeze" fill="#ff99572f" stroke="#ff946c" stroke-width="1.7"/>
    <g class="wpVectors"></g>
    <path class="wpSpeedCursor" stroke="white" stroke-width="2" d="M0 0V52"/>
   </svg>
   <div class="wpLegend"><b class="wpRain"></b><b class="wpWet"></b></div>
   <svg viewBox="0 0 330 46" aria-hidden="true">
    <path stroke="#416060" stroke-dasharray="2 5" d="M0 23H330"/>
    <path class="wpRainFill" fill="#4ea6db90" stroke="#8de0ff" stroke-width="1.7"/>
    <path class="wpWetLine" fill="none" stroke="#ffcd86" stroke-width="2"/>
    <path class="wpRainCursor" stroke="white" stroke-width="2" d="M0 0V46"/>
   </svg>
  </div>
  <input type="range" min="0" max="10000" value="0" step="1" aria-label="Inspect weather along the route">
  <div class="wpNow"></div>
  <p class="wpEffects"></p>
 </div>`;

 function init(root){
  root.innerHTML=chart;
  const get=s=>root.querySelector('.wp'+s),slider=root.querySelector('.wpWrap input');
  let course=null,settings=null,points=[],size=0,lastKey='';
  function inspect(){
   const fraction=Number(slider.value)/10000,d=fraction*course.len;
   const current=window.Breeze.sample(course,d,settings);
   const i=Math.min(size-1,Math.floor(fraction*size)),t=fraction*size-i;
   const [x,y]=points[i].map((v,j)=>v+(points[i+1][j]-v)*t);
   const angle=Math.round(current.bearing+360)%360;
   get('Here').setAttribute('transform','translate('+coord(x,y)+') rotate('+angle+')');
   const cursor='translate('+number(330*fraction)+' 0)';
   get('Cursor').setAttribute('transform',cursor);
   const speed=current.speed??settings.speed,from=current.from??settings.from;
   get('Arrow').setAttribute('opacity',speed<.05?0:1);
   get('Arrow').setAttribute('transform','rotate('+number((from+180)%360)+')');
   get('Wind').textContent=speed<.05?'Calm':number(Math.round(speed*10)/10)+' km/h from '+direction(from);
   get('Distance').textContent=km(d)+' / '+km(course.len);
   get('Heading').textContent='Riding '+direction(angle)+' '+angle+'°';
   const h=current.head,c=current.cross;
   const inline=Math.abs(h)<.05?'Along road':h>0?'Headwind':'Tailwind';
   const side=Math.abs(c)<.05?'Crosswind':c>0?'From right':'From left';
   const display=v=>Math.abs(v).toFixed(1);
   get('Now').innerHTML=`<div><span>${inline}</span><b style="color:${colors[h>=0?0:1]}">${display(h)} km/h</b></div>
    <div><span>${side}</span><b style="color:${colors[2]}">${display(c)} km/h</b></div>`;
   let spoken=km(d)+', '+inline+' '+display(h)+', '+side+' '+display(c)+' km/h';
   if(settings.storm){
    get('SpeedCursor').setAttribute('transform',cursor);
    get('RainCursor').setAttribute('transform',cursor);
    const rain=Math.round(100*current.rain)+'%',wet=Math.round(100*current.wet)+'%';
    get('Rain').textContent='Rain intensity '+rain;
    get('Wet').textContent='Road wetness '+wet;
    get('Gust').textContent='Gust '+number(current.gust)+' km/h';
    get('Effects').textContent='Wet road rolling resistance · Crr +'+current.crr.toFixed(5);
    spoken+=', rain intensity '+rain+', road wetness '+wet;
   }
   slider.setAttribute('aria-valuetext',spoken);
  }
  slider.oninput=inspect;
  return (track,config)=>{
   const key=[track.len,config.speed,config.from,config.storm,config.strength,config.seed].join('/');
   if(course===track&&lastKey===key)return;
   if(course!==track)slider.value='0';
   course=track;settings={...config};lastKey=key;
   const {coords,heights,len}=course;
   const mapped=coords?.length>=2;
   size=Math.max(128,Math.min(1400,Math.ceil(len/25)));
   const count=[0,0,0,0],segments=[],elev=[],weather=[];
   const sample=(data,i)=>{
    const at=i/size*(data.length-1),j=Math.floor(at);
    return data[j]+((data[j+1]??data[j])-data[j])*(at-j);
   };
   let xs=[0],ys=[0];
   if(mapped){
    const scale=Math.cos(coords[0][0]*Math.PI/180);
    for(let i=1;i<coords.length;i++){
     const [lat,lon]=coords[i];
     xs.push(xs.at(-1)+((lon-coords[i-1][1]+540)%360-180)*scale);
     ys.push(coords[0][0]-lat);
    }
   }else ys=[0,-1];
   const raw=[];
   for(let i=0;i<=size;i++){
    raw.push([sample(xs,i),sample(ys,i)]);
    elev.push(heights?.length?sample(heights,i):0);
    if(settings.storm)weather.push(window.Breeze.sample(track,i*len/size,settings));
    if(i<size){
     const k=kind(window.Breeze.sample(track,(i+.5)*len/size,settings));
     count[k]++;segments.push(k);
    }
   }
   const xx=raw.map(p=>p[0]),yy=raw.map(p=>p[1]);
   const x0=Math.min(...xx),y0=Math.min(...yy),dx=Math.max(...xx)-x0,dy=Math.max(...yy)-y0;
   const scale=Math.min(246/Math.max(dx,1e-10),154/Math.max(dy,1e-10));
   points=raw.map(([x,y])=>[170+(x-x0-dx/2)*scale,93+(y-y0-dy/2)*scale]);
   const low=Math.min(...elev),range=Math.max(1,Math.max(...elev)-low);
   const road=points.map(p=>coord(...p));
   const profile=elev.map((v,i)=>coord(i*330/size,35-30*(v-low)/range));
   let map='',ribbon='';
   for(let i=0;i<size;){
    let end=i+1;
    while(end<size&&segments[end]===segments[i])end++;
    const ink=colors[segments[i]];
    map+='<path d="M'+road.slice(i,end+1).join('L')+'" stroke="'+ink+'"/>';
    ribbon+='<path fill="'+ink+'" d="M'+coord(330*i/size,44)+'L'+profile.slice(i,end+1).join('L')+'L'+coord(330*end/size,44)+'Z"/>';
    i=end;
   }
   get('Road').innerHTML='<g fill="none" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"><path d="M'+road.join('L')+'" stroke="#062b28" stroke-width="9"/>'+map+'</g>';
   get('Elev').innerHTML=ribbon;
   get('Storm').hidden=!settings.storm;
   get('Effects').textContent='';
   const calm=count[3]===size;
   const arrow=(x,y,from,length)=>'<path transform="translate('+coord(x,y)+') rotate('+number((from+180)%360)+') scale('+number(length)+')" d="M0 8V-7M-3 -4L0 -7L3 -4"/>';
   const peak=settings.storm?Math.max(...weather.map(s=>s.speed)):settings.speed;
   if(settings.storm){
    const curve=(k,base,height)=>'M'+weather.map((s,i)=>coord(i*330/size,base-height*s[k])).join('L');
    get('Breeze').setAttribute('d','M0 52L'+curve('speed',49,29/Math.max(peak,1)).slice(1)+'L330 52');
    get('RainFill').setAttribute('d','M0 46L'+curve('rain',44,42).slice(1)+'L330 46');
    get('WetLine').setAttribute('d',curve('wet',44,42));
    get('Peak').textContent='Peak wind '+peak.toFixed(1)+' km/h';
    let arrows='';
    for(let j=0;j<14;j++){
     const f=(j+.5)/14,s=weather[Math.round(f*size)];
     if(s.speed>.05)arrows+=arrow(330*f,10,s.from,.9);
    }
    get('Vectors').innerHTML='<g fill="none" stroke="#abdbcf" stroke-width="1.5">'+arrows+'</g>';
   }
   let field='';
   for(let y=14;y<186;y+=31)for(let x=14;x<340;x+=35){
    // Nearby arrows represent the closest sampled stretch, never a live weather feed.
    let nearest=0,distance=Infinity;
    if(settings.storm)for(let j=0;j<=size;j+=Math.max(1,Math.floor(size/180))){
     const delta=(points[j][0]-x)**2+(points[j][1]-y)**2;
     if(delta<distance){distance=delta;nearest=j}
    }
    const local=weather[nearest]||settings;
    if(local.speed>.05)field+=arrow(x,y,local.from,.5+.55*local.speed/Math.max(1,peak));
   }
   get('Field').innerHTML=calm?'':'<g fill="none" stroke="#9fd7c531" stroke-width="1.2">'+field+'</g>';
   const shares=count.map(n=>100*n/size),pct=shares.map(Math.floor);
   const order=[0,1,2,3].sort((a,b)=>(shares[b]-pct[b])-(shares[a]-pct[a]));
   for(let i=0,left=100-pct.reduce((a,b)=>a+b);i<left;i++)pct[order[i]]++;
   get('Shares').innerHTML=(calm?[3]:pct[3]?[0,1,2,3]:[0,1,2]).map(k=>`<div style="color:${colors[k]}"><b>${pct[k]}%</b><span>${labels[k]}</span></div>`).join('');
   get('Caption').textContent=(mapped?'':'No GPS track. Heading assumed north. ')+(calm?'No wind on this course.':'Share of distance by strongest wind component. Arrows show airflow.')+(settings.storm?' Scrub to inspect simulated conditions.':'');
   inspect();
  };
 }
 let element,render;
 window.renderWindPlot=(track,config)=>{
  const root=document.getElementById('windPlot');
  if(!root)return;
  root.hidden=!(track?.len>0&&config);
  if(root.hidden)return;
  if(root!==element||!root.querySelector('.wpWrap')){element=root;render=init(root)}
  render(track,config);
 };
})();
