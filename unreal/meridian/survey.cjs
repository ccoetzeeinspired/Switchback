// The only path component passed to Unreal is a locally generated digest.
// Key the imagery by the exact land-cover/elevation cells sent by the phone.
const {createHash}=require('node:crypto')
function id(bytes,offset){
 return createHash('sha256').update(bytes.subarray(offset,offset+8)).update(bytes.subarray(offset+16)).digest('hex').slice(0,32)
}
function extend(original){
 return (encode,profile)=>{
  const data=original(encode,profile)
  if(!profile.survey)return data
  return Buffer.concat([data,Buffer.from(id(data,12+profile.z.length*12),'ascii')])
 }
}
module.exports={extend,id}
