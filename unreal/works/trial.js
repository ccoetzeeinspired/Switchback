let imported=null;
const presets=window.worksRoutes;
const num=(n,d)=>Number(n.toFixed(d));
function makeRoute(name,type,len,heights){
 if(!heights.every(z=>Number.isFinite(z)&&Math.abs(z)<10000))throw Error('Elevation outside supported range');
 return {name,len,heights};
}
function statusMsg(text){by('gpxStatus').textContent=text}
function setRoute(track){
 imported=track;
 by('slope').querySelector('[value=custom]').hidden=false;by('slope').value='custom';
 window.worksReset();
 preview();
}
by('gpxFile').onchange=async e=>{
 const file=e.target.files[0];
 if(!file)return;
 if(file.size>8000000)statusMsg('Choose a GPX under 8 MB.');
 else try{importGPX(await file.text())}catch{statusMsg('Could not read this file.')}
 e.target.value='';
};
function routeView(){
 const el=by('slope'),key=el.value;
 if(key==='custom'){
  if(!imported){el.value='0';return routeView()}
  route=imported;
 }else if(presets[key]){
  route=presets[key];
 }else if(route.name!==el.selectedOptions[0].textContent)route={name:el.selectedOptions[0].textContent,len:10000,heights:[0,100*Number(key)]};
 let gain=0,loss=0;
 const h=route.heights;
 for(let i=1;i<h.length;i++){
  const d=h[i]-h[i-1];
  if(d>0)gain+=d;else loss-=d;
 }
 by('courseName').textContent=route.name;
 by('profileStats').textContent=(route.len/1000).toFixed(2)+' km  ·  ↑ '+Math.round(gain)+' m  ·  ↓ '+Math.round(loss)+' m';
 const low=Math.min(...h),high=Math.max(...h);
 const points=[];
 for(let x=0;x<=500;x++){
  const t=x*(h.length-1)/500,i=Math.floor(t);
  const z=h[i]+((h[i+1]??h[i])-h[i])*(t-i);
  points.push(x+','+(70-60*(z-low)/Math.max(high-low,1)).toFixed(2));
 }
 by('ridge').setAttribute('points',points.join(' '));
 by('fill').setAttribute('points','0,80 '+points.join(' ')+' 500,80');
}
function changeProfile(){
 window.worksReset();
 rider.position=by('position').value;
 rider.weight=Number(by('kg').value);
 rider.headwind=Number(by('wind').value);
 by('wtSpeed').dispatchEvent(new Event('input'));
 by('wfWatts').value=by('power').value;
 for(const key of ['kg','wind','power'])by(key+'Value').textContent=by(key).value;
 preview();
}
for(const key of ['kg','wind','power','position'])by(key).oninput=changeProfile;
by('wfWatts').onchange=()=>{
 const watts=Number(by('wfWatts').value);
 if(watts>=30&&watts<=650&&Number.isInteger(watts)){by('power').value=watts;changeProfile()}
};
by('slope').onchange=()=>{window.worksReset();statusMsg('');preview()};
by('scan').onclick=()=>{
 by('worksFit').open=true;
 by('worksFit').scrollIntoView({behavior:'smooth',block:'center'});
 by('wfScan').click();
};
changeProfile();
