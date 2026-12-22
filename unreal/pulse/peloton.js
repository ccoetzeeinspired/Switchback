  // Two pacelines, each with an outside passing lane. Leave the user's centre clear.
  function home(i){ return i%2 ? -.77 : -2.49; }
  const byRoad=(a,b)=>b.x-a.x||a.id-b.id;
  function announce(s,type,b,gap=0){
    s.events.push({seq:++s.sequence,type,id:b.id,name:b.name,time:s.clock,
      metres:b.d,gap:Math.round(Math.max(0,gap)*10)/10});
    if(s.events.length>24)s.events.shift();
  }
  function tactics(s,pack,d){
    const t=s.clock, lead=pack[0], second=pack[1], remaining=s.route.len-lead.x;
    const gap=lead.x-Math.max(d,second?.x??d);
    const finishZone=Math.min(230,s.route.len*.17);
    if(s.escape && (s.escape!==lead || gap<3)){
      if(s.escape.finish===null)announce(s,'caught',s.escape);
      s.escape=null;
    }
    if(!s.escape && gap>11 && second && t>10 && remaining>finishZone){
      s.escape=lead;
      announce(s,'breakaway',lead,gap);
    }
    if(remaining<=finishZone && !s.sprinting){
      s.sprinting=true;
      announce(s,'sprint',lead,gap);
    }
    if(t>=s.nextMove && remaining>finishZone+100 && pack.length>1){
      const g=physics.grade(s.route,lead.d+25);
      const score=b=>{
        const specialty=b.role==='Attacker'?2:b.role==='Climber'&&g>2?3:0;
        return specialty+b.reserve/b.capacity-.035*(lead.x-b.x)-(b===s.lastMover?3:0);
      };
      const chosen=pack.filter(b=>b.reserve>b.capacity*.35&&b.x>lead.x-28)
        .sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
      if(chosen){
        chosen.surgeUntil=t+13+chosen.id%4;
        s.move={rider:chosen,response:t+5,until:chosen.surgeUntil+6};
        s.lastMover=chosen;
        announce(s,'attack',chosen);
      }
      s.nextMove=t+62+(s.attackCount++*23)%41;
    }
    const move=s.move;
    if(move && (t>move.until||move.rider.finish!==null))s.move=null;
    else if(move&&!move.chaser&&t>=move.response){
      const b=pack.find(p=>p!==move.rider&&p.x<move.rider.x-2.5&&p.x>move.rider.x-30&&
        p.reserve>p.capacity*.17&&p.role!=='Sprinter');
      if(b){
        move.chaser=b;
        announce(s,'chase',b,move.rider.x-b.x);
      }
    }
  }
  function advance(s,dt,d){
    const a=s.route,t=s.clock;
    const pack=s.field.filter(b=>b.finish===null).sort(byRoad);
    if(!pack.length){s.clock+=dt;return 0}
    tactics(s,pack,d);
    let benefit=0;
    // All riders read the same prior positions before the integration pass.
    for(const b of pack){
      const left=a.len-b.x, g=physics.grade(a,b.d);
      const energy=b.reserve/b.capacity, sprinter=b.role==='Sprinter', climber=b.role==='Climber';
      let cover=slip(d-b.x,-1.58-b.lane), wheel=null;
      benefit=Math.max(benefit,slip(b.x-d,b.lane+1.58));
      for(const p of pack){
        const gap=p.x-b.x;
        if(gap<=0)continue;
        cover=Math.max(cover,slip(gap,p.lane-b.lane));
        if(Math.abs(p.lane-b.lane)<.74)wheel=p;
      }
      const burst=left<Math.min(sprinter?230:175,a.len*(sprinter?.17:.12));
      const chase=s.move?.chaser===b&&s.move.rider.x>b.x+2.8;
      const attack=b.surgeUntil>t;
      const rotate=b===pack[0]&&pack[1]&&b.x-pack[1].x<5&&t>18&&((t+b.id*7)%43)<6;
      let intensity=1+.023*Math.sin(.14*t+2*b.id)+.016*Math.sin(.048*t+b.id);
      b.action='Tempo';
      if(burst&&energy>.02){b.action='Sprint';intensity+=sprinter?1.12:.56}
      else if(attack&&energy>.08){b.action='Attack';intensity+=.7}
      else if(chase&&energy>.08){b.action='Chasing';intensity+=.37}
      else if(t<7){b.action='Rolling';intensity+=.34*(1-t/7)}
      else if(g< -4.5&&b.v>11){b.action='Tuck';intensity=.21}
      else if(g>2){b.action='Climbing';intensity+=climber?.22:.064}
      else if(rotate){b.action='Recover';intensity-=.18}
      else if(cover>.078){b.action='Drafting';intensity-=sprinter?.14:.093}
      else if(pack[0].x-b.x>7&&pack[0].x-b.x<35){b.action='Bridging';intensity+=.084}
      else if(b.role==='Rouleur')intensity+=.034;
      const passing=attack||chase||burst;
      const near=wheel&&wheel.x-b.x<6;
      if(near && (passing||b.v>wheel.v+.35||wheel.action==='Recover'))b.passUntil=t+4.8;
      const outside=t<b.passUntil;
      const drift=.044*Math.sin(.45*t+b.id*1.7)+.018*Math.sin(.89*t+b.id);
      const target=home(b.id)+(outside?(b.id%2?.93:-.9):0)+drift;
      b.nextLane=cap(b.lane+cap((target-b.lane)*2,-.59,.59)*dt,-3.45,.25);
      if(near&&!passing&&wheel.x-b.x<3.4)intensity-=.13;
      intensity*=.9+.1*energy;
      const desired=Math.max(0,b.watts*intensity);
      b.w=Math.max(0,Math.round(Math.min(b.watts+b.reserve/dt,
        t<.5?desired:b.w+(desired-b.w)*(1-Math.exp(-dt*2.6)))));
      b.reserve=cap(b.reserve+(b.watts-b.w)*dt*(b.w>b.watts?1:.38),0,b.capacity);
      b.cover=cover;
      // Take the drops on descents and during a final sprint. This is
      // the AI rider's own position, never the person's profile.
      b.profile.position=(g< -3&&b.v>10)||burst?'Drops':'Hoods';
      b.nextV=physics.speed(b.v,b.w,g,dt,b.profile,cover);
    }
    // Veto merges into another bicycle's swept envelope. Resolve leaders
    // first so following wheels cannot jump through them on a long tick.
    for(const b of pack){
      for(const p of pack){
        if(p===b||Math.abs(p.x-b.x)>3.3+Math.abs(p.v-b.v)*dt)continue;
        if(Math.abs(p.lane-b.nextLane)<.74 && Math.abs(p.lane-b.nextLane)<Math.abs(p.lane-b.lane)){
          b.nextLane=b.lane;break;
        }
      }
      b.lane=b.nextLane;
    }
    for(let i=0;i<pack.length;i++){
      const b=pack[i],before=b.x;
      let next=b.x+b.nextV*dt;
      for(let j=0;j<i;j++){
        const p=pack[j];
        if(p.finish!==null||Math.abs(p.lane-b.lane)>=.74)continue;
        next=Math.min(next,p.x-2.6);
      }
      b.x=Math.max(before,next);
      b.d=cap(b.x,0,a.len);
      b.v=cap((b.x-before)/dt,0,32);
      b.work+=b.w*dt;
      const cadence=b.action==='Tuck'?0:cap(81+(b.id%4-1.5)*3+
        26*(b.w/b.watts-1)+2*Math.sin(t*.41+b.id),55,120);
      b.rpm+=(cadence-b.rpm)*(1-Math.exp(-dt*3));
      if(b.x>=a.len){
        b.finish=t+(a.len-before)/Math.max(.001,b.v);
        b.x=a.len;
        b.action='Finished';
        announce(s,'finish',b);
      }
    }
    s.clock+=dt;
    if(benefit>.01)s.draftTime+=dt;
    s.peakDraft=Math.max(s.peakDraft,benefit);
    return benefit;
  }
  function step(state,dt,d){
    if(!state||!(dt>0)||!Number.isFinite(dt)||!Number.isFinite(d))return 0;
    const n=Math.ceil(dt/.1);
    let total=0;
    for(let i=0;i<n;i++)total+=advance(state,dt/n,d);
    return total/n;
  }
