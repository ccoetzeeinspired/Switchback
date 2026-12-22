const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
let busy=false,last=0;
function valid(a){
 if(!Array.isArray(a)||a.length!==4||!a.every(Number.isFinite))return false;
 const [w,s,e,n]=a;
 return w>=-180&&w<e&&e<=180&&s>=-80&&s<n&&n<=80&&e-w<=1.99&&n-s<=1.99;
}
module.exports=(m,socket,send)=>{
 const reply=result=>send(socket,{type:'regionResult',...result});
 if(!valid(m.bounds))return reply({error:'Choose a smaller regional route.'});
 if(busy||Date.now()-last<5000)return reply({error:'Terrain builder busy. Retry in a moment.'});
 const disk=fs.statfsSync(__dirname);
 if(disk.bavail*disk.bsize<8*1024**3)return reply({error:'The PC needs 8 GB free for map downloads.'});
 busy=true;last=Date.now();
 const child=spawn('python',['-u',path.join(__dirname,'region.py'),...m.bounds.map(String)],{windowsHide:true,stdio:['ignore','pipe','ignore'],timeout:480000});
 let text='',step=0;
 child.stdout.setEncoding('utf8');
 child.stdout.on('data',block=>{
  text+=block;
  if(text.length>3200000){child.kill();return}
  const tiles=(text.match(/Fetching /g)||[]).length;
  if(tiles>step){step=tiles;reply({progress:'Downloading regional tile '+tiles+' on the PC…'})}
 });
 const cancel=()=>child.kill();
 socket.once('close',cancel);
 child.on('error',()=>{});
 child.on('close',code=>{
  busy=false;socket.removeListener('close',cancel);
  if(socket.readyState!==1)return;
  if(code===0){
   try{const pack=JSON.parse(text.trim().split('\n').at(-1));return reply({pack})}catch{}
  }
  reply({error:'Map unavailable. Check PC connectivity and Python terrain tools. Generated scenery remains available.'});
 });
};
module.exports.valid=valid;
