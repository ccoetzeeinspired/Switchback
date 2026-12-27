// SI units. Positive midpoint root balances wheel work against drag and gravity.
const RoadPhysics=(()=>{
 function density(z,t,h){
  const vap=611.2*Math.exp(17.67*t/(243.5+t))*h/100
  return (101325*(1-2.25577e-5*z)**5.25588-.378*vap)/(287.05*(273.15+t))
 }
 function speed(v,p,m,road,h,cap=2.5){
  let mid=v
  for(let i=0;i<3;i++){
   const coast=v-road.force(mid)*h/(2*m)
   mid=(coast+Math.sqrt(coast*coast+2*p*h/m))*.5
  }
  return Math.max(0,Math.min(v+cap*h,2*mid-v))
 }
 return {density,speed}
})()
if(typeof module!=='undefined')module.exports=RoadPhysics
