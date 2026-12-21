// Single viewer. The engine socket and motion feed never listen on the LAN.
const {WebSocketServer} = require('ws');
const udp = require('node:dgram').createSocket('udp4');
const {randomInt} = require('node:crypto');
const {networkInterfaces} = require('node:os');
const track=require('./track.cjs');
const motion=require('./motion.cjs');
const path=require('node:path'),fs=require('node:fs');
const resolution=process.argv.includes('--hd')?[1920,1080]:[1280,720];
const executable=path.resolve(__dirname,'../out/PassRelease/Saved/StagedBuilds/Windows/Pass/Binaries/Win64/Pass.exe');
const packaged=fs.existsSync(executable)&&!process.argv.includes('--editor');
const lan=process.argv.includes('--lan');
let desktop=null;
const code=String(randomInt(10000000,100000000));
const local='127.0.0.1';
const addresses=Object.values(networkInterfaces()).flat().filter(x=>x.family==='IPv4' && !x.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address));
const bind=lan ? (addresses.find(x=>x.address===process.env.PASS_IP)||addresses[0])?.address : local;
if(!bind) throw Error('No private IPv4 connection');
const server=(host,port,maxPayload=65536)=>new WebSocketServer({host,port,maxPayload,perMessageDeflate:false});
const engines=server(local,8998), viewers=server(bind,8999,1024*1024);
function fail(err){
 console.error(err.code==='EADDRINUSE'?'Switchback Pass is already open. Use its existing window or close it first.':err.message);
 process.exit(1);
}
for(const listener of [engines,viewers,udp])listener.on('error',fail);
viewers.on('listening',()=>console.log('Switchback   '+bind+'   Pairing code   '+code));
let readyHost=false,ue, phone, serial=0, id, revision=0, misses=0;
udp.on('message',(data,r)=>{
 if(r.address!==local||r.port!==8997||data.length!==4)return;
 const seq=data.readUInt32LE();
 if(seq===0){
  if(ue&&!readyHost){
   readyHost=true;
   console.log('Unreal connected. Open Ride on your phone or type D then Enter for a PC demo.');
  }
  return;
 }
 send(phone,{type:'ack',seq});
});
udp.bind(0,local);
if(process.argv.includes('--ride')){
 viewers.once('listening',()=>{
  track.prepare();
  const root=process.env.SWITCHBACK_ENGINE||'C:\\Program Files\\Epic Games\\UE_5.9\\Engine';
  const child=require('node:child_process').spawn(packaged?executable:path.join(root,'Binaries/Win64/UnrealEditor.exe'),[
   ...(packaged?[]:[path.join(track.project,'Pass.uproject'),'-game']),'-PassData='+path.join(track.project,'Saved'),'-unattended','-nosplash','-NoSound','-RenderOffscreen','-ForceRes',
   '-ResX='+resolution[0],'-ResY='+resolution[1],'-PixelStreamingURL=ws://127.0.0.1:8998','-PixelStreamingEncoderCodec=H264',
   '-NoLiveCoding','-NoScreenMessages','-PassHosted'
  ],{windowsHide:true,stdio:'ignore'});
  child.on('error',fail);
  console.log('Renderer:',packaged?'Windows application':'Unreal editor',resolution.join(' × '));
  console.log('Starting Unreal. Keep this window open while riding. Press Q then Enter to stop.');
  setInterval(()=>udp.send(Buffer.from([1]),8997,local),1000);
  child.on('exit',n=>{console.log('Unreal closed',n);process.exit(n===0?0:1)});
  process.stdin.on('data',s=>{
   const key=s.toString().trim().toLowerCase();
   if(key==='q')process.exit(0);
   if(key!=='d')return;
   if(!readyHost||!ue||phone)return console.log('Wait for Unreal and disconnect any other viewer.');
   desktop={code:String(randomInt(10000000,100000000)),until:Date.now()+30000};
   const address=require('node:url').pathToFileURL(path.resolve(__dirname,'../out/pass/assets/index.html'));
   address.hash='pass='+bind+'-'+desktop.code;
   const browser=require('node:child_process').spawn('rundll32.exe',['url.dll,FileProtocolHandler',address.href],{windowsHide:true,stdio:'ignore'});
   browser.on('error',()=>console.log('Use the PC Demo shortcut to connect manually.'));
  });
 });
}
const send=(s,m)=>{if(s?.readyState===1)s.send(JSON.stringify(m))};
const config={type:'config',peerConnectionOptions:{iceServers:[]},protocolVersion:'1.3.0'};
function read(raw){try{return JSON.parse(raw)}catch{return null}}
engines.on('connection',s=>{
 if(ue)return s.close();
 s.on('error',()=>s.terminate());ue=s;
 // A signalling socket can connect several seconds before the game accepts players.
 const check=setInterval(()=>{
   if(readyHost||ue!==s){clearInterval(check);return}
   udp.send(motion({seq:0,d:0,v:0},revision),8997,local);
 },350);
 send(s,config);send(s,{type:'identify'});
 s.on('message',raw=>{
  const m=read(raw); if(!m)return;
  if(m.type==='ping')return send(s,{type:'pong',time:m.time});
  if(m.type==='endpointId')return send(s,{type:'endpointIdConfirm',confirmedId:m.id});
  if(m.playerId==id && ['offer','iceCandidate','disconnectPlayer'].includes(m.type)){
   if(m.type==='disconnectPlayer')return phone?.close();
   send(phone,m);
  }else if(m.type!=='stats')console.log('Engine:',m.type);
 });
 s.on('close',()=>{ue=null;readyHost=false;phone?.close();console.log('Engine offline')});
});
viewers.on('connection',(s,req)=>{
 s.on('error',()=>s.terminate());
 if((req.headers.origin && !['null','file://'].includes(req.headers.origin))||misses>=8)return s.close();
 let seq=-1, ready=false, alive=true;
 s.on('pong',()=>{alive=true});
 const ping=setInterval(()=>{
   if(!alive)return s.terminate();
   alive=false;if(s.readyState===1)s.ping();
 },4000);
 const timeout=setTimeout(()=>s.close(),5000);
 s.on('message',raw=>{
  if(s.readyState!==1)return;
  const m=read(raw); if(!m)return s.close();
  if(!ready){
   const direct=req.socket.remoteAddress===bind&&desktop&&desktop.until>Date.now()&&desktop.code===m.code;
   if(direct)desktop=null;
   if(!direct&&m.code!==code){misses++;return s.close(4001,'Invalid code')}
   if(!readyHost||!ue||phone)return s.close(4002,'PC busy or starting');
   clearTimeout(timeout);ready=true;phone=s;id=String(++serial);
   send(ue,{type:'playerConnected',playerId:id,dataChannel:false,sfu:false,sendOffer:true});
   console.log('Viewer paired');send(s,{type:'session',protocol:3});return;
  }
  if(m.type==='answer'||m.type==='iceCandidate')send(ue,{type:m.type,playerId:id,...(m.type==='answer'?{sdp:m.sdp}:{candidate:m.candidate})});
  if(m.type==='motion'&&m.seq>seq){
    const packet=motion(m,revision);
    if(!packet)return;
    seq=m.seq;
    udp.send(packet,8997,local);
  }
  if(m.type==='profile'){
    try{track.write(m)}catch{return s.close(4003,'Cannot load route')}
    revision=randomInt(1,2000000000);
  }
 });
 s.on('close',()=>{clearInterval(ping);clearTimeout(timeout);if(phone===s){phone=null;console.log('Viewer disconnected. Waiting for another ride.');send(ue,{type:'playerDisconnected',playerId:id})}});
});
