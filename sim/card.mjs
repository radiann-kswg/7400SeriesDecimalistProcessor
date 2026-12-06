// hw/cards/<card>/card.json の結線どおりに IC の動作モデルをつないで評価する（組合せ回路のみ）。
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
