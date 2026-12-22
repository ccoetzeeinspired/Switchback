function makeBreeze(){
 const rad=Math.PI/180;
 let config=null;
 function set(input){
  if(!input)return config=null;
  if(!(Number.isFinite(input.speed)&&input.speed>=0&&input.speed<=60&&Number.isFinite(input.from)))throw Error('Wind outside model');
  return config=Object.freeze({speed:input.speed,from:(input.from%360+360)%360});
 }
 function offset(x){return x>180?x-360:x< -180?x+360:x}
 function point(a,t){
  const p=a.coords,i=Math.min(p.length-2,Math.floor(t)),q=p[i],r=p[i+1];
  return [q[0]+(r[0]-q[0])*(t-i),q[1]+offset(r[1]-q[1])*(t-i)];
 }
 // Interpolate a 24 m tangent. Widen only if both samples coincide.
 function heading(a,d){
  if(!(a?.coords?.length>=2&&a.len>0))return 0;
  const s=(a.coords.length-1)/a.len;
  d=Math.max(0,Math.min(a.len,d));
  for(const span of [12,40,120]){
   const p=point(a,Math.max(0,d-span)*s);
   const q=point(a,Math.min(a.len,d+span)*s);
   const x=offset(q[1]-p[1])*Math.cos((p[0]+q[0])*rad/2);
   const y=q[0]-p[0];
   if(Math.abs(x)+Math.abs(y)>1e-10)return (Math.atan2(x,y)/rad+360)%360;
  }
  if(d>0&&d<a.len){const p=point(a,d*s),q=point(a,Math.min(a.len,d+24)*s);return (Math.atan2(offset(q[1]-p[1])*Math.cos(p[0]*rad),q[0]-p[0])/rad+360)%360;}
  return 0;
 }
 function sample(track,d,c=config){
  const bearing=heading(track,d),angle=((c?.from||0)-bearing)*rad;
  return {bearing,head:(c?.speed||0)*Math.cos(angle),cross:(c?.speed||0)*Math.sin(angle)};
 }
 function force(tunnel,r,model,y,x){
  const angle=Math.min(20,Math.atan2(Math.abs(x),Math.abs(y))/rad);
  return .6125*tunnel.area(r,model,angle)*y*Math.hypot(y,x);
 }
 return {set,get:()=>config,heading,sample,force};
}
if(typeof module!=='undefined')module.exports=makeBreeze;
