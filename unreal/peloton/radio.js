// Race presentation only. The rider controls and race engine stay independent.
;(()=>{
 const board=document.getElementById('board');
 if(!board||document.getElementById('pelotonRadio'))return;
 const panel=document.createElement('details');
 panel.id='pelotonRadio';
 panel.hidden=true;
 panel.innerHTML=`
 <summary>
  <span class="prSignal" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
  <span class="prHead"><small>Race radio</small><b class="prText"></b></span>
  <span class="prButton">Teams <i aria-hidden="true">⌄</i></span>
 </summary>
 <div class="prBody">
  <div class="prKey">Attack energy left · + ahead of you · − behind</div>
  <div class="prTeams"></div>
  <div class="prHistory"></div>
 </div>`;
 const style=document.createElement('style');
 style.textContent=`
 #live #pelotonRadio{font:13px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:0;background:#0a302e;color:#fff8eb;padding:0;margin:8px 0 0;border:0;border-radius:14px;min-width:0}
 #live #pelotonRadio[hidden]{display:none}
 #pelotonRadio summary{display:flex;align-items:center;list-style:none;gap:8px;cursor:pointer;min-height:48px;padding:6px 10px;margin:0;border:0;color:inherit}
 #pelotonRadio summary::-webkit-details-marker{display:none}
 #pelotonRadio summary:focus-visible{outline:3px solid #ff925e;border-radius:12px}
 #pelotonRadio .prSignal{display:flex;align-items:center;gap:2px}
 #pelotonRadio .prSignal i{display:block;width:2px;height:7px;border-radius:4px;background:#ff9969}
 #pelotonRadio .prSignal i:nth-child(even){height:14px}
 #pelotonRadio .prSignal i:nth-child(3){height:22px}
 #pelotonRadio .prHead{flex:1;min-width:0}
 #pelotonRadio .prHead small{display:block;color:#ffb87a;font-size:10px;letter-spacing:1.4px;text-transform:uppercase;font-weight:750}
 #pelotonRadio .prText{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:650}
 #pelotonRadio .prButton{color:#b0ead9;font-size:11px;font-weight:650}
 #pelotonRadio .prButton i{display:inline-block;font:16px/1 system-ui;vertical-align:2px}
 #pelotonRadio[open] .prButton i{transform:rotate(180deg);vertical-align:-3px}
 #pelotonRadio .prBody{padding:0 10px 12px}
 #pelotonRadio .prKey{font-size:11px;color:#bdd6ce;padding:7px 0 2px;border-top:1px solid #36605d}
 #pelotonRadio .prTeam{margin-top:9px;background:#153f3b;border-radius:10px;padding:6px 9px}
 #pelotonRadio .prName{border-left:3px solid var(--team);padding-left:7px;color:var(--team);font-size:11px;letter-spacing:1px;text-transform:uppercase;font-weight:800}
 #pelotonRadio .prMember{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.95fr) minmax(53px,auto);align-items:center;gap:6px;padding:7px 0 3px;font-size:12px}
 #pelotonRadio .prMember+.prMember{border-top:1px solid #ffffff14;margin-top:3px}
 #pelotonRadio .prMember b,#pelotonRadio .prMember span{display:block;overflow-wrap:anywhere;line-height:1.25}
 #pelotonRadio .prMember span{font-size:10px;color:#b9d4cc;padding-top:2px}
 #pelotonRadio .prGap{text-align:right}
 #pelotonRadio .prEnergy{height:4px;background:#41625e;border-radius:8px;overflow:hidden;margin-top:3px}
 #pelotonRadio .prEnergy i{display:block;height:100%;background:var(--team);border-radius:8px}
 #pelotonRadio .prHistory{font-size:12px;color:#d3e6de}
 #pelotonRadio .prHistory div{display:flex;gap:9px;margin-top:7px}
 #pelotonRadio .prHistory b{font-weight:600;min-width:40px;color:#ffc798}
 `;
 document.head.append(style);
 board.before(panel);
 const text=panel.querySelector('.prText'),teams=panel.querySelector('.prTeams'),history=panel.querySelector('.prHistory');
 const calls={attack:'attacks',chase:'leads the chase',breakaway:'goes clear',caught:'is caught',finish:'finishes',sprint:'launches a sprint',
  leadout:'starts the lead-out',relay:'takes a turn at the front',pursuit:'closes the gap',train:'forms a sprint train'};
 const colors=['#6de4d0','#ffcd78','#ff956f','#beb9ff'];
 const lastMove=s=>s.events?.at(-1);
 const phrase=e=>e.name+' '+(calls[e.type]||e.type);
 const put=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 const add=(parent,tag,cls,label)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(label)el.textContent=label;
  parent.append(el);
  return el;
 };
 let active,stamp=-1,signature='',last,rows=[];
 function createRows(s){
  const groups=new Map();
  teams.replaceChildren();
  rows=[];
  for(const b of s.field){
   const name=b.team||'Independent';
   if(!groups.has(name)){
    const group=add(teams,'div','prTeam');
    group.style.setProperty('--team',colors[groups.size%colors.length]);
    add(group,'div','prName',name);
    groups.set(name,group);
   }
   const row=add(groups.get(name),'div','prMember');
   const rider=add(row,'div');
   add(rider,'b','',b.name);
   add(rider,'span','',b.trait||b.role);
   const tactic=add(row,'div');
   const action=add(tactic,'b'),wake=add(tactic,'span');
   const right=add(row,'div','prGap'),gap=add(right,'b'),energy=add(right,'span');
   const gauge=add(add(right,'div','prEnergy'),'i');
   rows.push({b,action,wake,gap,energy,gauge});
  }
 }
 function inspect(s){
  const key=JSON.stringify(s.field.map(b=>[b.team,b.trait,b.name]));
  if(signature!==key){signature=key;createRows(s)}
  for(const {b,action,wake,gap,energy,gauge} of rows){
   const pct=Math.round(Math.max(0,Math.min(1,b.capacity>0?b.reserve/b.capacity:0))*100);
   const delta=Math.round(b.d-dist);
   const done=b.finish!=null;
   put(action,done?'Finished':b.action||'Rolling');
   put(wake,done?'':b.echelon?'Echelon':Math.round(b.w||0)+' W');
   put(gap,done?'Line':(delta>0?'+':delta<0?'−':'')+Math.abs(delta)+' m');
   put(energy,pct+'%');
   gauge.style.width=pct+'%';
   gauge.style.backgroundColor=pct<20?'#ff8967':'';
  }
  const move=lastMove(s);
  if(last!==move){
   last=move;
   history.replaceChildren();
   for(const e of (s.events||[]).slice(-3).reverse()){
    const row=add(history,'div');
    add(row,'b','',Math.floor(e.time/60)+':'+String(Math.floor(e.time%60)).padStart(2,'0'));
    add(row,'span','',phrase(e));
   }
  }
 }
 panel.ontoggle=()=>{if(panel.open&&active)inspect(active)};
 window.pelotonRadio=()=>{
  const s=inRide&&!view&&!testRoute?raceState:null;
  if(s!==active){
   panel.open=false;
   active=s;stamp=-1;last=null;signature='';
   history.replaceChildren();teams.replaceChildren();rows=[];
  }
  panel.hidden=!s?.field?.length;
  if(panel.hidden)return;
  const tick=Math.floor(s.clock*4);
  if(stamp===tick)return;
  stamp=tick;
  const move=lastMove(s);
  const cluster=s.field.filter(b=>b.echelon&&b.finish==null).length;
  const next=s.field.filter(b=>b.finish==null&&b.d>dist).sort((a,b)=>a.d-b.d)[0];
  const line=move&&s.clock-move.time<6?phrase(move):
    cluster>=2?cluster+' riders in echelon':
    next?next.name+' · '+Math.ceil(next.d-dist)+' m ahead':
    s.field.some(b=>b.finish!=null)?'Closing on the finish':'You lead the field';
  put(text,line);text.title=line;
  if(panel.open)inspect(s);
 };
})();
