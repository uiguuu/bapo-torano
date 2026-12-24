// Varre os números do boneco na escadaria: quanto desce, quantas voltas dá, quanto dura.
import './base.ts';
import { ESCADARIA } from '../src/cenas/escadaria.ts';
import { padroes } from '../src/cenas/cena.ts';
import { BONECO } from '../src/fisica/boneco.ts';
import { girar, ponto, v3 } from '../src/fisica/contas.ts';
import { Sessao } from '../src/fisica/sessao.ts';
export function medir(mexe: Partial<typeof BONECO>, extra: Record<string, number> = {}) {
  const antes = { ...BONECO }; Object.assign(BONECO, mexe); let desce = 0, voltas = 0, dura = 0, n = 0, chegou = 0;
  for (const jeito of [0, 1, 2]) for (const forca of [2.5, 3.5, 5]) {
    const s = new Sessao(ESCADARIA, { ...padroes(ESCADARIA), jeito, forca, ...extra }); s.mandar({ t: 'disparar' });
    const b = s.mundo.bonecos[0], y0 = b.tronco.p.y; let i = 0, soma = 0, ant = girar(b.tronco.q, v3(0, 1, 0));
    for (; i < 900; i++) { s.avancar(); const u = girar(b.tronco.q, v3(0, 1, 0)); soma += Math.acos(Math.max(-1, Math.min(1, ponto(u, ant)))); ant = u; if (i > 60 && b.lista.every((c) => c.dorme)) break; }
    const d = (y0 - b.tronco.p.y) / y0; desce += d; chegou += d > 0.8 ? 1 : 0; voltas += soma / 6.283; dura += (i - 60) / 60; n++; s.mundo.descartar();
  }
  Object.assign(BONECO, antes);
  return { desce: (desce / n).toFixed(2), chegou: `${chegou}/${n}`, voltas: (voltas / n).toFixed(2), dura: (dura / n).toFixed(1) };
}
if (process.argv[1].endsWith('tombo.ts')) {
  const B = { atrito: 0.45, amortece: 0.15, quique: 0.15, quiqueCabeca: 0.3, rodopio: 0.6, mola: 300, freio: 5, freio0: 0.8 };
  const L: [string, Partial<typeof BONECO>, Record<string, number>?][] = [['atual', {}], ['B', B], ['B encolhe', { ...B, encolhe: 1 }], ['B encolhe atrito.7', { ...B, encolhe: 1, atrito: 0.7 }], ['B encolhe giro1.2', { ...B, encolhe: 1, rodopio: 1.2 }], ['B enc firme80', { ...B, encolhe: 1 }, { firmeza: 80 }], ['B enc mole', { ...B, encolhe: 1 }, { firmeza: 0 }], ['B enc quique.3', { ...B, encolhe: 1, quique: 0.3 }]];
  for (const [n, m, e] of L) console.log(n.padEnd(18), medir(m, e));
}
