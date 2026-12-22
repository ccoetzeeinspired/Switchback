// Keep the rider, trainer, original race roster, scoring and route APIs untouched.
module.exports=({read,save,dir})=>{
 const file=dir+'race.js';
 let code=read(file);
 const replace=(from,to,body)=>{
  const start=code.indexOf(from),end=code.indexOf(to,start);
  if(start<0||end<0)throw Error('Race staging changed at '+from);
  code=code.slice(0,start)+body+'\n'+code.slice(end);
 };
 replace('  function step(', '  function rank(',read('unreal/pulse/peloton.js'));
 replace('  function visible(', '  return { start, step,',read('unreal/pulse/positions.js'));
 replace('        lane: i % 2', '        profile: {',`        lane: home(i),
        // Rear rows roll in from behind the timing line.
        x: -Math.floor(i/2)*2.85, rpm: 0, surgeUntil: 0, passUntil: 0,`);
 replace('      draftTime: 0,','      peakDraft:',`      draftTime: 0, events: [], sequence: 0, nextMove: 12,
      attackCount: 0, move: null, escape: null, sprinting: false,`);
 save(file,code);
};
