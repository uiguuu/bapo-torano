import type { Trecho } from '../../sim/bairro/tipos.ts';
import { ALTO, ARRIMOS, LIMITE } from '../../sim/ladeira/terreno.ts';
import type { Planta, Ret } from '../../sim/planta.ts';
import type { Molde } from '../malha.ts';

/** Paredes cortadas como maquete, muros de arrimo com guarda-corpo e a fachada embaixo do bar. */

const ALTA = 2.75, MURETA = 0.55, COLUNA = 1.46;
interface Pintura { parede: string; barra: string; topo: string }
const COR: Record<'padaria' | 'bar' | 'oficina' | 'mercadinho', Pintura> = {
  padaria: { parede: '#f3c98b', barra: '#b5562c', topo: '#8c4f2b' }, bar: { parede: '#f6d9a0', barra: '#1f8f8a', topo: '#8c4f2b' },
  oficina: { parede: '#cfd6dc', barra: '#2f5d8c', topo: '#33475c' }, mercadinho: { parede: '#f7e2d6', barra: '#c8362a', topo: '#a02a20' },
};
const corDe = (x: number, z: number): Pintura => (z > 10 ? (x < 0 ? COR.oficina : COR.mercadinho) : x < -8 ? COR.padaria : COR.bar);
const REBOCO = '#e8dcc6', SOMBRA = '#cbbda3', FERRO = '#3d5a6b';

function parede(m: Molde, r: Trecho): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, y = r.base ?? 0, c = corDe(x, z), h = r.baixa ? MURETA : ALTA;
  m.caixa(c.parede, w, h, d, x, y + h / 2, z).caixa(c.barra, w + 0.02, r.baixa ? 0.2 : 0.95, d + 0.02, x, y + (r.baixa ? 0.1 : 0.475), z).caixa(c.topo, w + 0.06, 0.08, d + 0.08, x, y + h + 0.03, z);
  if (!r.baixa) return;
  const pontas = r.eixo === 'x' ? [[r.x0 + 0.07, z], [r.x1 - 0.07, z]] : [[x, r.z0 + 0.07], [x, r.z1 - 0.07]];
  for (const [px, pz] of pontas) m.caixa(c.topo, r.eixo === 'x' ? 0.18 : 0.36, COLUNA, r.eixo === 'x' ? 0.36 : 0.18, px, y + COLUNA / 2, pz);
}

/** Muro de arrimo do chão de baixo até o de cima. Com guarda-corpo, ganha postes finos e corrimão que não escondem ninguém. */
export function arrimo(m: Molde, r: Ret): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, grade = r.nome === 'guarda-corpo', topo = r.h - (grade ? 0.95 : -0.05), aoLongo = w > d;
  m.caixa(REBOCO, w + 0.03, topo + 0.3, d + 0.03, x, topo / 2 - 0.15, z).caixa(SOMBRA, w + 0.03, 0.09, d + 0.06, x, topo, z);
  if (!grade) return;
  const comp = aoLongo ? w : d, n = Math.max(1, Math.round(comp / 1.1));
  for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (comp - 0.06); m.caixa(FERRO, 0.05, 0.9, 0.05, x + (aoLongo ? u : 0), topo + 0.45, z + (aoLongo ? 0 : u)); }
  for (const y of [0.45, 0.9]) m.caixa(y > 0.5 ? '#e9b44c' : FERRO, aoLongo ? w : 0.06, 0.05, aoLongo ? 0.06 : d, x, topo + y, z);
}

/** Embaixo do bar: portas de aço, uma janelinha e a porta de quem mora ali. Só pintura, ninguém entra. */
function fachada(m: Molde, alt: (x: number, z: number) => number): void {
  const z = 4.36;
  const aco = (x: number, w: number, h: number, cor: string) => { const y = alt(x, 5) - 0.02; m.caixa('#7a6a58', w + 0.2, h + 0.1, 0.05, x, y + h / 2, z).caixa(cor, w, h, 0.07, x, y + h / 2, z); for (let k = 0.18; k < h; k += 0.2) m.caixa('#ffffff', w - 0.06, 0.025, 0.075, x, y + k, z); };
  aco(6.5, 1.9, 1.95, '#5fa3a0'); aco(10.6, 1.7, 1.95, '#d98a4a'); aco(3.6, 1.4, 1.75, '#c46a58');
  const y = alt(8.6, 5); m.caixa('#7a4022', 0.8, 1.7, 0.08, 8.6, y + 0.85, z).bola('#e9b44c', 0.05, 8.88, y + 0.85, z + 0.06).caixa('#7a4022', 1.0, 0.1, 0.1, 8.6, y + 1.76, z);
  for (const x of [1.4, -0.4]) m.caixa('#7a4022', 0.9, 0.7, 0.06, x, 2.45, z).caixa('#9fd3e3', 0.76, 0.56, 0.08, x, 2.45, z).caixa('#7a4022', 0.05, 0.56, 0.1, x, 2.45, z);
  m.caixa(COR.bar.barra, 16.3, 0.14, 0.06, 3.95, ALTO - 0.16, z);
}

/** Casinhas do morro atrás dos comércios. Só fundo: ninguém chega lá. */
export function casario(m: Molde, r: Ret): void {
  const TINTAS = ['#e88f6a', '#8fc4b0', '#f2c86a', '#9db9e0', '#e6a5b8', '#d9d2c0'], n = Math.round((r.x1 - r.x0) / 2.6), w = (r.x1 - r.x0) / n, base = r.base ?? 0, d = r.z1 - r.z0, z = (r.z0 + r.z1) / 2;
  for (let i = 0; i < n; i++) {
    const x = r.x0 + (i + 0.5) * w, h = 2.9 + ((i * 7) % 4) * 0.28, k = Math.round(x + 50) % 6;
    m.caixa(TINTAS[(i * 5 + k) % 6], w - 0.05, h, d - 0.3, x, base + h / 2, z);
    if (i % 3 === 1) { m.caixa('#cfc6b6', w * 0.96, 0.1, d - 0.2, x, base + h, z).tubo('#3f7fd0', 0.42, 0.36, 0.6, x + 0.2, base + h + 0.34, z, 0, 0, 0, 10); for (const s of [-1, 1]) m.caixa('#b9704a', 0.06, 0.5, 0.06, x + s * w * 0.42, base + h + 0.25, z + d * 0.38); }
    else { m.caixa('#b9563a', w * 1.02, 0.12, d * 0.62, x, base + h + 0.2, z + d * 0.21, 0.34).caixa('#a44a30', w * 1.02, 0.12, d * 0.62, x, base + h + 0.2, z - d * 0.21, -0.34); }
  }
}

export function pintarParedes(m: Molde, p: Planta): void {
  const alt = p.relevo!.altura, b = p.bairro!;
  for (const r of b.paredes) parede(m, r);
  for (const v of p.vidros) { // soleira e caixilho ficam mesmo depois de o vidro quebrar
    const x = (v.x0 + v.x1) / 2, z = (v.z0 + v.z1) / 2, y = v.base ?? 0, emX = v.eixo === 'x', w = v.x1 - v.x0, d = v.z1 - v.z0, c = corDe(x, z).topo;
    m.caixa(c, emX ? w : 0.3, 0.07, emX ? 0.3 : d, x, y + 0.035, z).caixa(c, emX ? w : 0.1, 0.07, emX ? 0.1 : d, x, y + COLUNA - 0.03, z);
  }
  // Fundo e lateral esquerda: altas, porque dali não escondem ninguém.
  const lateral = (z0: number, z1: number) => parede(m, { nome: 'parede', h: 0, base: ALTO, eixo: 'z', baixa: false, x0: LIMITE.x0 - 0.33, x1: LIMITE.x0 - 0.15, z0, z1 });
  lateral(-5, 4.35); lateral(14.4, LIMITE.z1 + 0.15);
  m.caixa(COR.mercadinho.parede, 0.16, 0.3, LIMITE.z1 - 14.4, LIMITE.x1 + 0.25, 0.15, (LIMITE.z1 + 14.4) / 2);
  for (const r of ARRIMOS) arrimo(m, r);
  for (const r of p.fixos) if (r.nome === 'casario') casario(m, r);
  fachada(m, alt);
}
