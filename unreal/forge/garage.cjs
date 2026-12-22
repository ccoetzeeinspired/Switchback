// The only persistent value is the bike index. No rider measurements are changed.
const drag=require('./aero.cjs')(require('./sections.json')).offsets;
const bikes=[
 ['Veyra','Slipstream','Aero','#102238','#49f4df','+0.65',drag[0].toFixed(4),'+0.0001','Deep rims and dropped stays. Test how the broad tubes respond to yaw.','American aero racing','A deep, sculpted down tube flows into dropped seatstays. A turquoise chevron stands out against the navy frame.','Veyra Jet 74','74 mm deep rims with 28 mm tyres. Built around the long, fast pulls of a coastal race.'],
 ['Altivo','Feather','Climbing','#ff572c','#fff8ed','−1.00',drag[1].toFixed(4),'+0.0001','Slim tubes and shallow rims. Less mass to carry uphill.','Italian mountain racing','A slender fork and high seatstays give this vermilion frame a classic triangle silhouette.','Altivo Aria 33','33 mm climbing rims with 26 mm tyres. Shallow sections keep the build light for long switchbacks.'],
 ['Rill','Traverse','All-road','#146255','#f3aa5e','0.00','0.000','0.0000','Wide tanwall tyres and a sloping frame. Keeps your rider profile values.','British all-road touring','A sloping top tube and swept stays leave room for broad tyres on a forest green frame.','Rill Moor 31','31 mm rims with 42 mm tanwall tyres. A wider setup for long days on mixed roads.']
];
function illustration(id,bike){
 const [brand,model,,paint,accent]=bike;
 const aero=id===0,climb=id===1,wide=id===2;
 const rim=aero?11:climb?4:6,tyre=wide?6:4;
 const wheel=x=>{
  const lines=Array.from({length:wide?24:18},(_,k)=>`<path d="M0 0L4 -51" transform="rotate(${k*360/(wide?24:18)})"/>`).join('');
  return `<g transform="translate(${x} 124)">
   <circle r="56" stroke="#131b24" stroke-width="${tyre}"/>
   <circle r="${56-tyre*.46}" stroke="${wide?'#d39a63':'#56616a'}" stroke-width="${wide?3:.9}"/>
   <g stroke="#2d3943" stroke-width=".65">${lines}</g>
   <circle r="${55-tyre*.62-rim*.5}" stroke="#202936" stroke-width="${rim}"/>
   <circle r="${55-tyre*.62-rim*.5}" stroke="${aero?accent:'#a6b0af'}" stroke-width="1.3" stroke-dasharray="12 3 3 130"/>
   <circle r="12" stroke="#718182" stroke-width="2" stroke-dasharray="2.2 .65"/>
   <circle r="7.5" stroke="#879896" stroke-width="6" stroke-dasharray="3 5"/>
   <circle r="3.8" fill="#1d2430"/></g>`;
 };
 const seat=wide?70:58,stay=aero?84:seat;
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
 <path d="M222 38L247 35L266 40Q274 55 260 60L249 62" stroke="#17212d" stroke-width="5"/>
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
 const key='forge.bike.v1';
 let id=2;
 try{const value=localStorage.getItem(key);if(/^[012]$/.test(value))id=Number(value)}catch{}
 window.forgeBike=()=>id;
 const launch=document.getElementById('launch');
 if(!launch)return;
 const panel=document.createElement('div');
 panel.id='forgeGarage';
 panel.innerHTML=`<div class="fgHead"><strong>Bike garage</strong><small>Equipped</small></div>
 <div class="fgArt"></div>
 <div class="fgTabs" role="group" aria-label="Equip a virtual bike">
 ${bikes.map(([name,model,kind],i)=>`<button type="button" aria-label="Equip ${name} ${model}" data-index="${i}">${name}<span>${kind}</span></button>`).join('')}
 </div><div class="fgStatus" aria-live="polite"></div>
 <details><summary>Compare bikes</summary><p>Changes from your rider profile. A smaller CdA reduces air drag. A smaller Crr reduces rolling resistance.</p>
 <table><thead><tr><th>Bike</th><th>kg</th><th>CdA m²</th><th>Crr</th></tr></thead>
 <tbody>${bikes.map(b=>`<tr><th scope="row">${b[0]}</th>${b.slice(5,8).map(v=>'<td>'+v+'</td>').join('')}</tr>`).join('')}</tbody></table>
 <button type="button" id="bikeTrial">Compare on this route</button><div id="trialResult" role="status"></div>
 <p>Original fictional designs. Stats apply to the complete bike. Simulation only. Your profile and trainer settings stay unchanged.</p></details>`;
 launch.prepend(panel);
 const buttons=panel.querySelectorAll('button[data-index]');
 const draw=()=>{
  const b=bikes[id];
  panel.querySelector('.fgArt').innerHTML=illustration(id,b);
  panel.querySelector('.fgStatus').innerHTML=`<strong>${b[0]} ${b[1]}</strong><p>${b[8]}</p><div class="fgOrigin">Inspired by ${b[9]}</div><p>${b[10]}</p><p><b>${b[11]}</b> &middot; ${b[12]}</p>`;
  buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===id)));
  panel.querySelectorAll('tbody tr').forEach((row,i)=>row.classList.toggle('fgChosen',i===id));
 };
 buttons.forEach((btn,i)=>btn.onclick=()=>{
  if(inRide||id===i)return;
  id=i;
  try{localStorage.setItem(key,String(i))}catch{}
  draw();
  preview();
 });
 const trial=panel.querySelector('#bikeTrial');
 window.clearForgeTrial=()=>panel.querySelector('#trialResult').replaceChildren();
 trial.onclick=()=>{
  if(inRide)return;
  const watts=Math.max(45,Math.min(650,Math.round(rider.ftp*.7)));
  const times=bikes.map((b,forgeModel)=>[b[0],Pacing.simulate(route,{...rider,forgeModel},watts)?.seconds]).filter(v=>Number.isFinite(v[1])).sort((a,b)=>a[1]-b[1]);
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
`);
};
module.exports.bikes=bikes;
module.exports.illustration=illustration;
