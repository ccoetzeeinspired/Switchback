// Offline D2Q9 single-relaxation-time flow over representative sections.
// Distances in mm. Model values are taken directly from the renderer catalogue.
const fs=require('node:fs'),path=require('node:path');
const catalogue=fs.readFileSync(path.join(__dirname,'frames.cjs'),'utf8').split('\n')
 .filter(l=>/\/\/ (Veyra|Altivo|Rill)$/.test(l.trim()))
 .map(l=>l.split('{')[1].split('}')[0].split(',').map(Number));
function shapes(row){
 const [,,,bore,tyre,,,depth,width]=row;
 return [[depth*2000,width*2000],[(.338-bore)*1000,tyre*2000]];
}
function drag([length,width],yaw,dx=3,steps=1150){
 const W=Math.round(390/dx),H=Math.round(234/dx),N=W*H;
 const X=[0,1,0,-1,0,1,-1,-1,1],Y=[0,0,1,0,-1,1,1,-1,-1],opp=[0,3,4,1,2,7,8,5,6];
 const wt=[4/9,1/9,1/9,1/9,1/9,1/36,1/36,1/36,1/36];
 const u=.06,tau=.575,angle=yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const solid=new Uint8Array(N),stream=new Int32Array(N*9);
 let a=new Float64Array(N*9),b=new Float64Array(N*9);
 for(let i=0;i<N;i++){
  const x=(i%W-W*.38+.5)*dx,y=(Math.floor(i/W)-H/2+.5)*dx;
  solid[i]=((x*c+y*s)*2/length)**2+((y*c-x*s)*2/width)**2<1?1:0;
  for(let k=0;k<9;k++){
   const t=u*X[k];
   a[9*i+k]=b[9*i+k]=wt[k]*(1+3*t+4.5*t*t-1.5*u*u);
  }
 }
 for(let i=W;i<N-W;i++)for(let k=0;k<9;k++){
  const j=i+X[k]+W*Y[k];
  stream[9*i+k]=solid[j]?-(9*i+opp[k]):9*j+k;
 }
 let mean=0;
 for(let step=0;step<steps;step++){
  let fx=0;
  for(let i=W+1;i<N-W-1;i++){
   if(solid[i]||i%W===0||i%W===W-1)continue;
   const j=9*i;
   const rho=a[j]+a[j+1]+a[j+2]+a[j+3]+a[j+4]+a[j+5]+a[j+6]+a[j+7]+a[j+8];
   const vx=(a[j+1]-a[j+3]+a[j+5]-a[j+6]-a[j+7]+a[j+8])/rho;
   const vy=(a[j+2]-a[j+4]+a[j+5]+a[j+6]-a[j+7]-a[j+8])/rho;
   const base=1-1.5*(vx*vx+vy*vy);
   for(let k=0;k<9;k++){
    const v=X[k]*vx+Y[k]*vy;
    const val=a[j+k]+(rho*wt[k]*(base+3*v+4.5*v*v)-a[j+k])/tau;
    const dest=stream[j+k];
    if(dest<0){b[-dest]=val;fx+=2*X[k]*val}
    else b[dest]=val;
   }
  }
  if(step>=steps*.6)mean+=fx;
  const tmp=a;a=b;b=tmp;
 }
 const value=mean/Math.floor(steps*.4)*dx/(.5*u*u);
 if(!(value>0&&Number.isFinite(value)))throw Error('Unstable section');
 return +value.toFixed(5);
}
if(require.main===module){
 if(catalogue.length!==3)throw Error('Unknown frame data');
 const table=catalogue.map(row=>shapes(row).map(shape=>[0,5,10,15,20].map(angle=>drag(shape,angle))));
 console.log(table);
 fs.writeFileSync(path.join(__dirname,'sections.json'),JSON.stringify(table)+'\n');
}
module.exports={drag,shapes,catalogue};
