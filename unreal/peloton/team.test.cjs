const test=require('node:test'),assert=require('node:assert/strict');
const team=require('./team.js');
const roles=['Sprinter','Climber','Rouleur','Attacker','Climber','Sprinter','Attacker','Rouleur'];
function scenario(positions){
 const field=positions.map((x,id)=>({id,x,d:x,v:9,lane:-1.2,role:roles[id],reserve:62,capacity:62,surgeUntil:0}));
 const s={clock:20,field,route:{len:2000},events:[]};
 const pack=field.slice().sort((a,b)=>b.x-a.x);
 const tick=(time=20,player=0)=>{
  s.clock=time;
  team(s,pack,player,{grade:()=>0},(s,type,b,gap)=>s.events.push({time,type,id:b.id,gap}));
 };
 return {field,s,tick};
}
test('team pairs, wheel, launch and sprint handoff are deterministic',()=>{
 const {field,s,tick}=scenario([1650,1600,1653,1599,1600,1646,1599,1649]);
 tick();
 assert.equal(new Set(field.map(b=>b.team)).size,4);
 assert.equal(new Set(field.map(b=>b.trait)).size,8);
 for(const [a,b] of [[0,2],[5,7]]){
  assert.equal(field[a].team,field[b].team);
  assert.equal(field[a].order.wheel,b);
  assert.equal(field[b].order.action,'Leadout');
 }
 field[0].x=1800;field[2].x=1803;
 tick(21);
 assert.equal(field[0].order,null);
 assert.equal(field[2].order,null);
 assert.equal(s.events.filter(e=>e.type==='leadout').length,1);
});
test('break exchanges pulls without making teammates chase each other',()=>{
 const {field,s,tick}=scenario([550,551,552,580,550,550,577,549]);
 tick(20,550);
 assert.equal(field[3].order.action,'Pull');
 assert.equal(field[6].order.wheel,3);
 assert.ok([2,7].some(i=>field[i].order?.action==='Pursuit'));
 assert.equal(field[1].order,null);assert.equal(field[4].order,null);
 tick(34,550);
 assert.equal(field[6].order.action,'Pull');
 for(let t=35;t<130;t+=.1)tick(t,550);
 for(let i=1;i<s.events.length;i++)assert.ok(s.events[i].time-s.events[i-1].time>=7);
 assert.ok(s.events.some(e=>e.type==='relay'));
 assert.ok(s.events.some(e=>e.type==='pursuit'));
 tick(140,581);
 assert.ok(field.every(b=>b.order===null));
});
test('tired riders, active attacks, disabled teams and lane invariance',()=>{
 const {field,s,tick}=scenario([600,601,602,650,600,603,604,605]);
 field[3].surgeUntil=35;
 field[2].reserve=1;
 tick(20,602);
 assert.equal(field[3].order,null);
 assert.equal(field[2].order.action,'Recover');
 assert.equal(field[7].order.action,'Pursuit');
 assert.ok(field.every(b=>b.lane===-1.2));
 s.pelotonOff=true;
 tick(21);
 assert.ok(field.every(b=>b.order===null));
});
