(()=>{
 const garage=document.getElementById('forgeGarage');
 const pane=document.createElement('details');
 pane.id='worksFit';
 pane.innerHTML=`<summary>Find the fastest build</summary>
 <p>Test all 27 combinations on the selected route at a constant power. The simulation includes elevation, your riding position and headwind. No drafting or corner braking.</p>
 <div class="wfRow"><label>Solo watts <input type="number" min="30" max="650" step="1" id="wfWatts"></label>
 <button type="button" id="wfScan">Test 27 builds</button></div>
 <p id="wfProgress" role="status"></p><div id="wfOutput"></div>`;
 garage.querySelector('.fgStatus').after(pane);
 const el=id=>pane.querySelector('#'+id),out=el('wfOutput'),status=el('wfProgress'),button=el('wfScan'),watts=el('wfWatts');
 watts.value=Math.min(650,Math.max(30,Math.round(rider.ftp*.7)));
 let current=0,ranking=null;
 const stamp=()=>JSON.stringify([route.len,route.heights?.[0],route.heights?.at(-1),rider.position,rider.weight,rider.bike,rider.height,rider.headwind,watts.value]);
 function reset(){
  current++;ranking=null;status.textContent='';out.replaceChildren();button.textContent='Test 27 builds';
 }
 const time=t=>Math.floor(t/60)+'m '+(t%60).toFixed(1)+'s';
 function render(){
  if(!ranking)return;
  if(inRide||ranking.track!==route||ranking.key!==stamp()){reset();return}
  out.replaceChildren();
  const {rows}=ranking;
  if(!rows.length){status.textContent='No build completed this route at the selected power.';return}
  const selected=window.forgeBuild(),winner=rows[0].time;
  const rank=rows.findIndex(r=>r.code===selected);
  status.textContent=route.name+' · '+rows.length+' finishers · '+(rank<0?'Equipped build did not finish':'Equipped #'+(rank+1)+' · '+(rows[rank].time-winner).toFixed(1)+' s behind best');
  rows.forEach(({code,time:t},i)=>{
   const row=document.createElement('div'),desc=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('div'),pick=document.createElement('button');
   row.className='wfRow'+(selected===code?' wfActive':'');
   title.textContent='#'+(i+1)+'   '+time(t)+'   ·   +'+(t-winner).toFixed(1)+' s';
   sub.textContent=ForgeTunnel.label(code);
   pick.type='button';pick.disabled=code===selected;pick.textContent=pick.disabled?'Fitted':'Equip';
   pick.onclick=()=>{if(!inRide&&ranking?.track===route&&ranking.key===stamp()){window.equipBuild(code);render()}};
   desc.append(title,sub);row.append(desc,pick);out.append(row);
  });
 }
 watts.oninput=reset;
 button.onclick=async()=>{
  if(button.textContent==='Stop'){reset();return}
  if(inRide)return;
  reset();
  if(!route?.heights?.length||route.blocks||!(route.len>0)){status.textContent='Load a distance route first.';return}
  if(!watts.value||!watts.reportValidity())return;
  const job=current,track=route,key=stamp(),rows=[];
  button.textContent='Stop';
  for(const code of ForgeTunnel.codes){
   status.textContent='Testing '+(code+1)+' of 27';
   await new Promise(resolve=>setTimeout(resolve,8));
   if(current!==job)return;
   if(inRide||track!==route||key!==stamp()){reset();return}
   const t=Pacing.simulate(track,{...rider,forgeModel:code},+watts.value)?.seconds;
   if(Number.isFinite(t))rows.push({code,time:t});
  }
  rows.sort((a,b)=>a.time-b.time);
  ranking={track,key,rows};button.textContent='Test 27 builds';render();
 };
 new MutationObserver(render).observe(garage.querySelector('.fgStatus'),{childList:true});
 pane.ontoggle=render;
 window.worksReset=reset;
})();
