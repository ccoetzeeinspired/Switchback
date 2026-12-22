const fs=require('node:fs'),path=require('node:path');
const {drag}=require('../forge/solve.cjs');
// Representative top sections in millimetres, fore-aft chord and thickness.
const shapes=[[48,17],[25,25],[32,28]];
const table=shapes.map(shape=>[0,5,10,15,20].map(yaw=>drag(shape,yaw)));
fs.writeFileSync(path.join(__dirname,'bars.json'),JSON.stringify(table)+'\n');
