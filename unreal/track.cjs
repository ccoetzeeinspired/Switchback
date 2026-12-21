// X points east, Y south. Region.project() uses the same metre grid.
const fs=require('node:fs');
const path=require('node:path');
const project=path.resolve(__dirname,'../out/PassAtlas');
const saved=path.join(project,'Saved');
function prepare(){
 const source=fs.readFileSync(path.resolve(__dirname,'../assets/cape.js'),'utf8');
 const pack=JSON.parse(source.slice(source.indexOf('{'),source.lastIndexOf('}')+1));
 const [w,s,e,n]=pack.bounds;
 const header=Buffer.alloc(16);
 header.writeUInt32LE(pack.cols);header.writeUInt32LE(pack.rows,4);
 header.writeFloatLE((e-w)*111320*Math.cos((n+s)*Math.PI/360),8);
 header.writeFloatLE((n-s)*111120,12);
 fs.mkdirSync(saved,{recursive:true});
 fs.writeFileSync(path.join(saved,'cape.bin'),Buffer.concat([header,Buffer.from(pack.grid,'base64')]));
}
function encode({z,xy,len,cape}){
 if(!Array.isArray(z)||z.length<2||z.length>16000||!z.every(x=>Number.isFinite(x)&&Math.abs(x)<10000)||
    !Number.isFinite(len)||len<1||len>2000000)throw Error('Invalid profile');
 const mapped=Array.isArray(xy);
 if(mapped&&(xy.length!==2*z.length||!xy.every(v=>Number.isFinite(v)&&Math.abs(v)<2200000)))throw Error('Invalid coordinates');
 const buf=Buffer.alloc(12+12*z.length);
 buf.writeFloatLE(len);buf.writeUInt32LE(z.length,4);buf.writeUInt32LE(mapped?(cape?2:1):0,8);
 for(let i=0;i<z.length;i++){
  const offset=12+i*12;
  buf.writeFloatLE(z[i],offset);
  if(mapped){
   if(i&&Math.hypot(xy[i*2]-xy[i*2-2],xy[i*2+1]-xy[i*2-1])>len/(z.length-1)*5+25)throw Error('Route discontinuity');
   buf.writeFloatLE(xy[i*2],offset+4);buf.writeFloatLE(xy[i*2+1],offset+8);
  }
 }
 return buf;
}
function write(track){fs.writeFileSync(path.join(saved,'track.bin'),encode(track))}
module.exports={project,prepare,write,encode};
