// One early reflection, no feedback. Preserve the original dry mix and mute path.
module.exports=source=>{
 function edit(a,b){
  if(!source.includes(a))throw Error('Missing sound hook '+a);
  source=source.replace(a,b);
 }
 edit('const voices=[];',`const voices=[];
   const wall=ctx.createDelay(.2),reflector=ctx.createBiquadFilter(),echo=ctx.createGain(),pan=ctx.createStereoPanner();
   wall.delayTime.value=.037;
   reflector.type='lowpass';reflector.frequency.value=2200;
   echo.gain.value=0;pan.pan.value=.72;
   wall.connect(reflector).connect(echo).connect(pan).connect(ctx.destination);
   voices.push(echo);`);
 edit('voices.push(gain);',`voices.push(gain);
     if(Math.abs(pan)<.25||Math.abs(pan)>.7)gain.connect(wall);`);
 edit('let muted=true;',`const foam=[voice(-.83,1.78),voice(.83,1.78)];
   let muted=true;`);
 edit('wash(coast ? .057+.022*beat:0,432+66*beat);',`const side=route.reverse?1:0;
     const cliff=route.cape&&metres>=78600&&metres<85900;
     const strength=.5+.5*Math.sin(metres*.014);
     echo.gain.setTargetAtTime(cliff?.12+.09*strength:0,ctx.currentTime,.25);
     pan.pan.setTargetAtTime(side?-.72:.72,ctx.currentTime,.18);
     wall.delayTime.setTargetAtTime(.029+.019*strength,ctx.currentTime,.28);
     const swell=Math.pow(.5+.5*Math.sin(ctx.currentTime*.91+.4*Math.sin(ctx.currentTime*.33)),3);
     wash(coast&&!side?.042+.013*beat:0,432+66*beat);
     foam.forEach((sound,i)=>sound(coast&&i===side?(side?.036:0)+.021*swell:0,720+810*swell));`);
 return source;
};
