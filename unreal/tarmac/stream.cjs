// Test browser only. Tap the loopback demo's received video before decoding.
// Keep the original H264 samples and RTP clock. Never capture desktop or audio.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
function loopback(){
 function receiver(){
  self.onrtctransform=({transformer})=>{
   let frames=null,total=0,queued=false
   const stop=error=>{frames=null;queued=false;self.postMessage({error})}
   self.onmessage=async({data})=>{
    if(data==='record'){
     total=0;frames=[];queued=true
     try{await transformer.sendKeyFrameRequest()}catch(e){stop(e.message)}
    }
    if(data==='finish'&&frames){
     const samples=frames
     frames=null
     const sizes=samples.map(([time,data])=>[time,data.byteLength])
     self.postMessage({sizes,blob:new Blob(samples.map(x=>x[1]))})
    }
   }
   transformer.readable.pipeThrough(new TransformStream({
    transform(frame,ctrl){
     if(frames&&(frames.length||frame.type==='key')){
      if(queued){self.postMessage({ready:true});queued=false}
      total+=frame.data.byteLength
      if(total>90*1024*1024)stop('Video frame buffer exceeded')
      else frames.push([frame.timestamp,frame.data.slice(0)])
     }
     ctrl.enqueue(frame)
    }
   })).pipeTo(transformer.writable).catch(e=>stop(e.message))
  }
 }
 if(window.top!==window)return
 if(!window.RTCRtpScriptTransform)throw Error('Chrome with WebRTC encoded transforms is required')
 const worker=new Worker(URL.createObjectURL(new Blob(['('+receiver+')()'],{type:'text/javascript'})))
 const Native=window.RTCPeerConnection
 window.RTCPeerConnection=class extends Native{
  constructor(...args){
   super(...args)
   this.addEventListener('track',ev=>{
    if(ev.track.kind==='video')ev.receiver.transform=new RTCRtpScriptTransform(worker)
   })
  }
 }
 window.qaRecord=seconds=>new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('No keyframe from Unreal')),15000)
  worker.onmessage=({data})=>{
   if(data.ready){
    clearTimeout(timeout)
    setTimeout(()=>worker.postMessage('finish'),seconds*1000)
   }else if(data.error){clearTimeout(timeout);reject(Error(data.error))}
   else{window.qaClip=data.blob;resolve(data.sizes)}
  }
  worker.postMessage('record')
 })
}
async function capture(page,name,seconds,folder){
 let {times,metres}=await page.evaluate(async duration=>{
  if(!running||real||connected||window.Bike||!passReady())throw Error('Simulated desktop only')
  const start=dist
  const times=await window.qaRecord(duration)
  if(!running||real||!passReady()||$('pcVideo').hidden||dist<=start)throw Error('Ride interrupted')
  return {times,metres:Math.round(dist-start)}
 },seconds)
 const file=path.join(folder,name)
 let bytes=times.reduce((n,x)=>n+x[1],0)
 if(bytes<100000||times.length<2)throw Error('Missing frames')
 const fd=fs.openSync(file+'.h264','w')
 try{
  for(let start=0;start<bytes;start+=1048576){
   const encoded=await page.evaluate(start=>new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=()=>reject(Error('Video transfer failed'))
    reader.readAsDataURL(window.qaClip.slice(start,start+1048576))
   }),start)
   fs.writeFileSync(fd,Buffer.from(encoded,'base64'))
  }
 }finally{fs.closeSync(fd)}
 if(times.some(([t],i)=>i&&t===times[i-1][0])){
  const clean=require('./frames.cjs').uniqueFrames(times,fs.readFileSync(file+'.h264'))
  console.log(name,'repeated frames',times.length-clean.times.length)
  times=clean.times
  bytes=clean.data.length
  fs.writeFileSync(file+'.h264',clean.data)
 }
 fs.writeFileSync(file+'.rtp.json',JSON.stringify(times))
 execFileSync('python',[path.join(__dirname,'mux.py'),file],{stdio:'inherit',windowsHide:true})
 const duration=((times.at(-1)[0]-times[0][0])>>>0)/90000
 const stats={bytes,fps:+((times.length-1)/duration).toFixed(1),metres}
 console.log(name,stats)
 return stats
}
module.exports={loopback,capture}
