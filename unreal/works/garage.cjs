const {bikes}=require('../forge/garage.cjs');
function illustration(id,bike,rims=id,bar=id){
 const [brand,model,,paint,accent]=bike;
 const aero=id===0,climb=id===1,wide=rims===2;
 const rim=rims===0?11:rims===1?4:6,tyre=wide?6:4;
 const wheel=x=>{
  const lines=Array.from({length:wide?24:18},(_,k)=>`<path d="M0 0L4 -51" transform="rotate(${k*360/(wide?24:18)})"/>`).join('');
  return `<g transform="translate(${x} 124)">
   <circle r="56" stroke="#131b24" stroke-width="${tyre}"/>
   <circle r="${56-tyre*.46}" stroke="${wide?'#d39a63':'#56616a'}" stroke-width="${wide?3:.9}"/>
   <g stroke="#2d3943" stroke-width=".65">${lines}</g>
   <circle r="${55-tyre*.62-rim*.5}" stroke="#202936" stroke-width="${rim}"/>
   <circle r="${55-tyre*.62-rim*.5}" stroke="${rims===0?'#49f4df':'#a6b0af'}" stroke-width="1.3" stroke-dasharray="12 3 3 130"/>
   <circle r="12" stroke="#718182" stroke-width="2" stroke-dasharray="2.2 .65"/>
   <circle r="7.5" stroke="#879896" stroke-width="6" stroke-dasharray="3 5"/>
   <circle r="3.8" fill="#1d2430"/></g>`;
 };
 const seat=id===2?70:58,stay=aero?84:seat;
 const seatX=123+(seat-58)*.34,stayX=123+(stay-58)*.34;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 193" role="img" aria-label="${brand} ${model} side view" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <defs>
 <linearGradient id="fgPaint" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="${paint}"/><stop offset=".58" stop-color="${paint}"/><stop offset=".6" stop-color="${accent}"/><stop offset=".68" stop-color="${accent}"/><stop offset=".69" stop-color="${paint}"/></linearGradient>
 <radialGradient id="fgShadow"><stop stop-color="#14262b" stop-opacity=".36"/><stop offset="1" stop-color="#14262b" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="170" cy="182" rx="146" ry="7" fill="url(#fgShadow)"/>
 ${wheel(80)}${wheel(258)}
 <path d="M147 134L136 113H128" stroke="#28323a" stroke-width="4"/>
 <path d="M114 31L132 82" stroke="#192432" stroke-width="${aero?8:4}"/>
 <path d="M91 24Q102 21 116 25L142 26Q145 31 119 31L99 31Z" fill="#192330"/>
 <path d="M102 31L107 35H120L127 31" stroke="#48535c" stroke-width="2"/>
 <path d="M80 124L${stayX} ${stay}M80 124L148 135" stroke="${paint}" stroke-width="${climb?3:4.5}"/>
 <path d="M110 128L122 130" stroke="${accent}" stroke-width="2"/>
 <path d="M222 36L234 72Q243 112 258 124" stroke="#142532" stroke-width="5"/>
 <path d="M226 51L236 74Q246 112 258 124" stroke="${paint}" stroke-width="${climb?5:8}"/>
 <path d="M243 97L246 104" stroke="${accent}" stroke-width="4"/>
 <path d="M${seatX} ${seat}L148 135" stroke="${paint}" stroke-width="${climb?5:aero?11:7}"/>
 <path d="M${seatX} ${seat}L227 52L234 70L148 135L${seatX} ${seat}" stroke="${paint}" stroke-width="${climb?5:7}"/>
 <path d="M148 135L234 67" stroke="url(#fgPaint)" stroke-width="${aero?16:climb?9:12}"/>
 <path d="M${seatX+3} ${seat-1}L218 51" stroke="#fff" opacity=".45" stroke-width="1.3"/>
 ${aero?'<path d="M111 31L119 32L144 101L138 113Z M215 50L231 47L240 71L211 85L224 63Z" fill="#102238"/>':''}
 <path d="M226 46L234 70" stroke="${paint}" stroke-width="${aero?13:9}"/>
 <path d="M225 44L227 49" stroke="${accent}" stroke-width="7"/>
 <text transform="translate(193 102) rotate(-38)" fill="${accent}" text-anchor="middle" style="font:italic 900 ${climb?7:9}px Arial;letter-spacing:1px">${brand.toUpperCase()}</text>
 <path d="${['M222 38L249 34L266 40Q274 55 260 60L249 62','M222 38L245 37L265 41Q274 56 252 55','M222 38L245 35L266 40Q279 64 256 68L241 70'][bar]}" stroke="#17212d" stroke-width="${[6,4,5][bar]}"/>
 ${bar===0?'<path d="M239 34L256 35L263 39L239 38Z" fill="#49f4df"/>':bar===1?'<path d="M254 55L261 54" stroke="#ff572c" stroke-width="4"/>':'<path d="M242 70L260 67" stroke="#c18d56" stroke-width="5"/>'}
 <path d="M244 35L264 38L268 29L273 30L271 46L275 58" stroke="#23303f" stroke-width="3"/>
 <path d="M263 39L270 48L268 52" stroke="#62717c" stroke-width="1.1"/>
 <rect x="238" y="29" width="13" height="4" rx="1.3" fill="#28333c"/>
 <circle cx="80" cy="124" r="8" fill="#5e6d79" stroke="#202f38" stroke-width="2"/>
 <circle cx="80" cy="124" r="4.5" stroke="#afb9bd" stroke-width="2"/>
 <path d="M78 118L147 120A15 15 0 0 1 148 150L87 147L74 135Z" stroke="#2c3946" stroke-width="1.8"/>
 <path d="M78 118L147 120A15 15 0 0 1 148 150L87 147L74 135Z" stroke="#bbc4c9" stroke-dasharray="1 2"/>
 <path d="M80 124L74 135L87 146" stroke="#172332" stroke-width="4"/>
 <circle cx="148" cy="135" r="13.2" stroke="#172332" stroke-width="3.7"/>
 <circle cx="148" cy="135" r="8" stroke="#283744" stroke-width="9" stroke-dasharray="6 6.57"/>
 <path d="M148 135L160 156H168" stroke="#172332" stroke-width="5"/>
 <circle cx="148" cy="135" r="2" fill="#bbb"/>
 </svg>`;
}
function install(bikes,illustration){
 const key='works.build.v1',slots=[null,null,null];
 const bars=['Jet Wing','Aria Compact','Moor Flare'];
 function restore(k){
  try{
   const value=localStorage.getItem(k);
   return /^(?:[0-9]|1[0-9]|2[0-6])$/.test(value)?Number(value):null;
  }catch{return null}
 }
 const old=restore('forge.bike.v1');
 const start=restore(key)??(old!==null&&old<3?old*13:26);
 let id=start%3,rims=Math.floor(start/3)%3,bar=Math.floor(start/9);
 window.forgeBike=()=>id;
 window.forgeBuild=()=>id+3*rims+9*bar;
 const launch=document.getElementById('launch');
 if(!launch)return;
 const panel=document.createElement('div');
 panel.id='forgeGarage';
 panel.innerHTML=`<div class="fgHead"><strong>Bike garage</strong><small id="worksCode">Equipped</small></div>
 <div class="fgArt"></div>
 <small>Stock builds</small>
 <div class="fgTabs" role="group" aria-label="Equip a stock bike">
 ${bikes.map(([name,model,kind],i)=>`<button type="button" aria-label="Equip ${name} ${model}" data-index="${i}">${name}<span>${kind}</span></button>`).join('')}
 </div>
 <div class="fgParts">
 <label>Frame<select id="frameChoice">${bikes.map(([name,model],i)=>`<option value="${i}">${name} ${model}</option>`).join('')}</select></label>
 <label>Wheels<select id="wheelChoice">${bikes.map((b,i)=>`<option value="${i}">${b[11]}</option>`).join('')}</select></label>
 <label>Bars<select id="barChoice">${bars.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
 </div>
 <div class="fgStatus" aria-live="polite"></div>
 <details id="worksShare"><summary>Use a build code</summary>
 <p>Share the three digits above with another rider or enter a code from the workshop. Digits identify frame, wheels and bars in order.</p>
 <div style="display:flex;gap:8px"><input style="flex:1;min-width:0;padding:8px" aria-label="Three-digit build code" placeholder="e.g. 213" inputmode="numeric" maxlength="3" id="partsCode"><button style="padding:8px" type="button" id="partsLoad">Equip</button></div>
 <p role="status" id="partsResult"></p></details>
 <details><summary>My builds · 3 local slots</summary>
 <div class="fgSlots">${slots.map((_,i)=>`<div><span></span><button type="button" data-store="${i}">Save</button><button type="button" data-recall="${i}">Load</button></div>`).join('')}</div>
 <p id="fgNote" role="status"></p></details>
 <details><summary>Compare bikes</summary><p>Changes from your rider profile. A smaller CdA reduces air drag. A smaller Crr reduces rolling resistance.</p>
 <table><thead><tr><th>Bike</th><th>kg</th><th>CdA m²</th><th>Crr</th></tr></thead>
 <tbody id="fgRows"></tbody></table>
 <button type="button" id="bikeTrial">Compare on this route</button><div id="trialResult" role="status"></div>
 <p>Original fictional designs. Stats apply to the complete bike. Simulation only. Your profile and trainer settings stay unchanged.</p></details>`;
 launch.prepend(panel);
 const buttons=panel.querySelectorAll('button[data-index]');
 const selectors=panel.querySelectorAll('.fgParts select');
 const comparisons=()=>{
  const list=bikes.map((b,i)=>[b[0],i*13]);
  if(window.forgeBuild()!==id*13)list.push(['Custom',window.forgeBuild()]);
  return list;
 };
 const fmt=(v,n)=>(v>0?'+':'')+v.toFixed(n);
 function redrawSlots(){
  panel.querySelectorAll('.fgSlots>div').forEach((row,i)=>{
   const c=slots[i],w=Math.floor(c/3)%3;
   row.querySelector('span').textContent=(i+1)+' · '+(c===null?'Empty':bikes[c%3][0]+' / '+bikes[w][11].split(' ').slice(1).join(' ')+' / '+bars[Math.floor(c/9)]);
   row.querySelector('[data-recall]').disabled=c===null;
   row.querySelector('[data-store]').textContent=c===null?'Save':'Replace';
  });
 }
 const draw=()=>{
  const b=bikes[id];
  const digits=[id+1,rims+1,bar+1].join('');
  panel.querySelector('#worksCode').textContent='Equipped '+digits;
  const demo=document.querySelector('#worksDemo');
  if(demo)demo.hash='build='+digits;
  panel.querySelector('#partsResult').textContent='';
  selectors.forEach((el,i)=>el.value=String([id,rims,bar][i]));
  const code=window.forgeBuild();
  panel.querySelector('.fgArt').innerHTML=illustration(id,b,rims,bar);
  panel.querySelector('.fgStatus').innerHTML=`<strong>${b[0]} ${b[1]}${code===id*13?'':' · Custom'}</strong><div class="fgOrigin">Inspired by ${b[9]}</div><p>${b[10]}</p><p><b>${bikes[rims][11]}</b> &middot; ${bikes[rims][12]}</p><p><b>${bars[bar]}</b> &middot; ${['Flat aero tops','Round tops and compact drops','Flared all-road drops'][bar]}</p>`;
  buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i*13===code)));
  panel.querySelector('#fgRows').innerHTML=comparisons().map(([label,c])=>{
   const {mass,delta,crr}=window.ForgeTunnel.spec(c);
   return `<tr class="${c===code?'fgChosen':''}"><th>${label}</th><td>${fmt(mass,2)}</td><td>${fmt(delta,4)}</td><td>${fmt(crr,4)}</td></tr>`;
  }).join('');
 };
 const note=panel.querySelector('#fgNote');
 function equip(code){
  if(inRide||!Number.isInteger(code)||code<0||code>26)return;
  id=code%3;rims=Math.floor(code/3)%3;bar=Math.floor(code/9);
  note.textContent='';
  try{localStorage.setItem(key,String(code))}catch{note.textContent='Changes apply to this session only.'}
  draw();
  window.clearForgeTrial();
  preview();
 }
 window.equipBuild=equip;
 const enter=digits=>{
  if(!/^[123]{3}$/.test(digits)||inRide){panel.querySelector('#partsResult').textContent='Use three digits from 1 to 3 before riding.';return}
  equip((+digits[0]-1)+3*(+digits[1]-1)+9*(+digits[2]-1));
  panel.querySelector('#partsResult').textContent='Equipped '+digits;
 };
 panel.querySelector('#partsLoad').onclick=()=>enter(panel.querySelector('#partsCode').value);
 const incoming=/^#build=([123]{3})$/.exec(location.hash);
 if(incoming)queueMicrotask(()=>{enter(incoming[1]);try{history.replaceState(null,'',location.href.split('#')[0])}catch{}});

 buttons.forEach((btn,i)=>btn.onclick=()=>equip(i*13));
 selectors.forEach(el=>el.onchange=()=>equip(+selectors[0].value+3*selectors[1].value+9*selectors[2].value));
 slots.forEach((_,i)=>{
  const k=key+'.slot.'+i;
  slots[i]=restore(k);
  panel.querySelector('[data-store="'+i+'"]').onclick=()=>{
   if(inRide)return;
   slots[i]=window.forgeBuild();
   redrawSlots();
   try{localStorage.setItem(k,String(slots[i]));note.textContent='Saved in slot '+(i+1)+'.'}
   catch{note.textContent='Stored for this session only.'}
  };
  panel.querySelector('[data-recall="'+i+'"]').onclick=()=>{if(slots[i]!==null)equip(slots[i])};
 });
 redrawSlots();
 const trial=panel.querySelector('#bikeTrial');
 window.clearForgeTrial=()=>panel.querySelector('#trialResult').replaceChildren();
 trial.onclick=()=>{
  if(inRide)return;
  const watts=Math.max(45,Math.min(650,Math.round(rider.ftp*.7)));
  const times=comparisons().map(([name,forgeModel])=>[name,Pacing.simulate(route,{...rider,forgeModel},watts)?.seconds]).filter(v=>Number.isFinite(v[1])).sort((a,b)=>a[1]-b[1]);
  const out=panel.querySelector('#trialResult');
  out.textContent='';
  const title=document.createElement('p');
  title.textContent=(route.name||'Selected route')+' / solo at '+watts+' W';
  out.append(title);
  for(const [brand,t] of times){
   const row=document.createElement('p');
   const seconds=Math.round(t);
   row.textContent=brand+'   '+Math.floor(seconds/60)+'m '+seconds%60+'s   '+(t===times[0][1]?'fastest':'+'+(t-times[0][1]).toFixed(1)+'s');
   out.append(row);
  }
  if(!times.length)title.textContent='Select a distance route to compare bikes.';
 };
 draw();
}
module.exports=({dir,read,save})=>{
 const js=dir+'link.js',css=dir+'link.css';
 save(js,read(js)+'\n;('+install.toString()+')('+JSON.stringify(bikes)+','+illustration.toString()+');\n');
 save(css,read(css)+`
#forgeGarage{margin:0 0 14px;color:#103b35;border-bottom:1px solid #dde5df;padding-bottom:12px}
#forgeGarage .fgHead{display:flex;justify-content:space-between;align-items:center;gap:8px}
#forgeGarage .fgHead small{text-transform:uppercase;letter-spacing:1.3px;font-weight:bold;font-size:10px}
#forgeGarage .fgArt{margin:9px 0;background:linear-gradient(145deg,#e4efec,#f6f5e8 65%,#e1e4d2);border-radius:15px}
#forgeGarage svg{display:block;width:100%;height:auto;max-height:195px}
#forgeGarage .fgTabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
#forgeGarage button{padding:9px 1px;border:0;min-height:48px;border-radius:12px;color:#103b35;background:#e9eee6;font-size:14px;line-height:1.2}
#forgeGarage button[aria-pressed=true]{background:#103b35;color:#fff}
#forgeGarage button span{display:block;margin-top:3px;font-weight:500;font-size:11px}
#forgeGarage button[aria-pressed=true] span{color:#ffb186}
#forgeGarage .fgStatus{margin:12px 0 8px;font-size:17px}
#forgeGarage .fgOrigin{font-size:12px;color:#226250;margin:10px 0 3px;font-weight:700}
#forgeGarage p,#forgeGarage summary{font-size:13px;line-height:1.45;margin:4px 0}
#forgeGarage summary{cursor:pointer;font-weight:700}
#forgeGarage table{width:100%;font-size:12px;border-collapse:collapse;font-variant-numeric:tabular-nums}
#forgeGarage td,#forgeGarage th{text-align:right;padding:5px 1px}
#forgeGarage th:first-child{text-align:left}
#forgeGarage .fgChosen{background:#e3efe7;font-weight:700}
#forgeGarage .fgParts{margin-top:12px}
#forgeGarage .fgParts label{display:grid;grid-template-columns:66px minmax(0,1fr);gap:4px;align-items:center;margin:4px 0;font-size:12px}
#forgeGarage .fgParts select{font-size:14px;min-width:0;width:100%;min-height:42px}
#forgeGarage .fgSlots>div{display:grid;grid-template-columns:minmax(0,1fr) 66px 48px;gap:4px;align-items:center;margin:6px 0;font-size:12px}
#forgeGarage .fgSlots button{font-size:12px;min-height:42px}
`);
};
module.exports.bikes=bikes;
module.exports.illustration=illustration;
