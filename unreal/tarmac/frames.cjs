// WebRTC can deliver one H.264 access unit twice at the same RTP time.
// Compare encoded bytes, ignoring only an optional leading Annex B AUD.
// Different pictures must never be dropped or assigned invented timestamps.
'use strict'
function picture(frame){
 return frame.length>10&&frame.readUInt32BE(0)===1&&frame[4]===9&&(frame[5]&31)===16&&frame.readUInt32BE(6)===1
  ?frame.subarray(6):frame
}
function uniqueFrames(input,data){
 const frames=[],times=[]
 let cursor=0
 for(const [stamp,size] of input){
  if(!Number.isSafeInteger(size)||size<=0||cursor+size>data.length)throw Error('Incomplete access unit')
  const unit=data.subarray(cursor,cursor+size)
  cursor+=size
  if(times.length&&times.at(-1)[0]===stamp){
   if(!picture(frames.at(-1)).equals(picture(unit)))throw Error('Different video pictures at one timestamp')
   continue
  }
  frames.push(unit)
  times.push([stamp,size])
 }
 if(cursor!==data.length)throw Error('Unexpected capture bytes')
 return {times,data:Buffer.concat(frames)}
}
module.exports={uniqueFrames}
