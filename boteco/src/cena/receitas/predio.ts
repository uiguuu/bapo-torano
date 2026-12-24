import * as T from 'three';
import type { Trecho, Vidraca } from '../../sim/bairro/tipos.ts';
import type { Limite } from '../../sim/planta.ts';
import type { Cores, Obra, Tipo } from '../../sim/receitas/tipos.ts';
import { malha, Molde } from '../malha.ts';
import { concreto, ladrilho } from '../quarteirao/chao.ts';
import { letreiro } from '../quarteirao/letreiros.ts';
import { COMIDA } from './comida.ts';
import type { Desenho } from './comum.ts';
import { LAZER, RENTES } from './lazer.ts';
import { marca } from './marcas.ts';
import { SERVICOS } from './servicos.ts';

/** Um lugar de receita na cena: piso, paredes cortadas como maquete, móveis e letreiro. Serve para qualquer obra, em qualquer canto de qualquer mapa. */
export const PINTORES_DE_RECEITA: Readonly<Record<string, Desenho>> = { ...COMIDA, ...SERVICOS, ...LAZER };
const ALTA = 2.75, MURETA = 0.55, COLUNA = 1.46;
export interface Posto { x: number; z: number; base: number; obra: Obra; paredes: readonly Trecho[]; vidros: readonly Vidraca[] }

function piso(a: Limite, tipo: Tipo, c: Cores): T.Texture {
  const [p, q] = c.piso;
  if (tipo === 'oficina') return concreto(a, p, 'rgba(60,60,60,.35)');
  if (tipo === 'academia') return ladrilho(a, 0.9, [p, q], 'rgba(20,22,28,.35)');
  return ladrilho(a, tipo === 'igreja' ? 0.85 : tipo === 'mercado' || tipo === 'saude' ? 0.7 : 0.6, [p, q], 'rgba(90,60,40,.2)');
}

function parede(m: Molde, r: Trecho, c: Cores): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, y = r.base ?? 0, h = r.baixa ? MURETA : ALTA;
  m.caixa(c.parede, w, h, d, x, y + h / 2, z).caixa(c.barra, w + 0.02, r.baixa ? 0.22 : 0.95, d + 0.02, x, y + (r.baixa ? 0.11 : 0.475), z).caixa(c.topo, w + 0.06, 0.08, d + 0.08, x, y + h + 0.03, z);
  if (!r.baixa) { m.caixa(c.detalhe, w + 0.03, 0.06, d + 0.03, x, y + 0.98, z); return; }
  for (const s of [-1, 1]) m.caixa(c.topo, r.eixo === 'x' ? 0.18 : 0.34, COLUNA, r.eixo === 'x' ? 0.34 : 0.18, r.eixo === 'x' ? x + s * (w / 2 - 0.07) : x, y + COLUNA / 2, r.eixo === 'x' ? z : z + s * (d / 2 - 0.07));
}
/** Soleira e caixilho ficam mesmo depois de o vidro quebrar. */
function caixilho(m: Molde, v: Vidraca, c: Cores): void {
  const x = (v.x0 + v.x1) / 2, z = (v.z0 + v.z1) / 2, y = v.base ?? 0, emX = v.eixo === 'x', w = v.x1 - v.x0, d = v.z1 - v.z0;
  m.caixa(c.topo, emX ? w : 0.3, 0.07, emX ? 0.3 : d, x, y + 0.035, z).caixa(c.topo, emX ? w : 0.1, 0.07, emX ? 0.1 : d, x, y + COLUNA - 0.03, z);
}
/** Capacho na cor do lugar: mostra de cima onde ficam as entradas. */
function capachos(m: Molde, o: Obra, c: Cores): void {
  for (const v of o.vaos) { if (v.vidro) continue; const s = (v.de + v.ate) / 2, w = v.ate - v.de - 0.5, X = o.pedido.larg / 2, Z = o.pedido.prof / 2, f = v.lado === 'norte' || v.lado === 'oeste' ? -1 : 1, emX = v.lado === 'norte' || v.lado === 'sul'; m.caixa(c.barra, emX ? w : 0.7, 0.03, emX ? 0.7 : w, emX ? s : f * (X - 0.65), 0.017, emX ? f * (Z - 0.65) : s).caixa(c.topo, emX ? v.ate - v.de : 0.3, 0.02, emX ? 0.3 : v.ate - v.de, emX ? s : f * (X - 0.15), 0.01, emX ? f * (Z - 0.15) : s); }
}

export function erguer(p: Posto): T.Group {
  const { obra: o, x, z, base } = p, c = o.cores, g = new T.Group(), m = new Molde(), { larg, prof } = o.pedido, chao = { x0: -larg / 2, x1: larg / 2, z0: -prof / 2, z1: prof / 2 };
  for (const r of p.paredes) parede(m, r, c); for (const v of p.vidros) caixilho(m, v, c);
  const peca = (d: Desenho | undefined, r: Limite & { vira: number; k: number }, h: number) => {
    const w = r.x1 - r.x0, f = r.z1 - r.z0, deitada = r.vira % 2 === 0; m.em(x + (r.x0 + r.x1) / 2, base + 0.001, z + (r.z0 + r.z1) / 2, 0, (r.vira * Math.PI) / 2 || 1e-9);
    if (d) d(m, deitada ? w : f, deitada ? f : w, h, c, r.k); else m.caixa('#ff00ff', deitada ? w : f, h, deitada ? f : w, 0, h / 2, 0);
  };
  for (const t of o.tapetes) peca(RENTES[t.nome], t, 0); for (const q of o.pecas) peca(PINTORES_DE_RECEITA[q.nome], q, q.h);
  m.em(x, base, z); capachos(m, o, c);
  // letreiro na parede do fundo quando ela é inteira, ou em dois postes por cima da mureta
  const alta = o.pedido.altas?.includes('norte') ?? false, w = Math.min(larg * 0.72, Math.max(3.6, o.placa.length * 0.42)), h = 1, y = alta ? ALTA + 0.3 : 2.3, fz = -prof / 2 + 0.15, [fundo, tinta, borda] = c.placa;
  if (!alta) for (const s of [-1, 1]) m.caixa(c.topo, 0.09, y + 0.2, 0.09, s * w * 0.42, (y + 0.2) / 2, fz);
  m.caixa(c.topo, w + 0.14, h + 0.14, 0.12, 0, y, fz + 0.1); marca(m, o.pedido.tipo, c, -w / 2 - 0.62, y - 0.36, fz + 0.1); m.em();
  const s = letreiro({ texto: o.placa, x, y: base + y, z: z + fz + 0.17, w, h, fundo, tinta, borda }), t = new T.Mesh(new T.PlaneGeometry(larg, prof), new T.MeshStandardMaterial({ map: piso(chao, o.pedido.tipo, c), roughness: 0.88 }));
  t.rotation.x = -Math.PI / 2; t.position.set(x, base + 0.006, z); t.receiveShadow = true; g.add(malha(m.geometria()), s, t); return g;
}
