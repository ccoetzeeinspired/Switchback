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
 <div class="brTop"><b>Storm &amp; pacing</b><label><input type="checkbox" id="brEnabled"> Directional</label></div>
 <p id="brNote"></p>
 <button type="button" id="brCircuit">Try Compass Circuit &middot; fictional GPX</button>
 <div id="brChoices" hidden><div class="brRow">
 <label>Wind <strong id="brRead"></strong><input id="brSpeed" type="range" min="0" max="45" value="20"></label>
 <label>Blowing from<select id="brFrom"></select></label></div>

 <div style="background:#133d39;color:white;padding:14px;border-radius:14px;margin:12px 0">
 <div class="brTop"><label><input type="checkbox" id="tmStorm"> Rain &amp; gusts</label><button type="button" id="tmNext" style="background:#fc9862;color:#123632">New storm</button></div>
 <div id="tmSettings"><div class="brRow" style="margin:12px 0"><label style="color:white">Intensity <strong id="tmRead"></strong><input type="range" min="0" max="100" value="70" id="tmStrength"></label>
 <label style="color:white">Storm number<input type="number" min="1" max="9999" value="1" id="tmSeed"></label></div>
 <small>Use the same number, intensity and wind to replay these conditions. Rain follows the course and overrides the sky setting during rides.</small></div></div>
 <div id="windPlot"></div>
 <details id="tmForecast"><summary style="cursor:pointer;padding:12px 0;font-weight:700">Rain forecast</summary><div id="tmBands"></div></details>
 <p>Simulated weather. Wind replaces the profile headwind. Apparent yaw uses the tunnel data up to 20°. Routes without GPS face north.</p></div>
 <div class="brRow"><label>Average watts<input id="brWatts" type="number" min="30" max="650" step="1"></label>
 <button type="button" id="brPlan">Plan effort</button></div>
 <div id="brResult" role="status"></div>`;
 if(lab)target.append(box);else target.before(box);
 const enabled=el('brEnabled'),speed=el('brSpeed'),from=el('brFrom'),watts=el('brWatts'),result=el('brResult');
 ['N','NE','E','SE','S','SW','W','NW'].forEach((label,i)=>from.add(new Option(label+' · '+45*i+'°',45*i)));
 from.value='270';enabled.checked=lab;
 watts.value=lab?el('power').value:Math.min(650,Math.max(30,Math.round(rider.ftp*.7)));
 const storm=el('tmStorm'),strength=el('tmStrength'),seed=el('tmSeed');
 storm.checked=lab;
 const key='tempest.weather.1';
 if(!lab)try{
  const v=JSON.parse(localStorage.getItem(key));
  if(v&&Number.isInteger(v.speed)&&v.speed>=0&&v.speed<=45&&v.from>=0&&v.from<360&&v.from%45===0){
   storm.checked=v.storm===true;
   if(Number.isInteger(v.seed)&&v.seed>=1&&v.seed<=9999)seed.value=v.seed;
   if(Number.isFinite(v.strength))strength.value=v.strength;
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
 const current=()=>enabled.checked?{speed:+speed.value,from:+from.value,storm:storm.checked,strength:+strength.value,seed:seed.value&&seed.checkValidity()?+seed.value:1}:null;
 let last=null,stamp='',planned=null;
 let forecast=[],forecastKey='',forecastRoute;
 function forecastForCourse(field){
  el('tmForecast').hidden=!field?.storm;
  if(!field?.storm)return;
  const key=JSON.stringify(field);
  if(route===forecastRoute&&key===forecastKey)return;
  forecastRoute=route;forecastKey=key;forecast=[];
  const step=Math.max(10,route.len/50000);
  let active=null,total=0;
  for(let d=0;d<route.len;d+=step){
   const v=Breeze.sample(route,d,field);
   if(v.rain<=.01){active=null;continue}
   if(!active){active={start:d,end:d,peak:0};forecast.push(active)}
   active.peak=Math.max(active.peak,v.rain);
   active.end=Math.min(route.len,d+step);
   total+=active.end-d;
  }
  const km=m=>(m/1000).toFixed(2)+' km';
  const heading=forecast.length?'Rain for about '+km(total)+' ('+Math.round(total*100/route.len)+'% of this route). Select a shower to inspect it.':'Dry throughout this route.';
  el('tmBands').innerHTML='<p>'+heading+'</p>'+forecast.map((band,i)=>'<button type="button" style="display:block;margin:5px 0;width:100%;text-align:left" data-band="'+i+'">'+km(band.start)+' to '+km(band.end)+' &middot; peak '+Math.round(band.peak*100)+'%</button>').join('');
 }
 el('tmBands').onclick=e=>{
  const band=forecast[e.target.dataset.band],scrub=el('windPlot').querySelector('input');
  if(!band||!scrub)return;
  scrub.value=(band.start+band.end)*.5/route.len*scrub.max;
  scrub.dispatchEvent(new Event('input'));
 };
 const invalidate=()=>{result.replaceChildren();planned=null};
 function sync(){
  if(!route)return;
  if(lab)watts.value=el('power').value;
  const sig=[window.forgeBuild(),rider.weight,rider.height,rider.position,rider.bike,rider.headwind,watts.value,speed.value,from.value,enabled.checked,storm.checked,strength.value,seed.value].join('/');
  if(last!==route||stamp!==sig){invalidate();last=route;stamp=sig}
  el('tmRead').textContent=strength.value+'%';
  el('tmSettings').hidden=!storm.checked;
  el('brChoices').hidden=!enabled.checked;
  el('brRead').textContent=speed.value+' km/h';
  el('brNote').textContent=enabled.checked&&storm.checked?'Scrub the route to find showers, gusts and drying stretches.':enabled.checked?'Wind direction stays fixed as the road turns. Scrub the course to see what changes.':'Using the constant headwind setting. Turn on directional wind to follow the road.';
  if(lab)el('wind').disabled=enabled.checked;
  window.renderWindPlot(route,current());forecastForCourse(current());
 }
 window.refreshBreeze=sync;
 function apply(){
  if(inRide)return;
  Breeze.set(current());
  if(!lab)try{localStorage.setItem(key,JSON.stringify(current()))}catch{}
  window.worksReset?.();window.clearForgeTrial?.();invalidate();
  preview();sync();
 }
 storm.onchange=strength.onchange=apply;
 strength.oninput=()=>el('tmRead').textContent=strength.value+'%';
 seed.onchange=()=>{seed.value=Math.max(1,Math.min(9999,Math.round(+seed.value)||1));apply()};
 el('tmNext').onclick=()=>{storm.checked=true;seed.value=(+seed.value%9999)+1;apply()};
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
  const field=Breeze.get();
  if(field?.storm){
   let steady;
   try{
    Breeze.set({...field,storm:false});
    steady=Pacing.simulate(route,ForgeRider(rider),+watts.value);
   }finally{Breeze.set(field)}
   if(steady){
    const delta=p.flatSeconds-steady.seconds;
    const note=document.createElement('p');
    note.textContent='Storm '+field.seed+' at constant power adds '+delta.toFixed(1)+' s compared with dry roads and steady wind.';
    if(delta<0)note.textContent='Storm '+field.seed+' saves '+(-delta).toFixed(1)+' s at constant power compared with dry roads and steady wind.';
    result.append(note);
   }
  }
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
   if(wind?.storm){
    const v=Breeze.sample(route,dist,wind);
    text.push(v.rain>.01?'Rain '+Math.round(v.rain*100)+'%':v.wet>.01?'Drying':'Dry');
    const front=forecast.find(b=>b.end>dist);
    if(front&&forecastRoute===route){
     const raining=front.start<=dist,remain=(raining?front.end:front.start)-dist;
     if(remain<=600)text.push((raining?'Clears in ':'Rain in ')+Math.ceil(remain/10)*10+' m');
    }
   }
   if(wind&&drafting>.005)text.push('Shelter '+Math.round(drafting*100)+'%');
   const next=planned?.sections.find(x=>x.end>dist);
   if(next&&last===route)text.push('Plan '+Math.round(next.watts)+' W · '+Math.ceil(next.end-dist)+' m');
   hud.textContent=text.join('   /   ');
  };
 }
 Breeze.set(current());sync();
 if(enabled.checked)preview();
})();
