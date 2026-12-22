// Fictional GPX fixtures. The coordinates provide a local metric frame, not real roads.
function courses(){
 const {sin,cos,PI}=Math;
 function make(id,name,kind,lat,lon,len,heading,height){
  const samples=[],points=[];
  let x=0,y=0,up=0,down=0;
  for(let d=0;d<=len;d+=5){
   if(d){
    const a=heading(d-2.5);
    x+=5*cos(a);y+=5*sin(a);
   }
   const h=height(d);
   if(d){
    const diff=h-samples.at(-1)[2];
    up+=Math.max(0,diff);down+=Math.max(0,-diff);
   }
   samples.push([x,y,h]);
   const a=lat+y/111195,b=lon+x/(111195*cos(lat*PI/180));
   points.push('<trkpt lat="'+a.toFixed(7)+'" lon="'+b.toFixed(7)+'"><ele>'+h.toFixed(2)+'</ele></trkpt>');
  }
  const xml='<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Switchback" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+name+'</name><trkseg>'+points.join('')+'</trkseg></trk></gpx>';
  return {id,name,kind,len,up:Math.round(up),down:Math.round(down),samples,xml};
 }
 // Alternate five broad, tangent hairpins. The shorter entry puts a bend in the first minute.
 const hairpins=d=>{
  let angle=0;
  for(const [i,start] of [95,630,1190,1750,2310].entries()){
   angle+=(i%2?-1:1)*PI*Math.min(1,Math.max(0,(d-start)/175));
  }
  return angle;
 };
 return [
  make('summit','Skylark Pass','Mountains',46.56,10.37,2800,hairpins,
   d=>1850+.066*d-1.4*sin(d/64)+2*sin(d/155)),
  make('valley','Amber Valley','Mountains',47.63,1.7,4100,
   d=>.55*sin(d/138)+.23*cos(d/61),d=>230+4*sin(d/185)+1.8*sin(d/91)),
  make('forest','Fernwood Descent','Forest',48.47,8.22,3250,
   d=>.9*sin(d/92)-.39*cos(d/54),d=>870-.033*d+2*sin(d/98)-1.1*sin(d/53))
 ];
}

function installRoutes(tracks){
 const library=$('library');
 if(!library||$('odRoute'))return;
 library.insertAdjacentHTML('beforeend',`
  <div id="odLibrary">
   <label for="odRoute">Explore · Fictional GPX</label>
   <div class="row">
    <select id="odRoute"></select>
    <button type="button" id="odLoad">Load ride</button>
   </div>
   <div id="odSummary">
    <svg viewBox="0 0 90 52" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle r="3.5" fill="#ee6528"/></svg>
    <div aria-live="polite"><strong id="odStats"></strong><div id="odElev"></div></div>
   </div>
  </div>`);
 const menu=$('odRoute');
 for(const track of tracks)menu.add(new Option(track.name,track.id));
 const selected=()=>tracks[menu.selectedIndex]||tracks[0];
 menu.onchange=()=>{
  const {samples,len,up,down}=selected();
  const xs=samples.map(p=>p[0]),ys=samples.map(p=>p[1]);
  const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
  const scale=Math.min(39/(Math.max(...xs)-x),20/(Math.max(...ys)-y));
  const path=samples.map(([a,b])=>[(45+(a-x)*scale).toFixed(1),(26-(b-y)*scale).toFixed(1)]);
  const [line,marker]=$('odSummary').querySelector('svg').children;
  line.setAttribute('d','M'+path.join('L'));
  marker.setAttribute('cx',path[0][0]);marker.setAttribute('cy',path[0][1]);
  $('odStats').textContent=(len/1000)+' km · '+up+' m up · '+down+' m down';
  $('odElev').textContent=Math.round(samples[0][2])+' → '+Math.round(samples.at(-1)[2])+' m · Club race';
 };
 menu.onchange();
 $('odLoad').onclick=()=>{
  if(inRide)return;
  const before=route,track=selected();
  importGPX(track.xml);
  if(before===route)return;
  route.origin='Fictional GPX · Generated landscape';
  route.type=track.kind;
  config.opposition=$('opposition').value='club';
  config.camera=$('camera').value='chase';
  $('raceHint').hidden=false;
  $('pcSun').value='1';$('pcWeather').value='0';
  $('prompt').hidden=true;
  preview();
  $('launch').scrollIntoView({behavior:'smooth',block:'center'});
 };
}
module.exports=({read,save,dir})=>{
 const js=dir+'link.js',css=dir+'link.css';
 save(js,read(js)+'\n;('+installRoutes.toString()+')(('+courses.toString()+')());\n');
 save(css,read(css)+`
#odLibrary{margin-top:14px;background:#e3eadf;border-radius:18px;padding:14px;color:#103b35}
#odLibrary label{font-size:12px;font-weight:750;letter-spacing:1px;text-transform:uppercase}
#odLibrary #odRoute{min-width:0;font-size:15px;width:0}
#odLibrary #odLoad{background:#ff8244;color:#103b35;font-weight:750;min-height:44px}
#odSummary{display:flex;gap:10px;align-items:center;font-size:14px;line-height:1.45}
#odSummary svg{width:24%;max-width:90px;background:#fbfaf2;border-radius:10px}
`);
};
module.exports.courses=courses;
