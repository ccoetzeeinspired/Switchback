module.exports=function(source){
 const replace=(from,to)=>{
  if(!source.includes(from))throw Error('Race source changed at '+from);
  source=source.replace(from,()=>to);
 };
 const team=require('./team.js'),line=require('./line.js');
 replace('function advance(s,dt,d){','const teamPlan='+team.toString()+';\nconst lanePlan='+line.toString()+';\nfunction advance(s,dt,d){');
 replace('tactics(s,pack,d);','tactics(s,pack,d);\n    if(!s.pelotonOff)teamPlan(s,pack,d,physics,announce);');
 replace('p!==move.rider&&','p!==move.rider&&(s.pelotonOff||!p.team||p.team!==move.rider.team)&&');
 replace('const passing=attack||chase||burst;',`if(!s.pelotonOff&&b.order&&!burst&&!attack){
        b.action=b.order.action;
        intensity=b.order.intensity;
      }
      const passing=attack||chase||burst||['Leadout','Pursuit','Pull'].includes(b.action);`);
 replace('const target=home(b.id)+(outside?(b.id%2?.93:-.9):0)+drift;',`let target=home(b.id)+(outside?(b.id%2?.93:-.9):0)+drift;
      if(!s.pelotonOff)target=lanePlan(s,b,pack,d,target,physics,windSlip);`);
 replace('role: b.role,','role: b.role, team:b.team, trait:b.trait,');
 return source;
};
