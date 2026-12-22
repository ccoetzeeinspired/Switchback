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
  <input type="range" min="0" max="10000" value="0" step="1" aria-label="Inspect wind along the route">
  <div class="wpNow"></div>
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
   get('Cursor').setAttribute('transform','translate('+number(330*fraction)+' 0)');
   get('Distance').textContent=km(d)+' / '+km(course.len);
   get('Heading').textContent='Riding '+direction(angle)+' '+angle+'°';
   const h=current.head,c=current.cross;
   const inline=Math.abs(h)<.05?'Along road':h>0?'Headwind':'Tailwind';
   const side=Math.abs(c)<.05?'Crosswind':c>0?'From right':'From left';
   const display=v=>Math.abs(v).toFixed(1);
   get('Now').innerHTML=`<div><span>${inline}</span><b style="color:${colors[h>=0?0:1]}">${display(h)} km/h</b></div>
    <div><span>${side}</span><b style="color:${colors[2]}">${display(c)} km/h</b></div>`;
   slider.setAttribute('aria-valuetext',km(d)+', '+inline+' '+display(h)+', '+side+' '+display(c)+' km/h');
  }
  slider.oninput=inspect;
  return (track,config)=>{
   const key=[track.len,config.speed,config.from].join('/');
   if(course===track&&lastKey===key)return;
   if(course!==track)slider.value='0';
   course=track;settings={...config};lastKey=key;
   const {coords,heights,len}=course;
   const mapped=coords?.length>=2;
   size=Math.max(128,Math.min(1400,Math.ceil(len/25)));
   const count=[0,0,0,0],segments=[],elev=[];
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
   const calm=count[3]===size,rotation=(Number(settings.from)+180)%360;
   let field='';
   for(let y=14;y<186;y+=31)for(let x=14;x<340;x+=35){
    field+='<path transform="translate('+x+' '+y+') rotate('+rotation+')" d="M0 8V-7M-3 -4L0 -7L3 -4"/>';
   }
   get('Field').innerHTML=calm?'':'<g fill="none" stroke="#9fd7c531" stroke-width="1.2">'+field+'</g>';
   get('Arrow').setAttribute('opacity',calm?0:1);
   get('Arrow').setAttribute('transform','rotate('+rotation+')');
   get('Wind').textContent=calm?'Calm':settings.speed+' km/h from '+direction(settings.from);
   const shares=count.map(n=>100*n/size),pct=shares.map(Math.floor);
   const order=[0,1,2,3].sort((a,b)=>(shares[b]-pct[b])-(shares[a]-pct[a]));
   for(let i=0,left=100-pct.reduce((a,b)=>a+b);i<left;i++)pct[order[i]]++;
   get('Shares').innerHTML=(calm?[3]:[0,1,2]).map(k=>`<div style="color:${colors[k]}"><b>${pct[k]}%</b><span>${labels[k]}</span></div>`).join('');
   get('Caption').textContent=(mapped?'':'No GPS track. Heading assumed north. ')+(calm?'No wind on this course.':'Share of distance by strongest wind component. Arrows show airflow.');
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
