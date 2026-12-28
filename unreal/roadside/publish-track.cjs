// A quick second selection can arrive while Windows still has the previous
// track open. Publish the entire record in one rename. Keep revisions in
// arrival order and retry sharing violations for at most 155 ms.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
function publish(folder,bytes,io=fs,wait=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)){
 const target=path.join(folder,'track.bin'),stage=path.join(folder,'track-'+randomUUID()+'.part')
 const file=io.openSync(stage,'wx')
 try{
  try{io.writeFileSync(file,bytes)}finally{io.closeSync(file)}
  for(let attempt=0;;attempt++){
   try{io.renameSync(stage,target);return}
   catch(e){
    if(!['EPERM','EACCES','EBUSY'].includes(e.code)||attempt>=5)throw e
    wait(5*2**attempt)
   }
  }
 }catch(e){
  io.rmSync(stage,{force:true})
  throw e
 }
}
module.exports=publish
