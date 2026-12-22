// Plain browser script, also exercised by the Node suite.
function odysseyProfile(a,regions){
 const mapped=a.coords?.length>1;
 const candidate=mapped&&regions.find(r=>a.coords.every(p=>r.contains(p)));
 const cape=!!candidate&&candidate===regions.at(-1)&&candidate.name==='Cape Peninsula';
 const pack=!cape&&candidate&&candidate.width>=1&&candidate.height>=1?candidate:null;
 const region=cape?candidate:pack;
 const n=Math.min(15000,a.heights.length);
 const z=[],xy=mapped?[]:undefined;
 let survey;
 if(pack){
  const {cols,rows,width,height,data}=pack;
  let bytes='';
  for(let i=0;i<data.length;i+=4096){
   const block=[];
   for(const h of data.subarray(i,i+4096))block.push(h&255,h>>>8);
   bytes+=String.fromCharCode(...block);
  }
  survey={cols,rows,width,height,grid:btoa(bytes)};
 }
 let x=0,y=0,prev;
 for(let i=0;i<n;i++){
  const f=i/(n-1);
  const k=f*(a.heights.length-1),j=Math.floor(k);
  z.push(+((a.heights[j]+(a.heights[Math.min(j+1,a.heights.length-1)]-a.heights[j])*(k-j))).toFixed(2));
  if(!mapped)continue;
  const q=f*(a.coords.length-1),l=Math.floor(q),u=a.coords[l],v=a.coords[Math.min(l+1,a.coords.length-1)];
  const delta=(d)=>d>180?d-360:d< -180?d+360:d;
  const p=[u[0]+(v[0]-u[0])*(q-l),u[1]+delta(v[1]-u[1])*(q-l)];
  if(region)[x,y]=region.project(p);
  else if(prev){
   x+=delta(p[1]-prev[1])*111320*Math.cos((prev[0]+p[0])*Math.PI/360);
   y+=(prev[0]-p[0])*111120;
  }
  xy.push(+x.toFixed(2),+y.toFixed(2));prev=p;
 }
 return {type:'profile',len:a.len,z,xy,cape,survey};
}
if(typeof module!=='undefined')module.exports=odysseyProfile;
