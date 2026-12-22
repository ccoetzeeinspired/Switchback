function tunnel({sections,bars}){
 const valid=k=>Number.isInteger(k)&&k>=0&&k<27;
 const codes=Array.from({length:27},(_,i)=>i);
 const ids=k=>[k%3,Math.floor(k/3)%3,Math.floor(k/9)];
 function parts(k,yaw=0){
  const [f,w,b]=ids(valid(k)?k:26);
  const x=Math.max(0,Math.min(20,yaw))/5,i=Math.min(3,Math.floor(x));
  const scale=(curve,ref,budget)=>budget*(curve[i]+(curve[i+1]-curve[i])*(x-i))/ref;
  const frame=scale(sections[f][0],sections[2][0][0],.025);
  const wheels=scale(sections[w][1],sections[2][1][0],.020);
  const bar=scale(bars[b],bars[2][0],.005);
  const delta=frame+wheels+bar-.05;
  return {frame,wheels,bar,delta:Math.abs(delta)<1e-10?0:delta};
 }
 const specs=codes.map(k=>{
  const [f,w,b]=ids(k);
  const mass=[.32,-.62,0][f]+[.24,-.29,0][w]+[.09,-.09,0][b];
  return Object.freeze({...parts(k),mass,crr:w===2?0:.0001});
 });
 const spec=k=>specs[valid(k)?k:26];
 function area(r,k,yaw=0){
  const base=({Upright:.48,Hoods:.34,Drops:.29,Aero:.235}[r.position]||.34)*
     (r.height/175)**1.25*(r.weight/75)**.35;
  return base+(yaw?parts(k,yaw):spec(k)).delta;
 }
 function test(k,kmh,yaw,r){
  const v=kmh/3.6,total=area(r,k,yaw),force=.6125*total*v*v;
  return {...parts(k,yaw),area:total,force,watts:force*v};
 }
 const label=k=>ids(k).map((i,j)=>[['Slipstream','Feather','Traverse'],['Jet 74','Aria 33','Moor 31'],['Jet Wing','Aria Compact','Moor Flare']][j][i]).join(' / ');
 return {area,test,spec,codes,ids,label,valid};
}
module.exports=tunnel;
