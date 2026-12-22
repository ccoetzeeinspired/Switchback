(()=>{
 const box=document.createElement('details');
 box.id='forgeMap';
 box.innerHTML='<summary>Build terrain from this route</summary><p>Pair the PC, then build the surrounding hills and land cover for a GPX. The PC requests public map tiles using regional bounds. Downloads can be hundreds of MB. A new grid replaces your previous custom region.</p><button type="button" id="buildArea">Build on PC</button><p role="status" id="areaState"></p>';
 $('maps').before(box);
 const state=$('areaState'),button=$('buildArea');
 let pending=null,timer;
 const end=message=>{clearInterval(timer);pending=null;button.disabled=false;state.textContent=message};
 button.onclick=()=>{
  if(inRide||pending)return;
  const pts=route?.coords;
  if(!pts?.length)return end('Load a GPX with coordinates first.');
  let w=180,s=90,e=-180,n=-90;
  for(const [lat,lon] of pts){w=Math.min(w,lon);s=Math.min(s,lat);e=Math.max(e,lon);n=Math.max(n,lat)}
  const bounds=[Math.max(-180,w-.045),Math.max(-80,s-.04),Math.min(180,e+.045),Math.min(80,n+.04)];
  if(s< -80||n>80||bounds[2]-bounds[0]>1.99||bounds[3]-bounds[1]>1.99)return end('Choose a shorter section within 80° latitude and under two degrees across.');
  if(!window.forgeSend({type:'buildRegion',bounds}))return end('Connect to the PC first.');
  pending=route;button.disabled=true;state.textContent='Checking the PC tile cache…';
  timer=setInterval(()=>{if(!passReady()||inRide||route!==pending)end('Route or connection changed. Retry before riding.')},1000);
 };
 window.forgeResult=async m=>{
  if(!pending)return;
  if(pending!==route||inRide)return end('Choose Build on PC again for the current route.');
  if(m.progress){state.textContent=m.progress;return}
  if(m.error)return end(m.error);
  try{
   const pack=m.pack;
   const test=new Atlas.Region(pack);
   if(!route.coords.every(p=>test.contains(p)))return end('The downloaded region does not cover this route.');
   Atlas.install(pack);changedPack=true;packNames();preview();
   end('Terrain ready · '+pack.cols+' × '+pack.rows+' grid. The road still follows the GPX profile.');
   try{await samples('put','terrain',pack)}catch{state.textContent+=' Available for this session only.'}
  }catch{end('Could not install this terrain pack.')}
 };
})();
