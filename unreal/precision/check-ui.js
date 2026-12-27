function startResponse(){
 if(inRide)return;
 const note=$('responseNote');
 if(!connected||!native?.target||performance.now()-lastData>2000){
  note.textContent='Pair the KICKR and pedal until watts are live.';return;
 }
 try{
  const response=new ResponseCheck(+$('stepLow').value,+$('stepHigh').value,rider.cap);
  note.textContent='';
  testRoute={...makeRoute('ERG response','Coast',10000,[0,0,0,0]),segment:10000,response};
 }catch(e){note.textContent=e.message;return}
 startRide();
 if(!inRide)testRoute=null;
}
function responseDisplay(check,i){
 const remaining=Math.ceil(Math.max(0,(i+1)*20-elapsed));
 $('title').textContent='ERG response · '+(i+1)+'/5';
 $('details').textContent=remaining+' s left · Keep cadence steady';
 $('trim').textContent='Fixed ERG';
 stats(['Remaining',Math.ceil(100-elapsed)+' s'],['Next',i===4?'Finish':check.levels[i+1]+' W'],['Cadence',rpmNow()+' rpm']);
}
function responseHistory(card,r){
 const summary=r.precision?.response;
 if(!summary)return;
 const info=add('details',card);
 add('summary',info,'ERG response · '+summary.packets+' power readings');
 const time=ms=>(ms/1000).toFixed(2)+' s';
 const good=summary.steps.filter(s=>!s.reason);
 if(!r.complete)add('p',info,'Test ended early.');
 if(!good.length)add('p',info,'No reliable steps. Pedal steadily throughout each block and check the Bluetooth signal.');
 for(const up of [true,false]){
  const samples=good.filter(s=>(s.to>s.from)===up&&s.settled!==null);
  if(samples.length>=2)add('p',info,(up?'Rising':'Falling')+' · mean settling time '+time(samples.reduce((n,s)=>n+s.settled,0)/samples.length));
 }
 for(const s of summary.steps){
  add('b',info,s.from+' → '+s.to+' W');
  if(s.reason){add('p',info,s.reason);continue}
  add('p',info,(s.settled==null?'No sustained match in 15 s':'Settled in '+time(s.settled))+
   ' · '+s.ack+' ms to confirmation · '+s.over+' W beyond target · '+s.bias+' W late bias · '+s.rpm+' rpm baseline');
 }
 add('p',info,'Times start at the app request. Settled means the first reading within 5 W or 5% of target, whichever is larger, held for 3 s. Late bias averages readings from 10 to 15 s. Trainer smoothing and your pedalling affect both.');
 const button=add('button',info,'Export response CSV');
 button.onclick=async()=>{
  const data=await samples('get','response-'+r.started).catch(()=>null);
  if(!data){button.textContent='Raw trace unavailable';return}
  if(native?.saveActivity)native.saveActivity(data);
  else {
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));
   a.download='Response-'+r.started+'.csv';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
 };
}
