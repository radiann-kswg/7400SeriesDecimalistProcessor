import assert from 'node:assert/strict';
import {X5Y2DP} from './cpu.mjs';
import {digitSlice, invalid} from '../structure/model/gates.mjs';
import {loadCard} from './card.mjs';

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

// 桁スライスのカード（hw/cards/digit/card.json）の結線を、上流のゲート単位モデルと全入力で照合する
const digit=loadCard('digit'), bit=(v,i)=>(v>>i)&1;
for(let v=0;v<8192;v++){
  const a=v&15,b=(v>>4)&15,[cin,k,mir,inv,ce]=[8,9,10,11,12].map(i=>bit(v,i));
  const n=digit({A_Y:bit(a,3),A_X2:bit(a,2),A_X1:bit(a,1),A_X0:bit(a,0),B_Y:bit(b,3),B_X2:bit(b,2),B_X1:bit(b,1),B_X0:bit(b,0),CIN:cin,K:k,MIR:mir,INV:inv,CE:ce});
  const g=digitSlice({a,b,cin,mir,inv,ce,lcin:k&(1^ce)});
  assert.deepEqual([(n.R_Y<<3)|(n.R_X2<<2)|(n.R_X1<<1)|n.R_X0,n.COUT,n.PAR,n.C5,n.BAD],[g.code,g.cout,g.parity,g.c5,invalid(b)]);
}
console.log('PASS: 3 programs, 7 fault paths, reset and PC wrap, digit card netlist (8192 inputs)');
