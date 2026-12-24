import * as T from 'three';
import { CABINE } from '../analise/solidos.ts';
import type { Lance } from '../modelo/alturas.ts';
import type { Ligacao } from '../modelo/tipos.ts';
import { VIDRO } from './construcoes.ts';
import { malha, Molde } from './molde.ts';

const CIMENTO = '#c4b9a5', QUINA = '#e8dfcc', FERRO = '#3f6f86', AMARELO = '#ffd45e';
/** Escada, rampa ou elevador, com o pé na altura zero. enterra: quanto o corpo desce abaixo do pé. teto: até onde o elevador aparece quando os pisos de cima estão escondidos. */
export function desenharLigacao(l: Ligacao, k: Lance, enterra: number, teto = Infinity): T.Group {
  const g = new T.Group(), m = new Molde(), vidro = new Molde(); (l.forma === 'elevador' ? elevador : l.forma === 'rampa' ? rampa : escada)(l, k, enterra, m, vidro, teto);
  g.add(malha(m.geometria())); if (!vidro.vazio) { const v = malha(vidro.geometria(), VIDRO, false); v.renderOrder = 2; g.add(v); } return g;
}
function escada(l: Ligacao, k: Lance, enterra: number, m: Molde): void {
  const n = k.degraus, w = l.largura, passo = k.corre / n, d = l.profundidade / 2, corpo = (z0: number, z1: number, y: number) => { const y0 = Math.min(y - 0.24, enterra > 0 ? Math.min(0, k.sobe) - enterra : y - 0.42); m.caixa(CIMENTO, w, y - y0, z0 - z1, 0, (y + y0) / 2, (z0 + z1) / 2); };
  for (let i = 0; i < n; i++) { const y = (k.sobe * (i + 1)) / n, z0 = d - i * passo; corpo(z0, z0 - passo, y); m.caixa(QUINA, w + 0.02, 0.035, 0.06, 0, y - 0.012, z0 - 0.02); }
  if (l.patamar) corpo(d - k.corre, -d, k.sobe); if (Math.abs(k.sobe) > 0.6) corrimao(l, k, m);
}
function rampa(l: Ligacao, k: Lance, enterra: number, m: Molde): void {
  const d = l.profundidade / 2, w = l.largura / 2, z1 = d - k.corre, y1 = k.sobe, f0 = enterra > 0 ? Math.min(0, k.sobe) - enterra : -0.2, f1 = enterra > 0 ? f0 : y1 - 0.2, forma = new T.Shape([[-d, f0], [-d, 0], [-z1, y1], ...(l.patamar ? [[d, y1], [d, f1]] : [[d, f1]]), ...(f0 === f1 ? [] : [[-z1, f1]])].map(([a, b]) => new T.Vector2(a, b)));
  // A forma é o perfil de lado: a largura da rampa vira a espessura.
  m.por(new T.ExtrudeGeometry(forma, { depth: l.largura, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w, 0, 0), CIMENTO);
  const longo = Math.hypot(k.corre, k.sobe), a = Math.atan2(k.sobe, k.corre); for (const s of [-1, 1]) m.caixa(AMARELO, 0.07, 0.02, longo, s * (w - 0.08), k.sobe / 2 + 0.008, (d + z1) / 2, a); if (Math.abs(k.sobe) > 0.6) corrimao(l, k, m);
}
function corrimao(l: Ligacao, k: Lance, m: Molde): void {
  const d = l.profundidade / 2, longo = Math.hypot(k.corre, k.sobe), a = Math.atan2(k.sobe, k.corre), n = Math.max(1, Math.round(k.corre / 1.4));
  for (const s of [-1, 1]) { const x = s * (l.largura / 2 - 0.04); m.caixa(FERRO, 0.05, 0.05, longo, x, k.sobe / 2 + 0.92, d - k.corre / 2, a); for (let i = 0; i <= n; i++) m.caixa(FERRO, 0.04, 0.9, 0.04, x, (k.sobe * i) / n + 0.46, d - (k.corre * i) / n); if (l.patamar) m.caixa(FERRO, 0.05, 0.05, l.patamar, x, k.sobe + 0.92, -d + l.patamar / 2).caixa(FERRO, 0.04, 0.9, 0.04, x, k.sobe + 0.46, -d + 0.05); }
}
function elevador(l: Ligacao, k: Lance, enterra: number, m: Molde, vidro: Molde, teto: number): void {
  const w = l.largura / 2, d = l.profundidade / 2, y0 = Math.min(0, k.sobe) - enterra, inteiro = Math.max(0, k.sobe) + CABINE, y1 = Math.min(inteiro, teto), h = y1 - y0;
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.caixa(FERRO, 0.14, h, 0.14, x * (w - 0.07), y0 + h / 2, z * (d - 0.07));
  for (const x of [-1, 1]) vidro.caixa('#a8dbe8', 0.05, h, l.profundidade - 0.28, x * (w - 0.07), y0 + h / 2, 0); vidro.caixa('#a8dbe8', l.largura - 0.28, h, 0.05, 0, y0 + h / 2, -d + 0.07);
  m.caixa('#e9e2d2', l.largura - 0.34, 0.1, l.profundidade - 0.34, 0, 0.06, 0).caixa(AMARELO, l.largura - 0.3, 0.05, 0.08, 0, 0.12, d - 0.1); if (y1 > 2) m.caixa('#d8432f', l.largura - 0.3, 0.12, l.profundidade - 0.3, 0, 2.15, 0);
  if (y1 >= inteiro) m.caixa('#3a3f49', l.largura + 0.12, 0.16, l.profundidade + 0.12, 0, y1 + 0.08, 0);
}
