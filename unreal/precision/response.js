// Relative times are in milliseconds on the phone clock. Only live BLE watts
// enter the trace. No interpolation across gaps and no corrections to watts.
class ResponseCheck {
 constructor(low,high,cap){
  if(![low,high,cap].every(Number.isFinite)||!Number.isInteger(low)||!Number.isInteger(high)||
     low<50||high>Math.min(150,cap)||high-low<20||high-low>40)
   throw Error('Choose whole watts starting at 50 W or above. Increase by 20–40 W within your cap and 150 W.');
  this.levels=[low,high,low,high,low];
  this.steps=[];this.trace=[];this.epoch=0;
 }
 interrupt(){this.epoch++}
 request(now,w){
  if(this.steps.length===0)this.zero=now;
  const last=this.steps[this.steps.length-1];
  if(last&&last.w===w&&last.epoch===this.epoch)return;
  this.steps.push({at:now,w,epoch:this.epoch,ack:null});
 }
 confirm(now,w){
  const step=this.steps[this.steps.length-1];
  if(step&&step.w===w&&this.epoch===step.epoch&&step.ack==null&&now>=step.at)step.ack=now;
 }
 sample(at,w,c){
  const s=this.steps[this.steps.length-1];
  if(!s||at<s.at||s.epoch!==this.epoch||w<0||!Number.isFinite(w))return;
  if(this.trace.length>=5000){this.overflow=true;return}
  const prev=this.trace[this.trace.length-1];
  if(prev&&at<=prev.at)return;
  this.trace.push({at,w,c,step:this.steps.length-1});
 }
 csv(){
  const lines=['elapsed_ms,block,target_w,request_ms,confirmation_ms,ble_w,cadence_rpm'];
  for(const p of this.trace){
   const s=this.steps[p.step];
   lines.push([Math.round(p.at-this.zero),p.step+1,s.w,Math.round(s.at-this.zero),
    s.ack==null?'':Math.round(s.ack-this.zero),p.w,p.c??''].join(','));
  }
  return lines.join('\r\n');
 }
 result(i){
  const a=this.steps[i-1],b=this.steps[i],from=a.w,to=b.w;
  const skip=reason=>({from,to,reason});
  if(this.overflow)return skip('Trace full');
  if(a.epoch!==b.epoch||from===to)return skip('Interrupted');
  if(a.ack==null||b.ack==null||b.ack-b.at>2500||a.ack>b.at-5000)return skip('Missing or late confirmation');
  const before=this.trace.filter(p=>p.step===i-1&&p.at>=b.at-5000);
  const after=this.trace.filter(p=>p.step===i&&p.at<=b.at+15000);
  const all=before.concat(after);
  if(before.length<3||after.length<10||before[0].at>b.at-3500||after.at(-1).at<b.at+13500||
    all.some((p,j)=>j&&p.at-all[j-1].at>1500))return skip('Short or interrupted signal');
  const mean=(xs,k)=>xs.reduce((s,x)=>s+x[k],0)/xs.length;
  const rpm=mean(before,'c');
  if(all.some(p=>!Number.isFinite(p.c)||p.c<40||Math.abs(p.c-rpm)>7))return skip('Cadence varied or missing');
  const band=w=>Math.max(5,w*.05);
  if(Math.abs(mean(before,'w')-from)>band(from)||before.some(p=>Math.abs(p.w-from)>2*band(from)))
   return skip('Previous effort unstable');
  let start=null,settled=null,over=0;
  for(const p of after){
   over=Math.max(over,(p.w-to)*Math.sign(to-from));
   if(Math.abs(p.w-to)>band(to))start=null;
   else if(start==null)start=p.at;
   else if(settled==null&&p.at-start>=3000)settled=Math.round(start-b.at);
  }
  return {from,to,settled,over,ack:Math.round(b.ack-b.at),rpm:Math.round(rpm),
   bias:+(mean(after.filter(p=>p.at>=b.at+10000),'w')-to).toFixed(1)};
 }
 report(){
  const steps=this.steps.slice(1).map((_,j)=>this.result(j+1));
  return {steps,packets:this.trace.length,overflow:!!this.overflow};
 }
}
if(typeof module!=='undefined')module.exports=ResponseCheck;
