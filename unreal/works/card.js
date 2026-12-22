// Export only the selected equipment, never the ride or rider profile.
async function saveCard(){
 const code=window.forgeBuild(),digits=ForgeTunnel.ids(code).map(i=>i+1).join('');
 const source=document.querySelector('.fgArt svg').cloneNode(true);
 source.setAttribute('width','1020');source.setAttribute('height','579');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(source)],{type:'image/svg+xml'}));
 try{
  const img=new Image();
  img.src=url;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=900;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,1200,900);
  gradient.addColorStop(0,'#dbeee7');gradient.addColorStop(1,'#fff2d6');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,900);
  function label(str,x,y,size,colour='#103b35',weight=700){
   ctx.font=weight+' '+size+'px Segoe UI, sans-serif';ctx.fillStyle=colour;ctx.fillText(str,x,y);
  }
  label('▲  SWITCHBACK     /     WORKS    6.5',56,60,25);
  label(['Veyra Slipstream','Altivo Feather','Rill Traverse'][code%3],54,144,68);
  label('BUILD',976,60,23);label(digits,970,142,86,'#dc5518',900);
  ctx.drawImage(img,90,148,1020,579);
  ctx.fillStyle='#0e3834';ctx.fillRect(0,738,1200,162);
  const titles=['FRAME','WHEELS','HANDLEBAR'];
  ForgeTunnel.label(code).split(' / ').forEach((v,i)=>{
   label(titles[i],58+i*385,796,20,'#ffa669');
   label(v,58+i*385,854,37,'#f8f8f0');
  });
  const a=document.createElement('a');a.download='Switchback-'+digits+'.png';
  a.href=canvas.toDataURL();a.click();
 }finally{URL.revokeObjectURL(url)}
}
by('card').onclick=()=>saveCard().catch(()=>{by('card').textContent='Could not create card'});
function splits(data){
 const body=by('sectors');body.replaceChildren();
 const active=data.find(r=>r.k===window.forgeBuild()),best=data.find(r=>r.k!==window.forgeBuild());
 if(!active||!best){by('gapTitle').textContent='Two finishing bikes are needed to compare.';return}
 by('gapTitle').textContent='Equipped vs '+best.brand+' · negative means faster';
 let previous=0;
 for(let i=1;i<=5;i++){
  const d=route.len*i/5;
  const diff=Pacing.timeAt(active.run,d)-Pacing.timeAt(best.run,d);
  const row=document.createElement('tr');
  for(const value of [(d/1000).toFixed(2)+' km',diff-previous,diff]){
   const cell=document.createElement('td');
   cell.textContent=typeof value==='string'?value:(value>0?'+':'')+value.toFixed(2)+' s';
   if(typeof value==='number')cell.style.color=value<0?'#0c7552':'#a74719';
   row.append(cell);
  }
  previous=diff;body.append(row);
 }
}
