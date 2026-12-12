import assert from 'node:assert/strict';
import {X5Y2DP} from './cpu.mjs';
import {digitSlice, invalid} from '../structure/model/gates.mjs';
import {loadCard, loadSeqCard} from './card.mjs';
import {outDisplay, BLANK} from './display.mjs';
import {packDigit} from '../structure/model/decimal.mjs';
import {displayLines, getsureiLinesIn, showOut} from '../structure/model/gates.mjs';

for (const [first, second, expected, carry] of [[0x0B,0x0A,0x18,0],[0x0C,1,0x10,0],[0xCC,1,0,1]]) {
  const m=new X5Y2DP([0x1000|first,0x2000|second,0x3000,0xF000]);
  for(let i=0;i<4;i++) m.step();
  assert.deepEqual([m.output,m.outCarry,m.pc,m.halted,m.fault],[expected,carry,3,true,false]);
  assert.equal(m.outValid,1);
  m.reset(); assert.deepEqual([m.output,m.outCarry,m.outValid,m.pc,m.halted],[expected,carry,0,0,false]);  // 桁と carry は残し、有効フラグだけ 0 にする
}
for(const word of [0x1005,0x2060,0x2100,0x3001,0xF001,0x4000,undefined]){
  const m=new X5Y2DP([0x10CC,0x2001,0x3000,word]);
  for(let i=0;i<4;i++) m.step();
  assert.deepEqual([m.a,m.c,m.output,m.outCarry,m.outValid,m.pc,m.halted,m.fault],[0,1,0,1,1,3,true,true]);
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
// OUT の表示（月令配当）。期待値はここに固定し、上流の変換表から作らない
// 十進 0..9 の負論理 7 ビット（ビット 6 から 日 月 水 金 土 火 木）と、日月・行の名前
const GETSUREI=[[0x5B,'月','土'],[0x4F,'月','水'],[0x5D,'月','火'],[0x5E,'月','木'],[0x57,'月','金'],
                [0x3B,'日','土'],[0x2F,'日','水'],[0x3D,'日','火'],[0x3E,'日','木'],[0x37,'日','金']];
const ROW=['木','火','土','金','水'];   // 月令の並びのビット 0..4
const name=l=>[(l>>6)&1?'月':'日', ROW[[0,1,2,3,4].find(k=>!((l>>k)&1))]];
const digitBack=l=>{const p=getsureiLinesIn(l); return 5*(1^(p>>6))+[0,1,2,3,4].find(k=>!((p>>k)&1));};
const byte=n=>(packDigit(Math.floor(n/10))<<4)|packDigit(n%10);
const run=(rom,steps=rom.length)=>{const m=new X5Y2DP(rom); for(let i=0;i<steps;i++) m.step(); return m;};
const EMPTY={empty:1,show:0,displayError:0,hi:BLANK,lo:BLANK,carry:0,label:null,numeral:null};
const ERROR={...EMPTY,empty:0,displayError:1};

// 00〜99: 両桁の点灯位置、行・日月、数値の復元、carry
for(let n=0;n<100;n++){
  const m=run([0x1000|byte(n),0x3000,0xF000]), d=outDisplay(m), [t,u]=[Math.floor(n/10),n%10];
  assert.deepEqual([d.show,d.displayError,d.empty,d.hi,d.lo,d.carry,d.label,d.numeral],[1,0,0,GETSUREI[t][0],GETSUREI[u][0],0,'DEC',String(n).padStart(2,'0')]);
  assert.deepEqual([name(d.hi),name(d.lo)],[GETSUREI[t].slice(1),GETSUREI[u].slice(1)]);
  assert.equal(10*digitBack(d.hi)+digitBack(d.lo),n);
}
// LDI→ADD→OUT→HLT の全 10,000 組: 表示から復元した数値と carry
for(let a=0;a<100;a++) for(let b=0;b<100;b++){
  const d=outDisplay(run([0x1000|byte(a),0x2000|byte(b),0x3000,0xF000]));
  assert.deepEqual([d.show,10*digitBack(d.hi)+digitBack(d.lo),d.carry],[1,(a+b)%100,a+b>99?1:0]);
}
// 代表の遷移。[LDI, ADD, 十の位, 一の位, carry]
for(const [a,b,hi,lo,c] of [[4,0,['月','土'],['月','金'],0],[4,1,['月','土'],['日','土'],0],
                            [9,0,['月','土'],['日','金'],0],[9,1,['月','水'],['月','土'],0],
                            [8,7,['月','水'],['日','土'],0],[99,1,['月','土'],['月','土'],1]]){
  const d=outDisplay(run([0x1000|byte(a),0x2000|byte(b),0x3000,0xF000]));
  assert.deepEqual([name(d.hi),name(d.lo),d.carry],[hi,lo,c]);
}
// 58: 生コード 0x8B、左が日・土、右が日・木。HEX は数字と札だけが変わり、ラッチと五行は変わらない
{
  const m=run([0x1000|byte(58),0x3000,0xF000]), dec=outDisplay(m), hex=outDisplay(m,{radix:'HEX'});
  assert.deepEqual([m.output,name(dec.hi),name(dec.lo),dec.numeral,dec.label],[0x8B,['日','土'],['日','木'],'58','DEC']);
  assert.deepEqual([hex.numeral,hex.label,hex.hi,hex.lo,hex.carry,m.output,m.outCarry,m.outValid],['3A','HEX',dec.hi,dec.lo,dec.carry,0x8B,0,1]);
  const c=outDisplay(run([0x10CC,0x2001,0x3000,0xF000]),{radix:'HEX'});
  assert.deepEqual([c.numeral,c.carry],['00',1]);
  assert.throws(()=>outDisplay(m,{radix:'OCT'}),RangeError);
}
// 空と正常な 00 の区別。未出力（電源投入、LDI・ADD だけ、HLT）は空で、表示の異常にもならない
{
  const zero=outDisplay(run([0x1000,0x3000,0xF000]));
  assert.deepEqual([zero.show,name(zero.hi),name(zero.lo),zero.numeral],[1,['月','土'],['月','土'],'00']);
  for(const rom of [[],[0x108B],[0x108B,0x2001],[0x108B,0xF000,0x3000]]){
    const m=new X5Y2DP(rom); assert.deepEqual(outDisplay(m),EMPTY);
    for(let i=0;i<rom.length;i++){m.step(); assert.deepEqual(outDisplay(m),EMPTY);}
  }
}
// リセット: 出力ラッチの値を残したまま消灯し、次の正常な OUT で再び表示する。OUT と重なったらリセットが勝つ
{
  const m=run([0x108B,0x3000,0x1000,0x3000,0xF000],2);
  assert.equal(outDisplay(m).numeral,'58');
  m.reset(); assert.deepEqual([m.output,m.outCarry,m.outValid,outDisplay(m)],[0x8B,0,0,EMPTY]);
  m.step(); assert.deepEqual(outDisplay(m),EMPTY);            // LDI 58: まだ空
  m.step(); assert.equal(outDisplay(m).numeral,'58');         // 初回の OUT へ進める（表示の検査で止まらない）
  assert.deepEqual([m.halted,m.fault],[false,false]);
  const r=run([0x108B,0x3000,0x1000,0x3000],3);               // 次の一歩は OUT 00
  r.step(true); assert.deepEqual([r.pc,r.a,r.output,r.outValid,outDisplay(r)],[0,0,0x8B,0,EMPTY]);
  const p=run([0x108B],1); p.output=0x8B; p.pc=1; p.rom[1]=0x3000;
  p.a=0x10; p.step(true); assert.deepEqual([p.output,p.outValid],[0x8B,0]);  // OUT の取り込みも行わない（A の 0x10 は入らない）
}
// 正常な OUT 58 の後: LDI・ADD・HLT・無効命令は出力ラッチと表示を変えない
for(const tail of [[0x1000],[0x1000,0x2001],[0xF000],[0x1000,0x4000],[0x1000,0x3001],[0x1000,undefined]]){
  const m=run([0x108B,0x3000,...tail]), d=outDisplay(m);
  assert.deepEqual([m.output,m.outCarry,m.outValid,d.show,d.numeral,name(d.hi),name(d.lo)],[0x8B,0,1,1,'58',['日','土'],['日','木']]);
}
// 出力バイト 256 通り × 有効フラグ 2 値: 空 256、有効 100、異常 156。空のときは異常を出さない
{
  const count={empty:0,show:0,error:0};
  for(let v=0;v<512;v++){
    const d=outDisplay({output:v&255,outCarry:1,outValid:v>>8});
    assert.equal(d.empty+d.show+d.displayError,1);
    if(!d.show) assert.deepEqual(d,d.empty?EMPTY:ERROR);
    count[d.empty?'empty':d.show?'show':'error']++;
  }
  assert.deepEqual(count,{empty:256,show:100,error:156});
}
// 受けた線の破損: 片桁だけの破損（全 2+5 線の 128 状態）と全消灯。異常なら両桁・carry・札・数字を消す
{
  const latch={output:0x8B,outCarry:1,outValid:1}, good=displayLines(0xB);
  let bad=0;
  for(let l=0;l<128;l++) for(const side of ['rxHi','rxLo']){
    const d=outDisplay(latch,{[side]:l});
    if(d.show) assert.equal(GETSUREI.some(g=>g[0]===d[side==='rxHi'?'hi':'lo']),true); else {assert.deepEqual(d,ERROR); bad++;}
  }
  assert.equal(bad,2*118);
  assert.deepEqual(outDisplay(latch,{rxLo:good&~1}),ERROR);              // 五行が 2 本
  assert.deepEqual(outDisplay(latch,{rxHi:BLANK,rxLo:BLANK}),ERROR);     // 有効なのに全消灯
  assert.deepEqual(outDisplay({...latch,outValid:0},{rxHi:BLANK,rxLo:BLANK}),EMPTY);  // 未出力の全消灯は空
  assert.throws(()=>outDisplay(latch,{rxLo:128}),RangeError);
  assert.throws(()=>outDisplay({...latch,output:256}),RangeError);
}
// 上流の表示段カード show（モデルは showOut）を二桁ぶん、check なし（AOK を LOK へ）でたすきにつないだ構成が、
// 表示段のモデルと一致する: 出力バイト 256 通り × 有効フラグ 2 値。両桁の灯、表示、表示の異常
for(let v=0;v<512;v++){
  const output=v&255, outValid=v>>8, code=[output>>4, output&15];
  const sh=code.map(c=>showOut({code:c, valid:outValid}).sh_n);   // SH_n は SHX_n に依らない
  const [hi, lo]=code.map((c, i)=>showOut({code:c, valid:outValid, shx_n:sh[1-i]}));
  const m=outDisplay({output, outCarry:0, outValid});
  assert.equal(hi.lamps_n, m.hi); assert.equal(lo.lamps_n, m.lo);
  assert.equal(1^(hi.sh_n|lo.sh_n), m.show);
  assert.equal(1^(hi.derr_n&lo.derr_n), m.displayError);
}

// 出力ラッチのカード（hw/cards/out/card.json）の結線を、命令単位モデルの出力ラッチと照合する。
// カードの O・O_C・VALID を上流の showOut 二桁（check なし、たすき）へつなぎ、灯と carry の灯を表示段のモデルと比べる
{
  const pins=(a, c)=>({A0_X0:a&1, A0_X1:a>>1&1, A0_X2:a>>2&1, A0_Y:a>>3&1, A1_X0:a>>4&1, A1_X1:a>>5&1, A1_X2:a>>6&1, A1_Y:a>>7&1, C:c});
  const read=n=>({output:n.O0_X0|n.O0_X1<<1|n.O0_X2<<2|n.O0_Y<<3|n.O1_X0<<4|n.O1_X1<<5|n.O1_X2<<6|n.O1_Y<<7, outCarry:n.O_C, outValid:n.VALID});
  // カードと show 二桁をつないだときの値。SH_n はカードの入力なので、show を先に評価して戻す
  const chain=(card, inputs, clock)=>{
    let n=card[clock?'tick':'settle']({...inputs, SH0_n:1, SH1_n:1});
    const l=read(n), code=[l.output&15, l.output>>4];
    const sh=code.map(c=>showOut({code:c, valid:l.outValid}).sh_n);
    const [lo, hi]=code.map((c, i)=>showOut({code:c, valid:l.outValid, shx_n:sh[1-i]}));
    n=card.settle({...inputs, SH0_n:lo.sh_n, SH1_n:hi.sh_n});
    return {latch:l, hi:hi.lamps_n, lo:lo.lamps_n, carry:n.CARRY_ON, dec:n.SHOW, derr:1^(hi.derr_n&lo.derr_n)};
  };
  const same=(got, latch)=>{
    const m=outDisplay(latch);
    assert.deepEqual(got.latch, latch);
    assert.deepEqual([got.hi, got.lo, got.carry, got.derr], [m.hi, m.lo, m.carry, m.displayError]);
    assert.equal(got.dec, m.label==='DEC' ? 1 : 0);   // 進数の札 DEC の灯。空と異常では消える
  };
  // 全状態: A の 256 通り × C × 取り込みの条件（OUTLD_n・WINH・CLR）。直前の保持値は 4 通り（不定の中身を含む）
  let cases=0;
  const all=loadSeqCard('out');   // 読み込みは 1 回。場合ごとに保持値だけを入れ直す
  for(const before of [{U1:0,U2:0,U3:0,U5:0},{U1:0xB,U2:0x8,U3:0,U5:1},{U1:0xF,U2:0x5,U3:1,U5:1},{U1:0x7,U2:0xE,U3:1,U5:0}])
    for(let a=0;a<256;a++) for(let c=0;c<2;c++) for(let ctl=0;ctl<8;ctl++){
      const OUTLD_n=ctl&1, WINH=ctl>>1&1, CLR=ctl>>2;
      const card=all; Object.assign(card.state, before);
      const old=read(card.settle({...pins(a, c), OUTLD_n:1, WINH:0, CLR:0, SH0_n:1, SH1_n:1}));
      // CLR は OUT_VALID のビットにだけ入る。桁と carry は CLR に関わらず取り込みの条件だけで決まる（リセットと OUT が重なると
      // 取り込まれるが、OUT_VALID が 0 なので表示は空。命令単位モデルの step(true) は取り込まない。差は表示に現れない）
      const kept=OUTLD_n||WINH ? old : {output:a, outCarry:c, outValid:1};
      const want={...kept, outValid:CLR ? 0 : kept.outValid};
      if(CLR) assert.deepEqual(outDisplay(want), EMPTY);
      same(chain(card, {...pins(a, c), OUTLD_n, WINH, CLR}, true), want);
      cases++;
    }
  assert.equal(cases, 16384);
  // 通し: 投入（中身は不定、CLR が H）→ 消灯 → 最初の OUT 58 → 十の位が無効（表示の異常）→ リセット → OUT 00 と carry
  const card=loadSeqCard('out', {U1:0x7, U2:0xD, U3:1, U5:1}), idle={OUTLD_n:1, WINH:0, CLR:0};
  let g=chain(card, {...pins(0, 0), ...idle, CLR:1}, false);
  assert.deepEqual([g.latch.outValid, g.hi, g.lo, g.carry, g.derr], [0, BLANK, BLANK, 0, 0]);
  g=chain(card, {...pins(0x8B, 0), ...idle}, true);                       // OUT なしの立ち上がり: 空のまま
  assert.deepEqual([g.latch.outValid, g.hi, g.lo, g.derr], [0, BLANK, BLANK, 0]);
  g=chain(card, {...pins(0x8B, 0), ...idle, OUTLD_n:0}, true);            // 最初の OUT 58
  assert.deepEqual([g.latch.output, g.hi, g.lo, g.carry, g.dec, g.derr], [0x8B, 0x3B, 0x3E, 0, 1, 0]);
  g=chain(card, {...pins(0x10, 1), ...idle, OUTLD_n:0, WINH:1}, true);    // 故障のサイクル: 取り込まない
  assert.deepEqual([g.latch.output, g.hi, g.lo], [0x8B, 0x3B, 0x3E]);
  card.state.U2=0x5;                                                      // 十の位のラッチが無効な符号に化けた
  g=chain(card, {...pins(0, 0), ...idle}, false);
  assert.deepEqual([g.hi, g.lo, g.carry, g.dec, g.derr], [BLANK, BLANK, 0, 0, 1]);
  g=chain(card, {...pins(0x8B, 1), ...idle, OUTLD_n:0, CLR:1}, true);     // リセットと OUT が重なる: リセットが勝つ
  assert.deepEqual([g.latch, g.hi, g.lo, g.dec, g.derr], [{output:0x8B, outCarry:1, outValid:0}, BLANK, BLANK, 0, 0]);   // 表示は空のまま
  card.state.U1=0xB; card.state.U2=0x8; card.state.U3=0; card.state.U5=1;
  g=chain(card, {...pins(0, 0), ...idle, CLR:1}, true);                   // 58 を表示中のリセット: 値を残して消える
  assert.deepEqual([g.latch, g.hi, g.lo, g.dec, g.derr], [{output:0x8B, outCarry:0, outValid:0}, BLANK, BLANK, 0, 0]);
  g=chain(card, {...pins(0, 1), ...idle, OUTLD_n:0}, true);               // 99+01 の結果: 00 と carry
  assert.deepEqual([g.latch.output, g.hi, g.lo, g.carry, g.derr], [0, 0x5B, 0x5B, 1, 0]);
}
console.log('PASS: 3 programs, 7 fault paths, reset and PC wrap, digit card netlist (8192 inputs), OUT display in getsurei rows (00-99, 10000 sums, 512 latch states, 256 line faults, upstream show card pair in 512 states, out card netlist (16384 cases and a power-on run, DEC lamp))');
