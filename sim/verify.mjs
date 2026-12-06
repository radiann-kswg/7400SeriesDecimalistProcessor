import assert from 'node:assert/strict';
import {X5Y2DP} from './cpu.mjs';

for (const [first, second, expected, carry] of [[0x0B,0x0A,0x18,0],[0x0C,1,0x10,0],[0xCC,1,0,1]]) {
  const m=new X5Y2DP([0x1000|first,0x2000|second,0x3000,0xF000]);
  for(let i=0;i<4;i++) m.step();
  assert.deepEqual([m.output,m.outCarry,m.pc,m.halted,m.fault],[expected,carry,3,true,false]);
  m.reset(); assert.deepEqual([m.output,m.outCarry,m.pc,m.halted],[0,0,0,false]);
}
for(const word of [0x1005,0x2060,0x2100,0x3001,0xF001,0x4000,undefined]){
  const m=new X5Y2DP([0x10CC,0x2001,0x3000,word]);
  for(let i=0;i<4;i++) m.step();
  assert.deepEqual([m.a,m.c,m.output,m.outCarry,m.pc,m.halted,m.fault],[0,1,0,1,3,true,true]);
}
const wrap=new X5Y2DP(Array(16).fill(0x1000));
for(let i=0;i<16;i++) wrap.step();
assert.equal(wrap.pc,0);
console.log('PASS: 3 programs, 7 fault paths, reset and PC wrap');
