// Embedded in Race.advance. Orders are intentions only. Race retains control
// of reserve accounting, draft, lane safety and all movement.
module.exports = function team(s,pack,d,physics,announce){
  const teams=['Jetstream','Altura','Jetstream','Altura','Wildfire','Meridian','Wildfire','Meridian'];
  const traits=['Closer','Mountain ace','Leadout pilot','Opportunist','Diesel climber','Finisher','Raider','Pacemaker'];
  for(const b of s.field){
    b.team=teams[b.id];
    b.trait=traits[b.id];
    b.order=null;
  }
  const t=s.clock, road=s.route;
  if(s.pelotonOff||!pack.length||t<7)return;
  const state=s.teamState??={call:-Infinity,pursuit:-Infinity,rotations:[]};
  const energy=b=>b.reserve/b.capacity;
  const sprint=b=>Math.min(b.role==='Sprinter'?230:175,road.len*(b.role==='Sprinter'?.17:.12));
  const active=b=>b.surgeUntil>t||road.len-b.x<=sprint(b)||
    (s.move?.chaser===b&&s.move.rider.x>b.x+2.8);
  const free=b=>!b.order&&!active(b)&&!(b.v>11&&physics.grade(road,b.d)<-4.5);
  const order=(b,action,intensity,leader)=>{
    b.order={action,intensity};
    if(leader&&leader.x>b.x)b.order.wheel=leader.id;
  };
  const call=(type,b,gap)=>{
    if(t-state.call<7)return;
    if(type==='leadout'||type==='train'){
      if(state[type])return;
      state[type]=true;
    }else{
      const last=state[type]??-Infinity;
      if(t-last<(type==='relay'?28:49))return;
      state[type]=t;
    }
    state.call=t;
    announce(s,type,b,Math.max(0,gap));
  };

  // The leadout starts a little earlier on flatter finishes. The rider on
  // the wheel can still sprint independently if the pilot runs out of energy.
  for(const finisher of pack){
    if(finisher.role!=='Sprinter'||!free(finisher)||energy(finisher)<.09)continue;
    const pilot=pack.find(p=>p!==finisher&&p.team===finisher.team);
    if(!pilot||!free(pilot)||energy(pilot)<.16)continue;
    const gap=pilot.x-finisher.x;
    const distance=road.len-finisher.x-sprint(finisher);
    const uphill=physics.grade(road,finisher.d)>3;
    const lead=Math.min(road.len*.24,uphill?120:finisher.id===5?210:175);
    if(distance>lead*1.8||gap< -14||gap>13)continue;
    if(gap<1.8){
      order(pilot,'Train',1.32+.14*energy(pilot));
      order(finisher,'Shelter',.94);
      call('train',pilot,Math.abs(gap));
    }else{
      const go=distance<=lead;
      const effort=go?1.28+.37*energy(pilot):1.13;
      order(pilot,go?'Leadout':'Train',gap>6?1.02:effort);
      order(finisher,'Shelter',Math.min(1.57,(go?1.15:.88)+.064*(gap-3)),pilot);
      call(go?'leadout':'train',pilot,gap);
    }
  }

  // A break needs daylight to the next rider, including the person riding.
  // Keep rotation slots stable as riders trade positions on the road.
  let split=0;
  for(let i=1;i<=Math.min(4,pack.length);i++){
    const tail=pack[i-1].x,behind=Math.max(d,pack[i]?.x??-Infinity);
    if(tail-behind>10){split=i;break}
    if(tail<=d||i===pack.length||tail-pack[i].x>10)break;
  }
  const lead=pack[0];
  if(split&&road.len-lead.x>sprint(lead)+65){
    const front=pack.slice(0,split),bunch=pack.slice(split);
    const gap=front.at(-1).x-Math.max(d,bunch[0]?.x??-Infinity);
    const riders=front.map(p=>p.id).sort((a,b)=>a-b);
    const key=riders.join(',');
    if(state.group!==key){
      state.group=key;
      state.rotations=riders;
      state.turn=t;
    }
    if(split>1){
      if(t-state.turn>=13){
        state.rotations.push(state.rotations.shift());
        state.turn=t;
      }
      const puller=state.rotations.map(id=>front.find(b=>b.id===id))
        .find(b=>energy(b)>.2&&free(b)&&b.role!=='Sprinter');
      if(puller){
        const slope=physics.grade(road,puller.d);
        const pull=puller.id===4&&slope>2?1.29:puller.id===6?1.24:1.16;
        order(puller,'Pull',pull+(lead.x-puller.x>3?.16:0));
        for(const b of front)if(free(b)){
          const delta=puller.x-b.x;
          order(b,'Relay',delta<0?.88:Math.min(1.19,.93+.045*delta),puller);
        }
        call('relay',puller,gap);
      }
    }
    // A team with a rider in the break never spends energy bringing it back.
    const rivals=bunch.filter(b=>!front.some(p=>p.team===b.team)&&free(b)&&
      b.role!=='Sprinter'&&energy(b)>.26&&lead.x-b.x<95);
    if(rivals.length&&gap<75){
      const current=rivals.find(b=>b.id===state.worker);
      if(!current||t>=state.until){
        const score=b=>energy(b)+(b.role==='Rouleur'?.21:0)+
          (b.id===3||b.id===1&&physics.grade(road,b.d)>2?.12:0)-
          (b.id===state.worker?.32:0)-.019*(bunch[0].x-b.x);
        state.worker=rivals.sort((a,b)=>score(b)-score(a)||a.id-b.id)[0].id;
        state.until=t+17;
      }
      const worker=rivals.find(b=>b.id===state.worker);
      order(worker,'Pursuit',1.13+.17*energy(worker)+Math.min(.12,gap*.003));
      call('pursuit',worker,gap);
    }
  }else state.group=null;
  for(const b of pack)if(free(b)&&energy(b)<.13){
    const target=pack.find(p=>p.x>b.x&&p.x-b.x<6&&p.team===b.team);
    order(b,'Recover',.82+.55*energy(b),target);
  }
};
