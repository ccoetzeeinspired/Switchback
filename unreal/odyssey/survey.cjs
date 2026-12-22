// Extend the existing route file so that the road and the surrounding relief
// are always delivered under one revision, even across rapid track switches.
function surveyed(encode,profile){
 const route=encode(profile);
 const m=profile.survey;
 if(!m)return route;
 const {cols,rows,width,height,grid}=m;
 if(profile.cape||!Array.isArray(profile.xy)||
    ![cols,rows].every(n=>Number.isInteger(n)&&n>=2&&n<=1600)||cols*rows>1100000||
    ![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=225000)||
    typeof grid!=='string'||grid.length!==4*Math.ceil(cols*rows*2/3))
   throw Error('Invalid relief');
 const raw=Buffer.from(grid,'base64');
 if(raw.length!==cols*rows*2)throw Error('Incomplete relief');
 const head=Buffer.alloc(16);
 head.writeUInt32LE(cols);head.writeUInt32LE(rows,4);
 head.writeFloatLE(width,8);head.writeFloatLE(height,12);
 route.writeUInt32LE(3,8);
 return Buffer.concat([route,head,raw]);
}
module.exports=surveyed;
