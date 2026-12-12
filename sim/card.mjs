// hw/cards/<card>/card.json の結線どおりに IC の動作モデルをつないで評価する。
// loadCard は組合せ回路だけのカード、loadSeqCard は 74HC173 を含むカード（クロックの立ち上がりを 1 回ずつ進める）。
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const json = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const pinspec = part => {
  for (const d of ['hw/pinspec/', 'collection/pcb-demo/_carrier/pinspec/']) {
    if (existsSync(new URL(`${d}${part}.json`, root))) return json(`${d}${part}.json`);
  }
  throw new Error(`${part}: pinspec が無い`);
};
const gate = f => v => Object.fromEntries([1, 2, 3, 4].map(i => [`${i}Y`, f(v[`${i}A`], v[`${i}B`])]));
// ピン名（pinspec の name）→ 値 を受け取り、出力ピン名 → 値 を返す
const MODELS = {
  '74x86': gate((a, b) => a ^ b),
  '74x08': gate((a, b) => a & b),
  '74x32': gate((a, b) => a | b),
  '74x02': gate((a, b) => 1 ^ (a | b)),
  '74x283': v => {
    const w = k => [0, 1, 2, 3].reduce((r, i) => r | (v[`${k}${i}`] << i), 0), s = w('A') + w('B') + v.CIN;
    return { S0: s & 1, S1: (s >> 1) & 1, S2: (s >> 2) & 1, S3: (s >> 3) & 1, COUT: s >> 4 };
  },
};

export function loadCard(card) {
  const ics = json(`hw/cards/${card}/card.json`).components.filter(c => c.part).map(c => {
    if (!MODELS[c.part]) throw new Error(`${c.ref}: ${c.part} の動作モデルが無い`);
    const pins = Object.entries(pinspec(c.part).pins).map(([num, p]) => ({ name: p.name, dir: p.dir, net: c.pins[num] }));
    return { model: MODELS[c.part], ins: pins.filter(p => p.dir === 'input'), outs: pins.filter(p => p.dir === 'output' && p.net !== 'NC') };
  });
  // inputs: ネット名 → 0/1。戻り値は全ネットの値。値が落ち着くまで繰り返す
  return inputs => {
    const net = { GND: 0, VCC: 1, ...inputs };
    for (let pass = 0; pass <= ics.length; pass++) {
      let changed = false;
      for (const ic of ics) {
        const out = ic.model(Object.fromEntries(ic.ins.map(p => [p.name, net[p.net] ?? 0])));
        for (const p of ic.outs) if (net[p.net] !== out[p.name]) { net[p.net] = out[p.name]; changed = true; }
      }
      if (!changed) return net;
    }
    throw new Error('値が落ち着かない（帰還がある）');
  };
}

// 74HC173 を含むカード。戻り値の settle(inputs) は今の保持値で全ネットを評価し、tick(inputs) はクロックの立ち上がりを 1 回進める。
// 74HC173: CLR が H なら非同期に 0（クロックより優先）。G1_n・G2_n がどちらも L の立ち上がりで D を取り込む。M_n・N_n は L 固定だけを扱う。
// state は IC の ref → 4 ビットの保持値（1Q がビット 0）。電源投入直後の不定の中身は state に好きな値を入れて表す
export function loadSeqCard(card, state = {}) {
  const comps = json(`hw/cards/${card}/card.json`).components.filter(c => c.part);
  const pinsOf = c => Object.entries(pinspec(c.part).pins).map(([num, p]) => ({ name: p.name, dir: p.dir, net: c.pins[num] }));
  const regs = comps.filter(c => c.part === '74x173').map(c => ({ ref: c.ref, pins: Object.fromEntries(pinsOf(c).map(p => [p.name, p.net])) }));
  const ics = comps.filter(c => c.part !== '74x173').map(c => {
    if (!MODELS[c.part]) throw new Error(`${c.ref}: ${c.part} の動作モデルが無い`);
    const pins = pinsOf(c);
    return { model: MODELS[c.part], ins: pins.filter(p => p.dir === 'input'), outs: pins.filter(p => p.dir === 'output' && p.net !== 'NC') };
  });
  for (const r of regs) state[r.ref] ??= 0;
  const settle = inputs => {
    const net = { GND: 0, VCC: 1, ...inputs };
    for (const r of regs) {
      if (net[r.pins['~{M}']] || net[r.pins['~{N}']]) throw new Error(`${r.ref}: 出力制御が L 固定でない`);
      if (net[r.pins.CLR]) state[r.ref] = 0;
      for (let i = 0; i < 4; i++) if (r.pins[`${i + 1}Q`] !== 'NC') net[r.pins[`${i + 1}Q`]] = (state[r.ref] >> i) & 1;
    }
    for (let pass = 0; pass <= 4 * ics.length; pass++) {   // 1 個の IC の中でゲートが 4 段まで連なる
      let changed = false;
      for (const ic of ics) {
        const out = ic.model(Object.fromEntries(ic.ins.map(p => [p.name, net[p.net] ?? 0])));
        for (const p of ic.outs) if (net[p.net] !== out[p.name]) { net[p.net] = out[p.name]; changed = true; }
      }
      if (!changed) return net;
    }
    throw new Error('値が落ち着かない（帰還がある）');
  };
  const tick = inputs => {
    const net = settle(inputs);   // 立ち上がりの直前の値で D と書込みの許可を読む
    const next = regs.map(r => net[r.pins.CLR] ? 0 : net[r.pins['~{G1}']] || net[r.pins['~{G2}']] ? state[r.ref]
      : [0, 1, 2, 3].reduce((v, i) => v | ((net[r.pins[`${i + 1}D`]] ?? 0) << i), 0));
    regs.forEach((r, i) => { state[r.ref] = next[i]; });
    return settle(inputs);
  };
  return { settle, tick, state };
}
