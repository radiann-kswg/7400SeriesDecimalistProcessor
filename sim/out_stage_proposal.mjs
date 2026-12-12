// OUT 専用表示段の構成案 A（hw/README.md「表示段の構成の検討」）の式を、表示段のモデル sim/display.mjs と全状態で照合する。
//   node sim/out_stage_proposal.mjs
// 案の論理の試算で、回路（card.json）の照合ではない。
import { outDisplay, BLANK } from './display.mjs';
import { getsureiLines } from '../structure/model/gates.mjs';
const nand = (...a) => a.every(Boolean) ? 0 : 1;
const digit = (d, blank) => {
  const x0 = d & 1, x1 = d >> 1 & 1, x2 = d >> 2 & 1, y = d >> 3 & 1;
  const ainv = x2 & (x1 | x0);
  let lines = 0x7F;
  if (!blank) {                       // 74HC138 G2A_n = BLANK、74HC139 G_n = BLANK
    const x = d & 7; if (x < 5) lines &= ~(1 << x);   // Y5_n〜Y7_n は未接続
    lines &= ~(y ? 0x40 : 0x20);
  }
  return { freq_n: 1 ^ ainv, lines };
};
let n = 0, kinds = { empty: 0, show: 0, err: 0 };
for (let v = 0; v < 2; v++) for (let c = 0; c < 2; c++) for (let b = 0; b < 256; b++) {
  const fh = digit(b >> 4, 1).freq_n, fl = digit(b & 15, 1).freq_n;
  const blank = nand(v, fh, fl), err_n = nand(v, blank, 1);
  const hi = digit(b >> 4, blank).lines, lo = digit(b & 15, blank).lines;
  // 灯は月令の並びへつなぎ替える。空表示 0x7F は getsureiLines が拒否しないことを前提にせず分ける
  const lamp = l => l === 0x7F ? BLANK : getsureiLines(l);
  const carryLamp = blank ? 0 : c;   // 139 の空き半分: G_n = BLANK、A = carry
  const m = outDisplay({ output: b, outCarry: c, outValid: v });
  const ok = lamp(hi) === m.hi && lamp(lo) === m.lo && carryLamp === m.carry
    && (err_n === 0) === Boolean(m.displayError) && (blank === 0) === Boolean(m.show) && (v === 0) === Boolean(m.empty);
  if (!ok) { console.log('MISMATCH', { v, c, b: b.toString(16), hi, lo, blank, err_n, m }); process.exit(1); }
  n++; if (c === 0) kinds[m.empty ? 'empty' : m.show ? 'show' : 'err']++;
}
console.log(`案 A: ${n} 状態で一致`, kinds);
