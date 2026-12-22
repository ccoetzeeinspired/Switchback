'use strict';
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const asset = path.resolve(__dirname, '../../out/Apex90/Saved/athlete.bin');
const header = 16, stride = 12, phases = 20, units = 10000;
const metres = n => Number((n / units).toFixed(5));

function verify(b) {
  assert.ok(b.length >= header && b.toString('latin1', 0, 4) === 'SB90', 'SB90 header');
  const vertices = b.readUInt32LE(4), count = b.readUInt32LE(8);
  assert.equal(b.readUInt32LE(12), phases, 'samples per revolution');
  assert.ok(vertices >= 3 && count >= 3 && count % 3 === 0, 'triangle list');
  const firstIndex = header + vertices * 4, firstPose = firstIndex + count * 4;
  const frame = vertices * stride;
  assert.equal(b.length, firstPose + 2 * phases * frame, 'exact byte count');
  const roles = [0, 0, 0, 0], used = new Uint8Array(vertices);
  for (let i = 0; i < vertices; i++) {
    const role = b[header + i * 4 + 3];
    if (role > 3) assert.fail('invalid colour role at vertex ' + i);
    roles[role]++;
  }
  for (let offset = firstIndex; offset < firstPose; offset += 12) {
    const a = b.readUInt32LE(offset), c = b.readUInt32LE(offset+4), d = b.readUInt32LE(offset+8);
    assert.ok(Math.max(a,c,d) < vertices, 'triangle index out of range');
    assert.ok(a !== c && c !== d && d !== a, 'repeated index in triangle');
    used[a] = used[c] = used[d] = 1;
  }
  const clips = [];
  let transition = 0, minNormal = Infinity, maxNormal = 0;
  const read = offset => b.readInt16LE(offset);
  const distance2 = (i,j) => (read(i)-read(j))**2 + (read(i+2)-read(j+2))**2 + (read(i+4)-read(j+4))**2;
  for (let clip = 0; clip < 2; clip++) {
    const low = [Infinity,Infinity,Infinity], high = low.map(x => -x);
    let maxStep = 0, seam = 0, total = 0, maxEdge = 0;
    for (let f = 0; f < phases; f++) {
      const start = firstPose + (clip * phases + f) * frame;
      const next = f === phases - 1 ? start - (phases-1) * frame : start + frame;
      let largest = 0, bottom = Infinity, top = -Infinity;
      // A valid index can still connect an unrelated body part after a re-export.
      for (let offset = firstIndex; offset < firstPose; offset += 12) {
        const a = start + stride*b.readUInt32LE(offset);
        const c = start + stride*b.readUInt32LE(offset+4);
        const d = start + stride*b.readUInt32LE(offset+8);
        maxEdge = Math.max(maxEdge,distance2(a,c),distance2(c,d),distance2(d,a));
      }
      for (let v = 0; v < vertices; v++) {
        const i = start + v * stride;
        const normal = Math.hypot(read(i+6), read(i+8), read(i+10)) / 32767;
        if (Math.abs(normal-1) > .005) assert.fail('non-unit normal at pose ' + f + ', vertex ' + v);
        minNormal = Math.min(minNormal,normal);
        maxNormal = Math.max(maxNormal,normal);
        if (!used[v]) continue;
        for (let axis = 0; axis < 3; axis++) {
          const p = read(i + axis*2);
          low[axis] = Math.min(low[axis],p);
          high[axis] = Math.max(high[axis],p);
        }
        bottom = Math.min(bottom,read(i+4));
        top = Math.max(top,read(i+4));
        const step = distance2(i,next + v*stride);
        total += step;
        largest = Math.max(largest,step);
        if (clip) transition = Math.max(transition,distance2(i,i-phases*frame));
      }
      // Broad bicycle-space limits catch swapped axes and metre/cm mistakes.
      assert.ok(bottom > -500 && bottom < 6000 && top > 11500 && top < 21500, 'vertical bounds at phase ' + f);
      // Include sample 19 -> 0. A 170 mm crank travels about 53 mm per sample.
      assert.ok(largest > 100**2 && largest < 1800**2, 'frozen pose or jump at phase ' + f);
      maxStep = Math.max(maxStep,largest);
      if (f === phases-1) seam = largest;
    }
    assert.ok(low[0] > -10000 && high[0] < 11000 && low[1] > -6000 && high[1] < 6000, 'horizontal bounds');
    assert.ok(maxEdge < 3000**2, 'implausible triangle edge');
    clips.push({name:clip?'standing':'seated', minM:low.map(metres), maxM:high.map(metres), maxEdgeM:metres(Math.sqrt(maxEdge)),
      maxStepM:metres(Math.sqrt(maxStep)), wrapStepM:metres(Math.sqrt(seam)),
      rmsStepM:metres(Math.sqrt(total / (phases * used.reduce((s,v) => s+v,0))))});
  }
  assert.ok(transition > 100**2 && transition < 5000**2, 'missing or mismatched standing cycle');
  return {bytes:b.length, vertices, triangles:count/3, roles, unused:vertices-used.reduce((s,v)=>s+v,0),
    minNormal, maxNormal, maxPoseChangeM:metres(Math.sqrt(transition)), clips};
}

function fixture() {
  const b = Buffer.alloc(72 + 2*phases*8*stride);
  b.write('SB90');
  [8, 6, phases].forEach((n,i)=>b.writeUInt32LE(n,4+i*4));
  [0,1,2,3].forEach(i=>b[19+i*4]=i);
  [0,1,2,4,5,6].forEach((n,i)=>b.writeUInt32LE(n,48+i*4));
  for (let f=0; f<2*phases; f++) for (let v=0; v<8; v++) {
    const i=72+(8*f+v)*stride, angle=2*Math.PI*f/phases;
    b.writeInt16LE(1000*Math.cos(angle),i);
    b.writeInt16LE(v%2?800:-800,i+2);
    b.writeInt16LE((v<4?2000:15000)+v*200+1000*Math.sin(angle)+(f>=phases?500:0),i+4);
    b.writeInt16LE(32767,i+6);
  }
  return b;
}

test('SB90 rejects malformed sizes, colours, triangles, vectors and a broken loop',()=>{
  const b=fixture();
  assert.equal(verify(b).maxPoseChangeM,.05);
  assert.throws(()=>verify(b.subarray(0,-1)),/byte count/);
  for (const [offset,n,error] of [[0,0,/header/],[12,21,/samples/],[19,4,/role/],[48,8,/range/],[48,4,/edge/],[48,1,/repeated/],[78,0,/normal/]]) {
    const bad=Buffer.from(b);
    bad[offset]=n;
    if (offset===78) bad[79]=0;
    assert.throws(()=>verify(bad),error);
  }
  // A gradual drift leaves adjacent poses smooth but breaks the wrap.
  for(let f=0; f<phases; f++) b.writeInt16LE(150*f+1000,72+f*8*stride);
  assert.throws(()=>verify(b),/jump at phase 19/);
});
test('local athlete export has two coherent pedal cycles',{
  skip:process.env.NODE_TEST_CONTEXT && !fs.existsSync(asset) ? 'Run export first' : false
},t=>t.diagnostic(JSON.stringify(verify(fs.readFileSync(asset)))));
