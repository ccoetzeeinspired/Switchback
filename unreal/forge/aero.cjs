function tunnel(sections){
 function parts(id,yaw){
  const x=Math.max(0,Math.min(20,yaw))/5,i=Math.min(3,Math.floor(x));
  const scale=(k,budget)=>{
   const curve=sections[id][k];
   return budget*(curve[i]+(curve[i+1]-curve[i])*(x-i))/sections[2][k][0];
  };
  const frame=scale(0,.030),wheels=scale(1,.020);
  return {frame,wheels,delta:frame+wheels-.05};
 }
 const offsets=[0,1,2].map(i=>parts(i,0).delta);
 function area(r,id,yaw=0){
  const base=({Upright:.48,Hoods:.34,Drops:.29,Aero:.235}[r.position]||.34)*
     (r.height/175)**1.25*(r.weight/75)**.35;
  return base+(yaw?parts(id,yaw).delta:offsets[id]||0);
 }
 function test(id,kmh,yaw,r){
  const v=kmh/3.6,total=area(r,id,yaw),force=.6125*total*v*v;
  return {...parts(id,yaw),area:total,force,watts:force*v};
 }
 return {area,test,offsets};
}
module.exports=tunnel;
