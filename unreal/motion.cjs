// Fixed-size little-endian packet consumed by ACoastMode on loopback.
const clamp=(v,min,max,fallback=0)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
const option=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0;
function motion(m,revision){
 if(!Number.isSafeInteger(m.seq)||m.seq<0||
    !Number.isFinite(m.d)||m.d<0||m.d>2000000||
    !Number.isFinite(m.v)||m.v<0||m.v>100)return null;
 const packet=Buffer.alloc(48+12*12);
 packet.writeFloatLE(m.d);
 packet.writeFloatLE(m.v,4);
 packet.writeUInt32LE(revision,8);
 packet.writeUInt32LE(m.seq>>>0,12);
 packet.writeUInt32LE(option(m.cam,4),16);
 packet.writeFloatLE(clamp(m.radius,100,3500,500),20);
 packet.writeFloatLE(Number.isFinite(m.yaw)?m.yaw%(2*Math.PI):0,24);
 packet.writeFloatLE(clamp(m.rpm,0,240),28);
 packet.writeUInt32LE(option(m.sun,3),32);
 packet.writeUInt32LE(option(m.weather,3),36);
 const slots=Array.isArray(m.field)?m.field.slice(0,12):[];
 packet.writeUInt32LE(slots.length,40);
 for(let i=0;i<slots.length;i++){
  const peer=slots[i], off=44+12*i;
  if(!Array.isArray(peer)||peer.length!==3||!peer.every(Number.isFinite)||
     peer[0]<-100||peer[0]>2000000||Math.abs(peer[0]-m.d)>400){
    packet.writeFloatLE(2000000,off);continue;
  }
  packet.writeFloatLE(peer[0],off);
  packet.writeFloatLE(clamp(peer[1],-3.45,3.45),off+4);
  packet.writeFloatLE(clamp(peer[2],0,240),off+8);
 }
 packet.writeUInt32LE(Math.max(0,['orange','cyan','lime','plum','gold','ice'].indexOf(m.kit)),188);
 return packet;
}
module.exports=motion;
