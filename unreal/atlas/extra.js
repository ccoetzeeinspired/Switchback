// The section selector feeds the existing showcase workflow, including its PC-video guard.
(() => {
 const panel=$('horizon'),course=book.find(a=>a.cape&&a.len>=81000&&!a.reverse);
 const heightOK=h=>Number.isInteger(h)&&h>=110&&h<=240;
 const massOK=w=>Number.isFinite(w)&&w>=25&&w<=220;
 window.atlasRider=()=>({
  height:heightOK(rider.height)?rider.height:175,
  weight:massOK(rider.weight)?rider.weight:75,
  kit:rider.kit
 });
 if(!panel||!course)return;
 const sections=[
  ['Chapman’s Peak · Preview',80,81],
  ['Cape Town · Start',0,10],
  ['Smitswinkel',43,51],
  ['Chapman’s Peak · Full climb',76,85],
  ['Suikerbossie',89,94],
  ['Atlantic coast · Finish',99,course.len/1000]
 ].filter(([,a,b])=>a<b&&b<=course.len/1000);
 panel.firstElementChild.remove();
 panel.insertAdjacentHTML('afterbegin',`
  <div class="atChoice"><label for="atSection">ATLAS &nbsp; / &nbsp; CAPE PENINSULA</label>
   <select id="atSection"></select>
   <p id="atStats" aria-live="polite"></p>
  </div>
  <svg id="atHill" aria-hidden="true" viewBox="0 0 220 50" preserveAspectRatio="none">
   <path fill="#edbc81"/><path fill="none" stroke="#984119" stroke-width="2" stroke-linejoin="round"/>
  </svg>`);
 const picker=$('atSection');
 sections.forEach(([name],i)=>picker.add(new Option(name,String(i))));
 const section=()=>sections[+picker.value]||sections[0];
 function draw(){
  const [,a,b]=section(),m=(course.heights.length-1)*1000/course.len;
  const z=course.heights.slice(Math.round(m*a),Math.round(m*b)+1);
  const low=Math.min(...z),scale=39/Math.max(1,Math.max(...z)-low);
  const climb=z.reduce((sum,h,i)=>i?sum+Math.max(0,h-z[i-1]):0,0);
  const line=z.map((h,i)=>(i?'L':'M')+(220*i/(z.length-1)).toFixed(1)+' '+(45-(h-low)*scale).toFixed(1)).join('');
  const [fill,stroke]=$('atHill').children;
  fill.setAttribute('d',line+'L220 50H0Z');stroke.setAttribute('d',line);
  $('atStats').textContent='Km '+a+'–'+Number(b.toFixed(2))+' · '+Number((b-a).toFixed(2))+' km · '+Math.round(climb)+' m climbing';
  $('hSelect').textContent='Load showcase';
 }
 picker.onchange=draw;draw();
 window.atlasCut=()=>{
  const [,a,b]=section();
  $('begin').value=a;$('end').value=b;cut();
 };
 panel.insertAdjacentHTML('beforeend',`
  <details id="atFit"><summary><i id="atSwatch"></i>Rider &amp; kit <span id="atCurrent"></span></summary>
   <div class="atInputs">
    <label>Height · cm<input id="atHeight" type="number" min="110" max="240" step="1" required></label>
    <label>Body · kg<input id="atWeight" type="number" min="25" max="220" step=".1" required></label>
    <label>Jersey &amp; frame<select id="atKit"></select></label>
    <button type="button" id="atApply">Save to Rider</button>
   </div>
   <p id="atNote" role="status">Saved dimensions also affect simulated speed. Trainer limits stay unchanged.</p>
  </details>`);
 const colours={orange:'#f46d25',cyan:'#22bfc8',lime:'#92be37',plum:'#a953c4',gold:'#ffca26',ice:'#fff'};
 for(const option of $('fieldkit').options)$('atKit').add(option.cloneNode(true));
 function sync(){
  const {height,weight,kit}=window.atlasRider();
  $('atHeight').value=height;$('atWeight').value=weight;$('atKit').value=kit;
  $('atCurrent').textContent=height+' cm · '+weight+' kg';
  $('atSwatch').style.background=colours[kit]||colours.orange;
 }
 $('atApply').onclick=()=>{
  if(inRide)return;
  for(const id of ['atHeight','atWeight'])if(!$(id).reportValidity())return;
  const patch={height:+$('atHeight').value,weight:+$('atWeight').value,kit:$('atKit').value};
  if(!heightOK(patch.height)||!massOK(patch.weight)||!Object.hasOwn(colours,patch.kit))return;
  try{localStorage.setItem('profile',JSON.stringify({...rider,...patch}))}
  catch{$('atNote').textContent='Profile could not be saved. Check available storage.';return}
  Object.assign(rider,patch);
  for(const [key,value] of Object.entries(patch))$('field'+key).value=value;
  sync();preview();
  $('atNote').textContent='Rider saved. Dimensions affect simulated speed. Trainer limits stay unchanged.';
 };
 $('rider').addEventListener('submit',()=>queueMicrotask(sync));
 sync();
})();
