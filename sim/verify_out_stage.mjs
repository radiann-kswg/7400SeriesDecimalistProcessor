// 1 枚の基板に載せる out と show 二桁を、コネクタから灯まで照合する。
import assert from 'node:assert/strict';
import {outDisplay} from './display.mjs';
import {readFileSync} from 'node:fs';
import {loadUnit, showCards, timing, cardWave} from '../structure/model/index.mjs';
const readCard = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const card = readCard('../hw/cards/out/card.json');
const nets = Object.fromEntries(card.connector.signals.map(n => [n, n.replace(/^A([01])_/, 'Q$1_')]));
const stages = [{card, name:'out', nets}, ...showCards(2, {check:false})];

// 二桁の演算部に接続したときの負荷と最大遅延。外部ドライバの遅延は含まない。
const t = timing(2, {loadCorrection:true, extraCards:stages});
assert.deepEqual([t.reg.worst.need, t.ext.worst.need], [557, 508]);
for (const [name, pf, ns] of [
  ['WINH',50,214], ['CLR',50,35], ['out.OUT_INH',50,239], ['VALID',30,29],
  ['out.SHOW',40,165], ['out.DEC_ON',40,190], ['out.CARRY_ON',40,211],
]) assert.deepEqual([t.loads[name].pf, t.reg.at[name]], [pf, ns], name);
for (const n of ['CLK','OUTLD_n','C']) {
  const pf = 10 + 10 * t.fanout[n].length;
  assert.equal(pf, {CLK:80, OUTLD_n:50, C:20}[n], n);
}
const inhibit = t.reg.sinks.filter(s => s.net === 'out.OUT_INH');
assert.deepEqual(inhibit.map(s => s.need), [264,264,264,264]);

const show = readCard('../structure/hw/cards/show/card.json');
const led = Object.fromEntries(show.components.filter(c => c.kind === 'LED').map(c => [c.ref,c.pins[2]]));
const outputs = stages.slice(1).map(({nets:s}, i) => {
  const jack = show.connector.signals.map(n => s[n]);
  const out = card.connector.signals.map(n => nets[n]);
  assert.deepEqual(jack.slice(2,6), out.slice(15+4*i,19+4*i));
  assert.deepEqual(jack.slice(6,12), [out[24], 'LOK'+i, out[26-i], out[25+i], 'DERR'+i+'_n', 'LOK'+i]);
  assert.equal(t.loads[out[25+i]].pf, 40);
  assert.equal(t.reg.at[jack[10]], 142);
  // 2+5 線のビット 0 から 木、火、土、金、水、月、日。D1〜D7 の陰極を読む。
  return [3,4,5,6,7,1,2].map(d => {
    const pin = s[led['D'+d]];
    assert.equal(t.reg.at[pin], 180);
    return pin;
  });
});
for (const [ref, driver] of [['1','CARRY_ON'], ['2','DEC_ON']]) {
  const part = id => card.components.find(c => c.ref === id).pins;
  assert.equal(part('R'+ref)[1], driver);
  assert.equal(part('R'+ref)[2], part('D'+ref)[1]);
  assert.equal(part('D'+ref)[2], 'GND');
}

const circuit = loadUnit(stages);
const data = (a, C) => Object.fromEntries([['C', C], ...Array.from({length:8}, (_,i) =>
  ['Q'+(i>>2)+'_'+['X0','X1','X2','Y'][i%4], a>>i&1])]);
const inputs = {...data(0,0), CLK:0, CLR:0, WINH:0, OUTLD_n:1};
const state = (a,c,v) => ({'out.U1':a&15, 'out.U2':a>>4, 'out.U3':c, 'out.U5':v});
function verify(n, output, outCarry, outValid) {
  const m = outDisplay({output, outCarry, outValid});
  const lamps = outputs.map(pins => pins.reduce((word,p,b) => word | (n[p]<<b), 0));
  assert.deepEqual(lamps, [m.lo,m.hi]);
  assert.deepEqual([n['out.DEC_ON'], n['out.CARRY_ON'], 1^(n.DERR0_n & n.DERR1_n)],
    [m.show, m.carry, m.displayError]);
  // 空表示中にも保持している桁・carry を照合する。
  for (const [pin,value] of Object.entries(data(output,outCarry)))
    assert.equal(n[pin === 'C' ? 'O_C' : pin.replace('Q','O')], value, pin);
  assert.equal(n.VALID, outValid);
}
for (let a=0; a<256; a++) for (const c of [0,1]) for (const v of [0,1])
  verify(circuit.settle(inputs, state(a,c,v)), a,c,v);

// OUT カードの入力を試験用に直接駆動。制御とデータは CK の 100 ns 前から安定させる。
const wave = cardWave(circuit, {...inputs, CLR:1}, state(5,1,1));
verify(wave.initial, 5,1,0);
function cycle(t0, a, c, controls, expected) {
  wave.advance(t0-100, {...data(a,c), OUTLD_n:0, WINH:0, CLR:0, ...controls});
  wave.advance(t0, {CLK:1});
  verify(wave.advance(t0+211), ...expected);
  wave.advance(t0+500, {CLK:0});
}
cycle(1000, 0,1, {}, [0,1,1]);
assert.deepEqual(wave.transitions.DERR0_n, [{t:1073,v:0},{t:1142,v:1}]);
cycle(2000, 0x8B,0, {}, [0x8B,0,1]);  // 58
cycle(3000, 0,1, {WINH:1}, [0x8B,0,1]);
cycle(4000, 0,1, {OUTLD_n:1}, [0x8B,0,1]);
cycle(5000, 0x50,1, {}, [0x50,1,1]);  // 故障注入。上位桁が無効
cycle(6000, 0,0, {CLR:1}, [0x50,1,0]);
cycle(7000, 0,1, {}, [0,1,1]);
wave.advance(7700, {CLR:1});
verify(wave.advance(8000), 0,1,0);    // CK を止めたまま消灯
console.log('PASS: out + show x2, 1024 states, 7 cycles and async reset, CK to DERR/lamps/DEC/carry 142/180/190/211 ns');
