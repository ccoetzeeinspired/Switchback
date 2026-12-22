// Ride-time camera direction affects outgoing view packets only.
;(() => {
 const host=$('atFit') || $('horizon')?.lastElementChild;
 if(!host || !$('pcVideo') || !$('profile') || $('sbDirection'))return;
 host.insertAdjacentHTML('beforebegin',`
  <div id="sbDirection">
   <label>PC camera<select id="sbDirector">
    <option value="manual">Manual</option>
    <option value="broadcast">Broadcast / Race radio</option><option value="sunset">Director / Sunset</option><option value="tour">Director · Scenic</option>
    <option value="race">Director · Race</option>
   </select></label>
   <label>Road ahead<select id="sbTerrain">
    <option value="off">Off</option>
    <option value="on">Grade &amp; climbs</option>
   </select></label>
   <p id="sbDirectionNote"></p>
  </div>`);
 $('profile').insertAdjacentHTML('beforebegin',`
  <div id="sbCues" hidden>
   <button type="button" id="sbShot" hidden></button>
   <span id="sbAhead" hidden><i aria-hidden="true"></i><span></span></span>
  </div>`);
 const mode=$('sbDirector'),terrain=$('sbTerrain'),shot=$('sbShot'),strip=$('sbCues'),ahead=$('sbAhead');
 const scenes={
  sunset:[[11,'chase'],[20,'side'],[29,'lead'],[42,'crane'],[51,'wheel'],[62,'eyes'],[71,'side'],[79,'lead'],[90,'chase']],
  tour:[[18,'chase'],[31,'side'],[49,'orbit'],[67,'high'],[86,'eyes']],
  race:[[15,'chase'],[23,'side'],[32,'eyes'],[47,'chase'],[57,'high']]
 };
 const labels={finish:"Sprint",lead:'Lead',crane:'Crane',wheel:'Wheel',chase:'Chase',side:'Side',high:'High',eyes:'First person',orbit:'Orbit'};
 const describe=()=>{
  $('sbDirectionNote').textContent=mode.value==='manual'
   ? 'Use Camera to switch views. Road ahead previews the next 100 m.'
   : mode.value==='broadcast'?'Follow attacks and the sprint. Tap Camera to take over.': mode.value==='sunset'?'A 90-second sequence with front and low tracking views. Tap Camera to take over.': (mode.value==='tour'?'Long tracking shots with a full orbit. ':'Short cuts with no orbit. ')+
      'Tap Camera to take over or the view badge to resume.';
 };
 for(const field of [mode,terrain]){
  try{
   const saved=localStorage.getItem('summit.'+field.id);
   if([...field.options].some(o=>o.value===saved))field.value=saved;
  }catch{}
  field.addEventListener('change',()=>{
   try{localStorage.setItem('summit.'+field.id,field.value)}catch{}
   describe();
  });
 }
 describe();
 let overridden=false;
 const enabled=()=>inRide&&!view&&!testRoute&&!$('pcVideo').hidden&&mode.value!=='manual';
 window.summitCamera=()=>{
  if(!enabled()||overridden)return config.camera;
  if(mode.value==='broadcast')return window.pulseShot(raceState,dist,elapsed);
  const schedule=scenes[mode.value],t=elapsed%schedule[schedule.length-1][0];
  return schedule.find(([end])=>t<end)?.[1]??config.camera;
 };
 const manualCycle=cycleCamera;
 cycleCamera=function(){
  if(enabled()&&!overridden){
   const scene=window.summitCamera();config.camera=scene.startsWith("follow")||scene==="finish"?"chase":scene;
   overridden=true;
  }
  manualCycle();
  refresh();
 };
 $('camera').addEventListener('change',()=>{if(enabled())overridden=true});
 shot.onclick=()=>{overridden=!overridden;refresh()};
 const metres=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.ceil(d)+' m';
 const grade=g=>(g>=.05?'+':'')+(Math.abs(g)<.05?0:g).toFixed(1)+'%';
 const bars=Array.from({length:10},()=>ahead.firstElementChild.appendChild(document.createElement('em')));
 function refresh(){
  if(!inRide){overridden=false;strip.hidden=true;return}
  shot.hidden=!enabled();
  ahead.hidden=terrain.value!=='on'||!!view||!!testRoute||dist>=route.len;
  strip.hidden=shot.hidden&&ahead.hidden;
  if(!shot.hidden){
   shot.textContent=overridden?'Resume auto':'Auto · '+(labels[window.summitCamera()]||'Rival');
   shot.setAttribute('aria-label',overridden?'Resume camera director':'Use manual camera');
  }
  if(ahead.hidden)return;
  const span=Math.min(100,route.len-dist);
  let sum=0;
  bars.forEach((bar,i)=>{
   const g=Engine.grade(route,dist+(i+.5)*span/bars.length);
   sum+=g;
   bar.style.height=Math.round(4+Math.min(11,Math.abs(g)*1.5))+'px';
   bar.style.backgroundColor=g>=3?'#ff965e':g<=-2?'#66dbc8':'#e0e9d4';
  });
  const next=climbsOf(route).find(c=>c.end>dist);
  const text=next&&dist>=next.start?'Crest in '+metres(next.end-dist):
   next&&next.start-dist<=500?'Climb in '+metres(next.start-dist):
   'Next '+metres(span);
  const slope=grade(sum/bars.length);
  ahead.lastElementChild.textContent=text+' · '+slope;
  ahead.title='Average road gradient over the next '+metres(span);
  ahead.setAttribute('aria-label',text+'. '+ahead.title+' is '+slope);
 }
 setInterval(refresh,350);
})();
