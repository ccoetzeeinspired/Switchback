// Single viewer. The engine socket and motion feed never listen on the LAN.
const {WebSocketServer} = require('ws');
const udp = require('node:dgram').createSocket('udp4');
const {randomInt} = require('node:crypto');
const {networkInterfaces} = require('node:os');
const lan=process.argv.includes('--lan');
const code=String(randomInt(10000000,100000000));
const local='127.0.0.1';
const addresses=Object.values(networkInterfaces()).flat().filter(x=>x.family==='IPv4' && !x.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address));
const bind=lan ? (addresses.find(x=>x.address===process.env.PASS_IP)||addresses[0])?.address : local;
if(!bind) throw Error('No private IPv4 connection');
const server=(host,port,maxPayload=65536)=>new WebSocketServer({host,port,maxPayload,perMessageDeflate:false});
const engines=server(local,8898), viewers=server(bind,8899);
viewers.on('listening',()=>console.log('Switchback   '+bind+'   Pairing code   '+code));
let ue, phone, serial=0, id, revision=0, misses=0;
udp.on('message',(data,r)=>{
 if(r.address===local&&r.port===8897&&data.length===4)send(phone,{type:'ack',seq:data.readUInt32LE()});
});
udp.bind(0,local);
if(process.argv.includes('--ride')){
 viewers.once('listening',()=>{
  const path=require('node:path');
  const root=process.env.SWITCHBACK_ENGINE||'C:\\Program Files\\Epic Games\\UE_5.9\\Engine';
  const child=require('node:child_process').spawn(path.join(root,'Binaries/Win64/UnrealEditor.exe'),[
   path.join(__dirname,'Pass.uproject'),'-game','-unattended','-nosplash','-NoSound','-RenderOffscreen','-ForceRes',
   '-ResX=1280','-ResY=720','-PixelStreamingURL=ws://127.0.0.1:8898','-PixelStreamingEncoderCodec=H264',
   '-NoLiveCoding','-NoScreenMessages','-PassHosted'
  ],{windowsHide:true,stdio:'ignore'});
  console.log('Starting Unreal. Keep this window open while riding. Press Q then Enter to stop.');
  setInterval(()=>udp.send(Buffer.from([1]),8897,local),1000);
  child.on('exit',n=>{console.log('Unreal closed');process.exit(n||0)});
  process.stdin.on('data',s=>{if(s.toString().trim().toLowerCase()==='q')process.exit(0)});
 });
}
const send=(s,m)=>{if(s?.readyState===1)s.send(JSON.stringify(m))};
const config={type:'config',peerConnectionOptions:{iceServers:[]},protocolVersion:'1.3.0'};
function read(raw){try{return JSON.parse(raw)}catch{return null}}
engines.on('connection',s=>{
 if(ue)return s.close();
 ue=s;console.log('Unreal connected. Open Ride > Unreal on your phone.');send(s,config);send(s,{type:'identify'});
 s.on('message',raw=>{
  const m=read(raw); if(!m)return;
  if(m.type==='ping')return send(s,{type:'pong',time:m.time});
  if(m.type==='endpointId')return send(s,{type:'endpointIdConfirm',confirmedId:m.id});
  if(m.playerId==id && ['offer','iceCandidate','disconnectPlayer'].includes(m.type)){
   if(m.type==='disconnectPlayer')return phone?.close();
   send(phone,m);
  }else if(m.type!=='stats')console.log('Engine:',m.type);
 });
 s.on('close',()=>{ue=null;phone?.close();console.log('Engine offline')});
});
viewers.on('connection',(s,req)=>{
 if((req.headers.origin && !['null','file://'].includes(req.headers.origin))||misses>=8)return s.close();
 let seq=-1, ready=false;
 const timeout=setTimeout(()=>s.close(),5000);
 s.on('message',raw=>{
  const m=read(raw); if(!m)return s.close();
  if(!ready){
   if(m.code!==code){misses++;return s.close(4001,'Invalid code')}
   if(!ue||phone)return s.close(4002,'PC busy or starting');
   clearTimeout(timeout);ready=true;phone=s;id=String(++serial);
   send(ue,{type:'playerConnected',playerId:id,dataChannel:false,sfu:false,sendOffer:true});
   console.log('Viewer paired');return;
  }
  if(m.type==='answer'||m.type==='iceCandidate')send(ue,{type:m.type,playerId:id,...(m.type==='answer'?{sdp:m.sdp}:{candidate:m.candidate})});
  if(m.type==='motion' && Number.isSafeInteger(m.seq)&&m.seq>seq &&
     Number.isFinite(m.d)&&m.d>=0&&m.d<=2000000&&Number.isFinite(m.v)&&m.v>=0&&m.v<=100){
    seq=m.seq;
    const packet=Buffer.alloc(16);
    packet.writeFloatLE(m.d);packet.writeFloatLE(m.v,4);packet.writeUInt32LE(revision,8);packet.writeUInt32LE(seq>>>0,12);
    udp.send(packet,8897,local);
  }
  if(m.type==='profile' && Array.isArray(m.z)&&m.z.length>=2&&m.z.length<=6000&&m.z.every(x=>Number.isFinite(x)&&Math.abs(x)<10000)&&Number.isFinite(m.len)&&m.len>=1&&m.len<=2000000){
    const fs=require('node:fs'), path=__dirname+'/Saved/track.bin';
    const data=Buffer.alloc(4+4*m.z.length); data.writeFloatLE(m.len);
    m.z.forEach((z,i)=>data.writeFloatLE(z,4+i*4));
    fs.mkdirSync(__dirname+'/Saved',{recursive:true});fs.writeFileSync(path,data);
    revision=randomInt(1,2000000000);
  }
 });
 s.on('close',()=>{clearTimeout(timeout);if(phone===s){phone=null;send(ue,{type:'playerDisconnected',playerId:id})}});
});
