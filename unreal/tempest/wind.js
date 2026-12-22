function makeBreeze(){
 const rad=Math.PI/180;
 let config=null;
 function set(input){
  if(!input)return config=null;
  if(!(Number.isFinite(input.speed)&&input.speed>=0&&input.speed<=60&&Number.isFinite(input.from)))throw Error('Wind outside model');
  const {storm=false,strength=70,seed=1}=input;
  if(typeof storm!=='boolean'||!Number.isFinite(strength)||strength<0||strength>100||
     !Number.isInteger(seed)||seed<1||seed>9999)throw Error('Storm outside model');
  return config=Object.freeze({speed:input.speed,from:wrap(input.from),storm,strength,seed});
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
 function wrap(angle){return (angle%360+360)%360}
 function ramp(x){
  if(x<=0)return 0;
  if(x>=1)return 1;
  return x*x*(3-2*x);
 }
 // Indexed noise keeps the same air at a given station for every rider,
 // even when the route is sampled out of order by the finish-time solver.
 function knot(seed,index,channel){
  let bits=Math.imul(index,0x9e3779b1)^Math.imul(seed,0x85ebca6b)^channel;
  bits=Math.imul(bits^(bits>>>16),0x7feb352d);
  bits=Math.imul(bits^(bits>>>15),0x846ca68b);
  return ((bits^(bits>>>16))>>>0)/4294967296;
 }
 function noise(seed,x,channel){
  const i=Math.floor(x),a=knot(seed,i,channel);
  return a+(knot(seed,i+1,channel)-a)*ramp(x-i);
 }
 function sample(track,d,c=config){
  const station=Math.max(0,Math.min(track?.len>0?track.len:Infinity,Number.isFinite(d)?d:0));
  const bearing=heading(track,station);
  let speed=c?.speed||0,from=wrap(c?.from||0),rain=0,wet=0,gust=0;
  if(c?.storm && c.strength!==0){
   const seed=c.seed??1,amount=(c.strength??70)/100;
   // A seeded spatial wavelength puts the start in a rain band. Its
   // full-intensity core spans at least 200 m in each direction.
   const span=1450+900*knot(seed,0,1);
   const band=Math.floor(station/span+.5);
   const position=station-span*band;
   const core=205+100*knot(seed,band,2);
   const height=amount*(.78+.22*knot(seed,band,3));
   const edge=Math.abs(position)-core;
   const density=.82+.18*noise(seed,station/87,4);
   rain=height*density*(1-ramp(edge/205));
   // Wet asphalt extends beyond the shower in the direction of travel.
   // This is a spatial estimate, not state accumulated per physics tick.
   wet=height*(1-ramp(edge/(position>0?405:205)));
   const pulse=noise(seed,station/73,5)*.72+noise(seed,station/29,6)*.28;
   gust=Math.min(60-speed,amount*(4+13*pulse)*(.4+.6*rain));
   speed+=gust;
   from=wrap(from+amount*(30*(noise(seed,station/226,7)-.5)+9*(noise(seed,station/59,8)-.5)));
  }
  const angle=(from-bearing)*rad;
  return {bearing,head:speed*Math.cos(angle),cross:speed*Math.sin(angle),
          speed,from,rain,wet,gust,crr:.0012*wet};
 }
 function force(tunnel,r,model,y,x){
  const angle=Math.min(20,Math.atan2(Math.abs(x),Math.abs(y))/rad);
  return .6125*tunnel.area(r,model,angle)*y*Math.hypot(y,x);
 }
 return {set,get:()=>config,heading,sample,force};
}
if(typeof module!=='undefined')module.exports=makeBreeze;
