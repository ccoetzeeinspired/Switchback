// Periodic volumetric density and erosion. Generate a numerical lookup
// table locally, using the two extra channels as the next Z slice. One
// bilinear fetch plus a lerp gives two trilinear samples in the shader.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const side=128,inner=side-2,cols=16,slices=128
const width=side*cols,height=side*slices/cols
const clamp=x=>Math.max(0,Math.min(1,x))
const fade=t=>t*t*t*(t*(6*t-15)+10)
const mix=(a,b,t)=>a+(b-a)*t

function lattice(period,seed){
 const size=period**3,values=new Float32Array(size*3)
 function random(){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
  return (seed>>>0)/4294967296
 }
 for(let i=0;i<values.length;i++)values[i]=random()
 function cell(x,y,z){
  return 3*((x+period)%period+period*((y+period)%period+period*((z+period)%period)))
 }
 function corner(i,j,k,u,v,w){
  const key=cell(i,j,k)
  const a=values[key]-.5,b=values[key+1]-.5,c=values[key+2]-.5
  return (a*u+b*v+c*w)/Math.sqrt(.0001+a*a+b*b+c*c)
 }
 function perlin(x,y,z){
  x*=period;y*=period;z*=period
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const a=x-i,b=y-j,c=z-k
  const u=fade(a),v=fade(b),w=fade(c)
  return mix(
    mix(mix(corner(i,j,k,a,b,c),corner(i+1,j,k,a-1,b,c),u),
        mix(corner(i,j+1,k,a,b-1,c),corner(i+1,j+1,k,a-1,b-1,c),u),v),
    mix(mix(corner(i,j,k+1,a,b,c-1),corner(i+1,j,k+1,a-1,b,c-1),u),
        mix(corner(i,j+1,k+1,a,b-1,c-1),corner(i+1,j+1,k+1,a-1,b-1,c-1),u),v),w)
 }
 function billow(x,y,z){
  x*=period;y*=period;z*=period
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
  let best=2
  for(let k=iz-1;k<=iz+1;k++)for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const at=cell(i,j,k)
   const a=i+.12+.76*values[at]-x,b=j+.12+.76*values[at+1]-y,c=k+.12+.76*values[at+2]-z
   best=Math.min(best,a*a+b*b+c*c)
  }
  return 1-clamp(Math.sqrt(best))
 }
 return {perlin,billow}
}
function generate(){
 const octaves=[4,8,16,32,64].map(p=>lattice(p,0x7fe160a5+p*3231))
 const blob=lattice(11,126213),rim=lattice(23,461337)
 const n=inner*inner*slices,shape=new Uint8Array(n),detail=new Uint8Array(n)
 let total=0,squared=0
 for(let k=0;k<slices;k++)for(let j=0;j<inner;j++)for(let i=0;i<inner;i++){
  const x=i/inner,y=j/inner,z=k/slices,id=(k*inner+j)*inner+i
  const a=octaves[0].perlin(x,y,z),b=octaves[1].perlin(x,y,z)
  const c=octaves[2].perlin(x,y,z),d=octaves[3].perlin(x,y,z),e=octaves[4].perlin(x,y,z)
  const f=blob.billow(x,y,z)-.49,g=rim.billow(x,y,z)-.49
  const h=clamp(.5+.62*a+.32*b+.17*c+.09*d+.046*e+.37*f+.17*g)
  shape[id]=Math.round(255*h)
  detail[id]=Math.round(255*clamp(.5+.44*f+.32*g+.4*c+.28*d+.14*e))
  total+=h;squared+=h*h
 }
 const tga=Buffer.alloc(18+width*height*4)
 tga[2]=2;tga.writeUInt16LE(width,12);tga.writeUInt16LE(height,14);tga[16]=32;tga[17]=40
 for(let z=0;z<slices;z++)for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  // One wrap texel on every edge ensures a linear sample never bleeds
  // into the adjacent atlas tile, including across the z=127/0 seam.
  const a=(((z*inner+(y+inner-1)%inner)*inner)+(x+inner-1)%inner)
  const b=(a+inner*inner)%n
  const dest=18+4*((Math.floor(z/cols)*side+y)*width+(z%cols)*side+x)
  tga[dest]=detail[a];tga[dest+1]=shape[b];tga[dest+2]=shape[a];tga[dest+3]=detail[b]
 }
 return {tga,mean:total/n,sd:Math.sqrt(squared/n-(total/n)**2)}
}
if(require.main===module){
 const file=path.resolve(__dirname,'../../out/Atmosphere/Clouds.tga')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const {tga,mean,sd}=generate()
 fs.writeFileSync(file,tga)
 console.log('Cloud atlas',width,height,tga.length,mean,sd)
}
module.exports={lattice,generate,inner,side,width,height,cols,slices}
