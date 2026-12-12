// OUT 専用の表示段のモデル（docs/ARCHITECTURE.md「OUT の表示」）。論理だけを扱い、負荷・整定・実機は再現しない。
// 線の復号・検査・月令の置換は上流の正本（structure/model/gates.mjs）を使い、ここで表を持たない。
import {displayLines, linesOk, getsureiLines} from '../structure/model/gates.mjs';

export const BLANK = 0x7F;   // 負論理 2+5 線の全消灯

const lines = v => {
  if (!Number.isInteger(v) || v < 0 || v > 127) throw new RangeError('2+5 lines');
  return v;
};
// 検査を通った線だけに使う。ビット 6 が日_n、ビット 4..0 が余り X の線
const digitOf = l => 5 * (1 ^ (l >> 6)) + [0, 1, 2, 3, 4].find(x => !((l >> x) & 1));

// latch は CPU の {output, outCarry, outValid}。rxHi・rxLo は表示段が受けた置換前の 2+5 線（省くとラッチの符号を復号した線）。
// 戻り値の hi・lo は月令の並び（ビット 6 から 日_n 月_n 水_n 金_n 土_n 火_n 木_n）。
// show でないときは、桁・carry・進数の札・数字をすべて消す。displayError は表示だけの異常で、CPU の FAULT へは入れない
export function outDisplay({output, outCarry, outValid}, {radix = 'DEC', rxHi, rxLo} = {}) {
  if (!Number.isInteger(output) || output < 0 || output > 255) throw new RangeError('output latch');
  if (radix !== 'DEC' && radix !== 'HEX') throw new RangeError('radix');
  const hi = lines(rxHi ?? displayLines(output >> 4)), lo = lines(rxLo ?? displayLines(output & 15));
  const valid = outValid ? 1 : 0, ok = linesOk(hi) & linesOk(lo);   // 検査するのは消灯前の受信値
  const show = valid & ok, displayError = valid & (1 ^ ok);
  if (!show) return {empty: 1 ^ valid, show, displayError, hi: BLANK, lo: BLANK, carry: 0, label: null, numeral: null};
  const n = 10 * digitOf(hi) + digitOf(lo);
  return {
    empty: 0, show, displayError, hi: getsureiLines(hi), lo: getsureiLines(lo), carry: outCarry ? 1 : 0, label: radix,
    numeral: (radix === 'HEX' ? n.toString(16).toUpperCase() : String(n)).padStart(2, '0'),
  };
}
