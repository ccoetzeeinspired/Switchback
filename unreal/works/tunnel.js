;(()=>{
 const garage=document.getElementById('forgeGarage');
 if(!garage||document.getElementById('windLab'))return;
 const status=garage.querySelector('.fgStatus');
 const lab=document.createElement('details');
 lab.id='windLab';
 lab.innerHTML=`
 <style>
 #forgeGarage #windLab{margin:10px 0;padding:0;border:0;font-variant-numeric:tabular-nums}
 #forgeGarage #windLab summary{background:#103b35;color:white;padding:13px 12px;border-radius:12px;font-size:14px}
 #windLab summary span{float:right;letter-spacing:1.5px;color:#a0eddb;font-size:10px}
 #windLab .wtBox{background:#103b35;border-radius:14px;overflow:hidden}
 #windLab .wtView{aspect-ratio:2/1;position:relative;background:radial-gradient(#fbf9df,#c7e2d9 88%)}
 #windLab .wtView canvas,#forgeGarage #windLab .wtView svg{display:block;position:absolute;inset:0;margin:auto;width:100%;height:100%;max-height:none}
 #forgeGarage #windLab .wtView svg{width:76%;height:92%}
 #windLab .wtRead{display:flex;gap:5px;justify-content:space-between;align-items:center;padding:11px;color:white}
 #windLab .wtRead div{font-size:clamp(13px,4vw,17px);font-weight:bold}
 #windLab .wtRead small{display:block;font:600 10px/1.7 sans-serif;color:#a0eddb;letter-spacing:1px}
 #forgeGarage #windLab #wtMotion{padding:3px;min-height:36px;width:36px;border-radius:50%;flex-shrink:0;background:#24564d;color:white}
 #windLab .wtKnobs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
 #forgeGarage #windLab label{font-size:13px;line-height:1.6;text-transform:none;letter-spacing:0;display:block;font-weight:700}
 #windLab output{float:right;font-weight:500}
 #forgeGarage #windLab input{display:block;box-sizing:border-box;height:36px;width:100%;margin:0;padding:0;accent-color:#e65e24;cursor:pointer}
 #windLab .wtSplit{display:flex;align-items:center;overflow:hidden;border-radius:4px;height:9px;background:#dfe5db}
 #windLab .wtSplit i{display:block;height:100%;background:#146255}
 #windLab .wtSplit i+i{background:#e97539}
 #windLab .wtParts{margin:12px 0 8px;display:flex;justify-content:space-between;flex-wrap:wrap;font-size:12px;font-weight:700}
 #windLab .wtParts span+span{color:#a13d0a}
 #forgeGarage #windLab p{font-size:12px;line-height:1.5;margin:9px 0}
 #forgeGarage #windLab table{margin:9px 0}
 #windLab tr.wtActive{background:#e3efe7;font-weight:bold}
 #windLab #wtEdge{font-size:13px;font-weight:600}
 </style>
 <summary>Wind tunnel <span>SIMULATION</span></summary>
 <div class="wtBox">
  <div class="wtView"><canvas width="800" height="400" aria-hidden="true"></canvas><div id="wtBike"></div></div>
  <div class="wtRead">
   <div><small>DRAG</small><b id="wtForce"></b></div>
   <div><small>AERO</small><b id="wtPower"></b></div>
   <button type="button" id="wtMotion"></button>
  </div>
 </div>
 <div class="wtKnobs">
  <label>Speed <output for="wtSpeed"></output><input id="wtSpeed" type="range" min="20" max="60" value="40" step="1" aria-label="Speed in kilometres per hour"></label>
  <label>Yaw <output for="wtYaw"></output><input id="wtYaw" type="range" min="0" max="20" value="0" step="1" aria-label="Yaw angle in degrees"></label>
 </div>
 <div class="wtParts"><span id="wtFrame"></span><span id="wtWheels"></span></div>
 <div class="wtSplit" aria-hidden="true"><i></i><i></i></div>
 <p id="wtCaption"></p>
 <table aria-label="Rider and bike aerodynamic estimates">
 <thead><tr><th scope="col">Bike</th><th scope="col">CdA m²</th><th scope="col">Drag N</th><th scope="col">Aero W</th></tr></thead>
 <tbody></tbody></table>
 <p id="wtEdge" aria-live="polite"></p>
 <p>Yaw is the angle of incoming air from straight ahead. Total drag includes the rider. Aero watts exclude hills and rolling resistance.</p>
 <p>Virtual estimates from 2D airflow simulations scaled to assumed bike drag, with a static yaw model. The moving lines illustrate flow. No physical wind tunnel measurements. These sliders only affect this comparison.</p>`;
 status.after(lab);
 const find=selector=>lab.querySelector(selector);
 const text=(selector,value)=>{find(selector).textContent=value};
 const brands=['Veyra','Altivo','Rill'];
 const speed=find('#wtSpeed'),yaw=find('#wtYaw'),motion=find('#wtMotion');
 const canvas=find('canvas'),ctx=canvas.getContext('2d');
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,last=0,offset=0;
 function flow(now){
  if(!ctx)return;
  if(!paused)offset+=Math.min(70,now-last)*Number(speed.value)*.008;
  last=now;
  ctx.clearRect(0,0,800,400);
  ctx.lineWidth=1;
  ctx.strokeStyle='#123c3510';
  ctx.setLineDash([]);
  ctx.beginPath();
  for(let i=0;i<800;i+=40){ctx.moveTo(i,0);ctx.lineTo(i,400)}
  for(let j=0;j<400;j+=40){ctx.moveTo(0,j);ctx.lineTo(800,j)}
  ctx.stroke();
  for(let line=-4;line<=22;line++){
   const y=line*22+4;
   ctx.beginPath();
   for(let x=820;x>=-10;x-=6){
    const shift=(400-x)*Math.tan(Number(yaw.value)*Math.PI/180)*.48;
    const wave=Math.sin(x*.033+line*.8+offset*.017)*Math.max(0,(390-x)/29);
    const bend=(y<204?-1:1)*Math.exp(-Math.pow((x-420)/190,2))*Math.exp(-Math.pow((y-210)/145,2))*58;
    ctx.lineTo(x,y+shift+bend+wave);
   }
   ctx.strokeStyle='#16665734';ctx.lineWidth=1.4;ctx.setLineDash([]);ctx.stroke();
   ctx.strokeStyle=line%4?'#157f7477':'#e97c37af';ctx.lineWidth=3;
   ctx.setLineDash([28,142]);ctx.lineDashOffset=-offset+line*31;ctx.stroke();
  }
 }
 function tick(now){
  frame=0;
  if(paused||!lab.open||document.hidden||!lab.getClientRects().length)return;
  if(now-last>32)flow(now);
  frame=requestAnimationFrame(tick);
 }
 function animate(){
  cancelAnimationFrame(frame);
  motion.textContent=paused?'▶':'Ⅱ';
  motion.setAttribute('aria-label',paused?'Play airflow':'Pause airflow');
  if(!lab.open)return;
  flow(performance.now());
  if(!paused)frame=requestAnimationFrame(tick);
 }
 function update(){
  if(!lab.open)return;
  const code=window.forgeBuild(),custom=code!==window.forgeBike()*13;
  const names=custom?[...brands,'Custom']:brands;
  const i=custom?3:window.forgeBike(),v=Number(speed.value),angle=Number(yaw.value);
  const rows=names.map((_,id)=>window.ForgeTunnel.test(id===3?code:id*13,v,angle,rider));
  const selected=rows[i];
  text('output[for=wtSpeed]',v+' km/h');
  text('output[for=wtYaw]',angle+'°');
  text('#wtForce',selected.force.toFixed(2)+' N');
  text('#wtPower',selected.watts.toFixed(1)+' W');
  text('#wtFrame','Frame + bars '+(selected.frame+selected.bar).toFixed(4)+' m²');
  text('#wtWheels','Wheels '+selected.wheels.toFixed(4)+' m²');
  const share=100*(selected.frame+selected.bar)/(selected.frame+selected.bar+selected.wheels);
  find('.wtSplit i').style.width=share+'%';
  find('.wtSplit i+i').style.width=(100-share)+'%';
  text('#wtCaption','Frame '+selected.frame.toFixed(4)+' m² · Bars '+selected.bar.toFixed(4)+' m² · rider excluded from split');
  find('tbody').innerHTML=rows.map((b,j)=>`<tr class="${i===j?'wtActive':''}"><th scope="row">${names[j]}</th><td>${b.area.toFixed(4)}</td><td>${b.force.toFixed(2)}</td><td>${b.watts.toFixed(1)}</td></tr>`).join('');
  const best=rows.reduce((a,b,j)=>b.watts<rows[a].watts?j:a,0);
  const worst=Math.max(...rows.map(b=>b.watts));
  const gap=(i===best?worst:selected.watts)-rows[best].watts;
  text('#wtEdge',gap<.05?'Within 0.1 W at this setting.':i===best?names[i]+' has the lowest drag, saving up to '+gap.toFixed(1)+' W.':names[i]+' needs '+gap.toFixed(1)+' W more than '+names[best]+' at this setting.');
  if(paused)flow(performance.now());
 }
 function refresh(){
  if(lab.open){
   const art=garage.querySelector('.fgArt svg').cloneNode(true);
   art.querySelectorAll('[id]').forEach(el=>el.id='wt'+el.id);
   art.querySelectorAll('[stroke],[fill]').forEach(el=>{
    for(const key of ['stroke','fill']){
     const value=el.getAttribute(key);
     if(value?.startsWith('url(#'))el.setAttribute(key,value.replace('url(#','url(#wt'));
    }
   });
   find('#wtBike').replaceChildren(art);
   update();
  }
  animate();
 }
 motion.onclick=()=>{paused=!paused;animate()};
 speed.oninput=yaw.oninput=update;
 lab.ontoggle=refresh;
 new MutationObserver(refresh).observe(status,{childList:true});
 document.addEventListener('visibilitychange',animate);
 if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting)refresh();else cancelAnimationFrame(frame);
 }).observe(canvas);
})();
