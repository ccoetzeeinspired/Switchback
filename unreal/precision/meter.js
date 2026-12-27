// Active-time integrator. Samples apply forward, never to time already consumed.
class RideMeter {
 constructor(){this.queue=[];this.seconds=0;this.resetBin();this.packets=0;this.maxGap=0;this.late=0;this.holds=0;this.pauses=0;this.absolute=0;this.bias=0;this.steady=0;}
 resetBin(){this.j=0;this.turns=0;this.duration=0;this.ack=null;this.changed=false;}
 resume(now,w,rpm,stamp){
  this.queue.length=0;this.cursor=now;this.w=w;this.rpm=rpm;this.stamp=stamp;
  this.lastPacket=stamp;this.target=null;this.gap=false;
 }
 push(at,w,rpm){
  if(w<0&&rpm<0)return;
  if(w>=0&&at<this.cursor)this.late++;
  this.queue.push({at:Math.max(this.cursor,at,this.queue[this.queue.length-1]?.at??0),w,rpm});
  if(w>=0){
   this.packets++;
   if(at-this.lastPacket>2500)this.gap=true;
   if(this.lastPacket!==null)this.maxGap=Math.max(this.maxGap,at-this.lastPacket);
   this.lastPacket=at;
  }
 }
 // Advance to a monotonic millisecond timestamp. Split on notifications, second
 // boundaries and long frames. Whole-second bins survive a pause/resume.
 advance(end,emit){
  const until=t=>{
   while(t-this.cursor>1e-7){
    const start=this.cursor;
    const dt=Math.min((t-start)/1000,1-this.duration,.1);
    this.cursor+=dt*1000;
    if(!this.duration)this.ack=this.target;
    if(this.ack!==this.target)this.changed=true;
    this.j+=dt*this.w;this.turns+=dt*this.rpm;this.duration+=dt;
    this.holds+=Math.max(0,this.cursor-Math.max(start,this.stamp+1500))/1000;
    if(this.target!==null&&this.target<1000&&this.rpm>0){
     const stable=Math.max(0,Math.min(this.cursor,this.stamp+1500)-Math.max(start,this.since+5000))/1000;
     this.steady+=stable;this.bias+=(this.w-this.target)*stable;this.absolute+=Math.abs(this.w-this.target)*stable;
    }
    const full=this.duration>=1-1e-9;
    const row=full?this.partial():null;
    if(full){this.seconds++;this.resetBin()}
    emit(dt,this.w,row,this.seconds+this.duration);
   }
  };
  while(this.queue.length&&this.queue[0].at<=end){
   const p=this.queue.shift();until(p.at);
   if(p.w>=0){this.w=p.w;this.stamp=p.at}
   if(p.rpm>=0)this.rpm=p.rpm;
   if('target' in p&&this.target!==p.target){this.target=p.target;this.since=p.at}
  }
  until(end);
 }
 command(at,target){
  this.queue.push({at:Math.max(this.cursor,at),w:-1,rpm:-1,target});
 }
 partial(){
  return this.duration>1e-8?[this.seconds,Math.round(this.j/this.duration),Math.round(this.turns/this.duration),+this.duration.toFixed(6),this.changed?null:this.ack]:null;
 }
 report(){
  return {packets:this.packets,maxGap:Math.round(this.maxGap),late:this.late,
   holds:+this.holds.toFixed(2),pauses:this.pauses,steady:Math.floor(this.steady+1e-8),
   bias:this.steady?+(this.bias/this.steady).toFixed(1):null,
   mae:this.steady?+(this.absolute/this.steady).toFixed(1):null};
 }
}
function positiveGain(a,from,to){
 if(!(to>from)||!a.heights?.length||!(a.len>0))return 0;
 const h=a.heights,n=h.length-1,u=Math.max(0,from*n/a.len),v=Math.min(n,to*n/a.len);
 let gain=0;
 for(let i=Math.floor(u);i<v;i++)gain+=Math.max(0,h[i+1]-h[i])*(Math.min(i+1,v)-Math.max(i,u));
 return gain;
}
if(typeof module!=='undefined')module.exports={RideMeter,positiveGain};
