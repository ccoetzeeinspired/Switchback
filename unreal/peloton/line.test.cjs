const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),line=require('./line.js');
const temp=__dirname+'/../../out/tempest-client/assets/';
const state={clock:40,route:{len:2000,coords:[[0,0],[.009,0],[0,0]],heights:[0,0,0]}};
const bike=(id,x,lane)=>({id,x,d:x,lane,v:10,finish:null,passUntil:0,action:'Tempo'});
function select(b,others,cross,target=b.lane){
 const physics={Breeze:{get:()=>cross!=null,sample:()=>({cross})}};
 const slip=(a,d,gap,lateral)=>.2*Math.exp(-.42*(lateral-cross*.02)**2-gap/5);
 return line(state,b,[b,...others],100,target,physics,slip);
}
test('neutral field returns home and clears transient state except for assigned wheel zero',()=>{
 const b=bike(1,100,-2.92),p=bike(0,104,-2.6);
 b.follow=3;b.echelon=true;
 assert.equal(select(b,[p],null,-2.49),-2.49);
 assert.equal(b.follow,null);assert.equal(b.echelon,false);
 b.order={wheel:0};
 assert.equal(select(b,[p],null),p.lane);
 assert.equal(b.follow,0);assert.equal(b.echelon,false);
 p.finish=2;
 assert.equal(select(b,[p],null),b.lane);
 assert.equal(b.follow,null);
});
test('crosswind reverses the stagger and respects wheel priority',()=>{
 const b=bike(1,100,-2.92),p=bike(0,104,-2.92),q=bike(3,107,-2.75);
 assert.ok(select(b,[p,q],20)<p.lane);assert.equal(b.echelon,true);
 assert.ok(select(b,[p,q],-20)>p.lane);assert.equal(b.echelon,true);
 b.order={wheel:3};select(b,[p,q],20);assert.equal(b.follow,3);
 q.x=115;select(b,[p,q],20);assert.equal(b.follow,0);
});
test('no merge across a nearby bicycle or the player and no interference with passing',()=>{
 const b=bike(1,100,-.72),p=bike(0,104,.1),neighbour=bike(2,102,.1);
 b.order={wheel:0};
 assert.ok(select(b,[p,neighbour],-40)<=neighbour.lane-.74);
 for(const x of [-3.43,-2.49,-.77,.23])for(const c of [-60,0,60]){
  b.lane=x;
  const result=select(b,[p],c);
  assert.ok(result>=-3.45&&result<=.25);
  assert.ok(x< -1.58?result<=-2.32:result>=-.84-1e-10);
 }
 b.lane=-.77;b.passUntil=43;
 assert.equal(select(b,[p],60,.16),.16);assert.equal(b.follow,null);
 b.passUntil=0;b.action='Sprint';assert.equal(select(b,[p],60,.16),.16);
});
test('serialized decision runs with the real Tempest wake through a U-turn',
 {skip:!fs.existsSync(temp+'race.js')},()=>{
 const physics=require(temp+'engine.js'),race=require(temp+'race.js');
 const browser=new Function('Breeze','return ('+line.toString()+')')(physics.Breeze);
 try{
  physics.Breeze.set({speed:20,from:90});
  for(const x of [100,1500]){
   const b=bike(1,x,-2.9),p=bike(0,x+3,-2.9);
   const goal=browser(state,b,[p,b],x,b.lane,{},race.windSlip);
   assert.ok(x===100?goal<p.lane:goal>p.lane);
   assert.ok(b.echelon);
   assert.ok(race.windSlip(state.route,x,3,p.lane-goal,10)>race.windSlip(state.route,x,3,0,10));
  }
 }finally{physics.Breeze.set(null)}
});
