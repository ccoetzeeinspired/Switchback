;(()=>{
 const root=document.createElement('article');
 root.id='raceLab';
 document.querySelector('main').before(root);
 root.innerHTML=`<style>
 #raceLab{background:#0c3533;color:#f3fbf6;padding:clamp(14px,3vw,32px);font:15px/1.4 system-ui}
 #raceLab h2{font:750 clamp(23px,4vw,34px)/1.2 system-ui;letter-spacing:-.04em;margin:5px 0}
 #raceLab :is(b,small){color:#ff9964}#raceLab p{color:#c4dfda;margin:8px 0}
 #raceLab button,#raceLab select{width:auto;background:#e5f0e9;color:#123733;border:0;border-radius:10px;padding:10px 14px;font-weight:bold;max-width:100%}
 #raceLab button{background:#ff9055;cursor:pointer}#raceLab button:disabled{opacity:.5}
 #raceLab .prGrid{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start}
 #raceLab table{width:100%;font-size:13px;color:#ebfaf5;font-variant-numeric:tabular-nums}
 #raceLab :is(td,th){color:inherit;border-bottom:1px solid #ffffff23;padding:6px 2px;background:none;text-align:left}
 #raceLab th{font-size:11px;color:#85c5b7}#raceLab input{width:100%;accent-color:#ff9964}
 #raceLab i{display:inline-block;height:9px;width:9px;border-radius:100%;margin-right:6px}
 #raceLab canvas{width:100%;height:auto;display:block;margin:10px 0;border-radius:12px}
 #raceLab [hidden]{display:none}#raceLab .row{margin:12px 0}
 @media(max-width:830px){#raceLab .prGrid{grid-template-columns:1fr}#raceLab table{font-size:12px}}
 </style>
 <div class="row"><div><small>FOUR TEAMS &nbsp; / &nbsp; NINE RIDERS</small><h2>Race the opening kilometres</h2></div>
 <div class="row"><select id="prLength" aria-label="Race distance"><option value="600">600 m sprint</option><option value="1500">1.5 km chase</option><option value="3000">3 km race</option></select>
 <select id="prLevel" aria-label="Opponent strength"><option>Social</option><option selected>Club</option><option>Race</option><option>Elite</option></select>
 <button id="prRun">Run both races</button></div></div>
 <p id="prSetup"></p>
 <p>Ride at the lab power below. Compare organised teams with independent rivals on the same road, in the same weather. Both fields can draft and attack.</p>
 <div id="prReplay" hidden><div id="prScores"></div>
 <div class="prGrid"><div>
 <div class="row"><select id="prMode" aria-label="Replay"><option value="0">Teams</option><option value="1">Independent</option></select><b id="prClock"></b></div>
 <canvas id="prTrack" width="880" height="330" aria-label="Overhead view of riders on a straightened course"></canvas>
 <input aria-label="Race time" type="range" min="0" id="prSeek">
 <div class="row"><button id="prPlay">Play 4×</button><select aria-label="Jump to race event" id="prJump"></select></div>
 <strong id="prCall"></strong><p>Riders travel to the right. The road scale expands with the group. Reserve is each rival's remaining energy for hard efforts.</p>
 </div><div id="prTable"></div></div></div>`;
 const $=id=>root.querySelector('#pr'+id);
 let runs,routeRef,key,timer;
 const stamp=()=>JSON.stringify([ForgeRider(rider),by('power').value,Breeze.get(),$('Level').value,$('Length').value]);
 const stop=()=>{clearInterval(timer);timer=null;$('Play').textContent='Play 4×'};
 const current=()=>runs[+$('Mode').value];
 const time=t=>{if(t==null)return 'DNF';const ticks=Math.round(t*10);return Math.floor(ticks/600)+':'+String(Math.floor(ticks/10)%60).padStart(2,'0')+'.'+ticks%10};
 const color=b=>'#'+b.color.toString(16).padStart(6,'0');
 function reset(){
  if(routeRef===route&&key===stamp())return;
  stop();runs=null;routeRef=route;key=stamp();$('Replay').hidden=true;
  $('Setup').textContent=(route.name||'Current route')+'   /   first '+Math.min(Math.round(route.len),+$('Length').value)+' m   /   '+by('power').value+' W   /   FTP '+rider.ftp+' W';
 }
 function draw(){
  const run=current(),frame=run.frames[+$('Seek').value],list=frame.rows;
  $('Clock').textContent=time(frame.time)+'  ·  '+Math.max(0,Math.round(run.len-list[0].x))+' m to go';
  const ctx=$('Track').getContext('2d');
  ctx.fillStyle='#24514e';ctx.fillRect(0,0,880,330);
  const start=list.at(-1).x-4,span=Math.max(22,list[0].x-start+4),x=d=>54+770*(d-start)/span;
  for(let i=0;i<3;i++){
   ctx.fillStyle=i===1?'#ffffff36':'#ffcc83';
   for(let j=0;j<880;j+=58)ctx.fillRect(j,30+134*i,i===1?28:58,3);
  }
  if(x(run.len)<880){ctx.fillStyle='#fff';ctx.fillRect(x(run.len),30,5,270)}
  for(const b of list.slice().reverse()){
   if(b.finish!=null)continue;
   const y=54+(b.lane+3.45)*59;
   ctx.fillStyle=color(b);ctx.beginPath();ctx.arc(x(b.x),y,21,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#081918';ctx.font='bold 23px system-ui';ctx.textAlign='center';ctx.fillText(b.name.slice(0,2),x(b.x),y+8);
  }
  ctx.fillStyle='#fff';ctx.font='bold 21px system-ui';ctx.textAlign='left';ctx.fillText('Spread  '+Math.round(list[0].x-list.at(-1).x)+' m',14,24);
  if(list.every(b=>b.finish!==null)){ctx.fillStyle='#123631';ctx.fillRect(0,0,880,330);ctx.fillStyle='#fff';ctx.font='bold 54px system-ui';ctx.fillText(list[0].name+' wins  ·  '+time(list[0].finish),45,180)}
  const event=run.events.filter(e=>e.frame<=+$('Seek').value).at(-1);
  $('Call').textContent=event?time(event.time)+'   /   '+event.name+' · '+event.type:'Rolling out';
  $('Table').innerHTML='<table><thead><tr><th>Rider</th><th>Team</th><th>Move</th><th>Reserve</th><th>Gap / time</th></tr></thead><tbody>'+list.map(b=>'<tr><td><i style="background:'+color(b)+'"></i>'+b.name+'</td><td>'+(b.team==='Independent'||!b.team?'–':b.team)+'</td><td>'+(b.echelon&&!b.finish?'Echelon':b.action)+'</td><td>'+(b.energy==null?'–':b.energy+'%')+'</td><td>'+(b.finish!=null?time(b.finish):Math.round(list[0].x-b.x)+' m')+'</td></tr>').join('')+'</tbody></table>';
 }
 function select(){
  stop();const run=current();
  $('Seek').max=run.frames.length-1;$('Seek').value=0;
  $('Jump').replaceChildren(new Option('Jump to a move',''));
  for(const e of run.events)$('Jump').add(new Option(time(e.time)+' · '+e.name+' / '+e.type,e.frame));
  draw();
 }
 $('Run').onclick=()=>{
  reset();stop();
  const w=+by('power').value;
  if(!(w>=30&&w<=650)){$('Setup').textContent='Set lab power between 30 and 650 W.';return}
  runs=[false,true].map(off=>heat(Engine,Race,route,ForgeRider(rider),w,$('Level').value.toLowerCase(),+$('Length').value,off));
  $('Scores').innerHTML=runs.map((run,i)=>{
   const list=run.frames.at(-1).rows,place=list.findIndex(b=>b.name==='You')+1;
   return '<p><b>'+(i?'Independent':'Teams')+'</b> · '+(list[0].finish?list[0].name+' wins in '+time(list[0].finish):'No winner')+' · You '+(run.seconds?'P'+place+' in '+time(run.seconds):'DNF')+'</p>';
  }).join('');
  $('Replay').hidden=false;$('Mode').value=0;select();$('Play').click();
 };
 $('Play').onclick=()=>{
  if(timer){stop();return}
  if($('Seek').value===$('Seek').max)$('Seek').value=0;
  $('Play').textContent='Pause';
  timer=setInterval(()=>{if($('Seek').value===$('Seek').max){stop();return}$('Seek').stepUp();draw()},250);
 };
 $('Seek').oninput=()=>{stop();draw()};
 $('Mode').onchange=select;
 $('Jump').onchange=()=>{if($('Jump').value!==''){stop();$('Seek').value=$('Jump').value;draw()}};
 $('Length').onchange=$('Level').onchange=reset;
 const original=preview;
 preview=function(...args){const result=original(...args);reset();return result};
 reset();
})();
