;(()=>{
 const cape=book.find(a=>a.cape&&a.len>100000&&!a.reverse);
 if(!cape||!$('horizon'))return;
 const length=cape.len,stations=cape.heights.length-1,step=length/stations;
 // Store exact progress in metres on the ride itself so removing a log entry
 // also removes its contribution. Reject unrelated GPS tracks inside the region.
 window.summitSpan=(a,d)=>{
  if(!a?.cape||!a.coords||!Number.isFinite(d)||d<=0)return null;
  const from=(a.startKm||0)*1000,end=from+a.len;
  if(from<0||end>length+1||!(a.len>0))return null;
  for(const f of [0,.5,1]){
   const p=a.coords[Math.round(f*(a.coords.length-1))];
   const q=cape.coords[Math.round((from+(a.reverse?1-f:f)*a.len)/step)];
   if(!p||!q||!(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])<.00045))return null;
  }
  const m=Math.min(d,a.len);
  return a.reverse?[end-m,end]:[from,from+m];
 };
 function totals(rows,mode){
  const ranges=rows.filter(r=>r.mode===mode).map(r=>r.tourSpan)
   .filter(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>=0&&v[0]<v[1]&&v[1]<=length+1)
   .sort((a,b)=>a[0]-b[0]);
  const covered=[],gaps=[];
  let cursor=0;
  for(const [a,b] of ranges){
   if(a>cursor+.01)gaps.push([cursor,a]);
   if(covered.length&&a<=cursor+.01)covered.at(-1)[1]=Math.max(cursor,b);
   else covered.push([a,b]);
   cursor=Math.max(cursor,b);
  }
  if(cursor<length-.01)gaps.push([cursor,length]);
  return {covered,gaps,done:length-gaps.reduce((sum,[a,b])=>sum+b-a,0)};
 }
 const panel=document.createElement('details');
 panel.id='sbTour';
 panel.innerHTML=`<summary>Cape Tour · <span id="sbTotal"></span></summary>
 <div class="sbTourBody">
 <div class="sbFlex"><label>Ride log<select id="sbKind"><option>KICKR</option><option>Demo</option></select></label>
 <label>Next ride<select id="sbLimit"><option value="5">5 km</option><option value="10" selected>10 km</option><option value="20">20 km</option><option value="110">To next gap end</option></select></label></div>
 <svg id="sbTrace" viewBox="0 0 800 106" role="img" aria-label="Cape elevation with coverage"></svg>
 <div class="sbFlex"><span>● Completed</span><span>● Up next</span></div>
 <p id="sbLeg"></p><button type="button" id="sbContinue">Load next section</button>
 <p>Saved Cape rides count in either direction. Repeated kilometres count once. Short gaps include some overlap to match the route samples.</p></div>`;
 $('horizon').after(panel);
 const path=cape.heights.map((z,i)=>[800*i/stations,z]).filter((_,i)=>i%5===0||i===stations);
 const max=Math.max(...cape.heights,1);
 const shape='M0 102 '+path.map(([x,z])=>'L'+x.toFixed(1)+' '+(98-92*Math.max(0,z)/max).toFixed(1)).join(' ')+' L800 102Z';
 const km=n=>(n/1000).toFixed(2);
 const baseCut=window.atlasCut;
 let pending=null,leg=null;
 window.atlasCut=()=>{
  if(!pending)return baseCut();
  $('begin').value=pending[0]/1000;$('end').value=pending[1]/1000;cut();
 };
 function draw(){
  const mode=$('sbKind').value;
  const {covered,gaps,done}=totals(historyList,mode);
  $('sbTotal').textContent=km(done)+' of '+km(length)+' km · '+mode;
  leg=null;
  if(gaps.length){
   const [start,end]=gaps[0];
   let i=Math.max(0,Math.min(stations-2,Math.floor(start/step+1e-6)));
   const j=Math.min(stations,Math.max(i+2,Math.ceil(Math.min(end,start+1000*Number($('sbLimit').value))/step-1e-6)));
   leg=[i*step,j*step];
   let up=0;
   for(let k=i+1;k<=j;k++)up+=Math.max(0,cape.heights[k]-cape.heights[k-1]);
   $('sbLeg').textContent='Km '+km(leg[0])+' – '+km(leg[1])+' · '+Math.round(up)+' m climbing · '+km(length-done)+' km left on tour';
  }else $('sbLeg').textContent='Cape Tour complete. Every section is in your '+mode+' log.';
  $('sbContinue').hidden=!leg;
  const band=([a,b],tone)=>'<rect x="'+800*a/length+'" width="'+Math.max(.5,800*(b-a)/length)+'" height="106" fill="'+tone+'"/>';
  $('sbTrace').innerHTML='<defs><clipPath id="sbClip"><path d="'+shape+'"/></clipPath></defs><g clip-path="url(#sbClip)">'+band([0,length],'#cad9ce')+covered.map(v=>band(v,'#117667')).join('')+(leg?band(leg,'#ff793b'):'')+'</g>';
 }
 $('sbContinue').onclick=()=>{
  draw();
  if(!leg||inRide)return;
  pending=leg;
  try{$('hSelect').click();$('atStats').textContent='Cape Tour loaded · Km '+km(leg[0])+' – '+km(leg[1]);$('hSelect').textContent='Load showcase'}
  finally{pending=null}
 };
 $('sbKind').onchange=$('sbLimit').onchange=panel.ontoggle=draw;
 let stamp;
 function sync(){
  const next=historyList.length+'-'+historyList[0]?.started;
  if(stamp!==next){stamp=next;draw()}
 }
 sync();setInterval(sync,1200);
})();
