;(()=>{
 const el=id=>document.getElementById(id),lab=!!el('windStudio');
 const target=lab?el('windStudio'):el('forgeGarage');
 const box=document.createElement('div');
 box.id='breezePanel';
 box.innerHTML=`<style>
 #breezePanel{border-radius:16px;background:#e9f2ed;color:#123e39;padding:14px;margin:10px 0;font-size:14px;line-height:1.4}
 #breezePanel .brTop,#breezePanel .brRow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 #breezePanel .brTop b{font-size:18px;letter-spacing:-.5px}
 #breezePanel p{font-size:13px;margin:9px 0}
 #breezePanel .brRow label{flex:1;min-width:105px;display:block;font-size:13px;text-transform:none}
 #breezePanel input,#breezePanel select{color:#143f39;background:white;border:0;font-size:14px;accent-color:#e57239;padding:6px;max-width:100%;box-sizing:border-box;width:100%;min-height:35px;border-radius:8px}
 #breezePanel input[type=checkbox]{width:20px;height:20px;min-height:0;vertical-align:middle}
 #breezePanel button{background:#103b35;color:white;border:0;border-radius:10px;padding:12px 15px;cursor:pointer;font-size:14px;font-weight:bold}
 #breezePanel .brTop label{font-weight:600;text-transform:none;display:inline;font-size:14px}
 #breezePanel table{width:100%;font-size:13px;text-align:right}
 #breezePanel th,#breezePanel td{padding:5px 1px;text-align:right;border-bottom:1px solid #c4d6ce}
 #breezePanel :is(th,td):first-child{text-align:left}
 #windNow{font:700 13px/1.4 system-ui;color:#fff;background:#124039;border-radius:9px;padding:5px 10px;text-align:center}
 </style>
 <div class="brTop"><b>Wind &amp; pacing</b><label><input type="checkbox" id="brEnabled"> Directional</label></div>
 <p id="brNote"></p>
 <button type="button" id="brCircuit">Try Compass Circuit &middot; fictional GPX</button>
 <div id="brChoices" hidden><div class="brRow">
 <label>Wind <strong id="brRead"></strong><input id="brSpeed" type="range" min="0" max="45" value="20"></label>
 <label>Blowing from<select id="brFrom"></select></label></div>
 <div id="windPlot"></div>
 <p>Simulated weather. Wind replaces the profile headwind. Apparent yaw uses the tunnel data up to 20°. Routes without GPS face north.</p></div>
 <div class="brRow"><label>Average watts<input id="brWatts" type="number" min="30" max="650" step="1"></label>
 <button type="button" id="brPlan">Plan effort</button></div>
 <div id="brResult" role="status"></div>`;
 if(lab)target.append(box);else target.before(box);
 const enabled=el('brEnabled'),speed=el('brSpeed'),from=el('brFrom'),watts=el('brWatts'),result=el('brResult');
 ['N','NE','E','SE','S','SW','W','NW'].forEach((label,i)=>from.add(new Option(label+' · '+45*i+'°',45*i)));
 from.value='270';enabled.checked=lab;
 watts.value=lab?el('power').value:Math.min(650,Math.max(30,Math.round(rider.ftp*.7)));
 const key='breeze.weather.1';
 if(!lab)try{
  const v=JSON.parse(localStorage.getItem(key));
  if(v&&Number.isInteger(v.speed)&&v.speed>=0&&v.speed<=45&&v.from>=0&&v.from<360&&v.from%45===0){
   enabled.checked=true;speed.value=v.speed;from.value=v.from;
  }
 }catch{}
 el('brCircuit').hidden=lab;
 el('brCircuit').onclick=()=>{
  if(inRide)return;
  importGPX(window.breezeCircuit);
  enabled.checked=true;
  config.opposition=el('opposition').value='club';
  el('raceHint').hidden=false;
  apply();
 };
 const current=()=>enabled.checked?{speed:+speed.value,from:+from.value}:null;
 let last=null,stamp='',planned=null;
 const invalidate=()=>{result.replaceChildren();planned=null};
 function sync(){
  if(!route)return;
  if(lab)watts.value=el('power').value;
  const sig=[window.forgeBuild(),rider.weight,rider.height,rider.position,rider.bike,rider.headwind,watts.value,speed.value,from.value,enabled.checked].join('/');
  if(last!==route||stamp!==sig){invalidate();last=route;stamp=sig}
  el('brChoices').hidden=!enabled.checked;
  el('brRead').textContent=speed.value+' km/h';
  el('brNote').textContent=enabled.checked?'Wind direction stays fixed as the road turns. Scrub the course to see what changes.':'Using the constant headwind setting. Turn on directional wind to follow the road.';
  if(lab)el('wind').disabled=enabled.checked;
  window.renderWindPlot(route,current());
 }
 window.refreshBreeze=sync;
 function apply(){
  if(inRide)return;
  Breeze.set(current());
  if(!lab)try{localStorage.setItem(key,JSON.stringify(current()))}catch{}
  window.worksReset?.();window.clearForgeTrial?.();invalidate();
  preview();sync();
 }
 speed.oninput=()=>{el('brRead').textContent=speed.value+' km/h'};
 speed.onchange=enabled.onchange=from.onchange=apply;
 watts.oninput=invalidate;
 if(lab)watts.onchange=()=>{if(watts.value&&watts.checkValidity()){el('power').value=watts.value;changeProfile();sync()}};
 const clock=t=>Math.floor(Math.round(t)/60)+'m '+Math.round(t)%60+'s';
 el('brPlan').onclick=()=>{
  if(inRide||!watts.value||!watts.reportValidity())return;
  if(!route?.heights?.length||route.blocks||(!lab&&view)){result.textContent='Choose a distance route first.';return}
  sync();
  const p=PaceWind.plan(route,ForgeRider(rider),+watts.value);
  if(!p){result.textContent='No finish at this power in the model.';return}
  planned=p;
  const gain=p.flatSeconds-p.seconds;
  result.innerHTML='<p><b>'+clock(p.seconds)+'</b> · '+p.avg.toFixed(1)+' W average · '+(gain>.1?gain.toFixed(1)+' s faster than steady power':'steady pacing wins or ties')+'</p>'+
   '<table><thead><tr><th>Through</th><th>Power</th><th>Time</th></tr></thead><tbody>'+
   p.sections.map(seg=>'<tr><td>'+(seg.end/1000).toFixed(2)+' km</td><td>'+Math.round(seg.watts)+' W</td><td>'+clock(seg.seconds)+'</td></tr>').join('')+'</tbody></table>'+
   '<p>Solo estimate at equal average power. Effort and fatigue can differ. This plan never sets trainer resistance.</p>';
 };
 if(!lab){
  const hud=document.createElement('div');hud.id='windNow';hud.hidden=true;
  el('rideInsight').after(hud);
  let lastTime=0;
  window.breezeHUD=()=>{
   if(performance.now()-lastTime<220)return;
   lastTime=performance.now();
   const wind=Breeze.get();
   hud.hidden=!!view||!!testRoute||(!wind&&!planned);
   if(hud.hidden)return;
   const text=[];
   if(wind){
    const v=Breeze.sample(route,dist,wind);
    text.push((v.head<0?'Tail ':'Head ')+Math.abs(v.head).toFixed(1)+' km/h');
    if(Math.abs(v.cross)>.5)text.push(Math.abs(v.cross).toFixed(1)+' from '+(v.cross>0?'right':'left'));
   }
   const next=planned?.sections.find(x=>x.end>dist);
   if(next&&last===route)text.push('Plan '+Math.round(next.watts)+' W · '+Math.ceil(next.end-dist)+' m');
   hud.textContent=text.join('   /   ');
  };
 }
 Breeze.set(current());sync();
 if(enabled.checked)preview();
})();
