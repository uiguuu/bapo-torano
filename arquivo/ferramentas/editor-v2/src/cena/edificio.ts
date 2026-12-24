import * as T from 'three';
import { MURETA, retDaParede, trechos } from '../analise/solidos.ts';
import { andaresDe } from '../modelo/alturas.ts';
import { LADOS, NORMAL } from '../modelo/geometria.ts';
import { janelasDe } from '../modelo/janelas.ts';
import { LAJE, PAREDE } from '../modelo/limites.ts';
import { semBuracos } from '../modelo/poligonos.ts';
import type { Edificio, Janela, Lado, Ret } from '../modelo/tipos.ts';
import { CORTE, placas, telhado, VIDRO, type Modo } from './construcoes.ts';
import { malha, Molde } from './molde.ts';
import { escurecer, ladrilho } from './texturas.ts';

const VERGA = 2.15, BAIXA = 0.9;
/** Cor da marca de parede e vidro que quebram, do mais frágil ao mais forte. A planta usa as mesmas. */
export const COR_DA_QUEBRA = { fraca: '#ff4a2e', media: '#ff962e', forte: '#ffd45e' } as const;
const MARCA = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false });

/** Como olhar um edifício: que piso está aberto, se ele aparece sozinho e que vãos as lajes têm (nas medidas da peça). */
export interface VistaDoPredio { modo: Modo; baixas: ReadonlySet<Lado>; andar: number; so: boolean; vaos: (andar: number) => readonly Ret[] }
export const INTEIRO: VistaDoPredio = { modo: 'fechadas', baixas: new Set(), andar: 0, so: false, vaos: () => [] };

export const temTerraco = (e: Edificio): boolean => e.telhado === 'terraco';
/** Está com telhado e tudo? Sim no modo fechado e quando se olha um piso mais alto que ele. */
export const estaFechado = (e: Edificio, v: Pick<VistaDoPredio, 'modo' | 'andar' | 'so'>): boolean => !v.so && (v.modo === 'fechadas' || v.andar >= andaresDe(e) + (temTerraco(e) ? 1 : 0));

export function desenharEdificio(e: Edificio, v: VistaDoPredio = INTEIRO): T.Group {
  const g = new T.Group(), m = new Molde(), vidro = new Molde(), marca = new Molde(), n = andaresDe(e), fechado = estaFechado(e, v), topo = fechado ? n : v.andar, w = e.largura, d = e.profundidade;
  const pisos = v.so ? (v.andar < n ? [v.andar] : []) : Array.from({ length: Math.min(n, topo + 1) }, (_, k) => k), terraco = temTerraco(e) && (fechado || v.andar === n);
  for (const k of pisos) {
    const aberto = !fechado && k === v.andar; paredes(e, k, m, vidro, marca, (l) => (!aberto || v.modo === 'fechadas' ? e.altura : v.modo === 'cortadas' ? CORTE : v.baixas.has(l) ? BAIXA : e.altura));
    const y = k * e.altura, furos = k ? v.vaos(k) : [], dentro: Ret = { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 };
    if (k) for (const r of semBuracos({ x0: dentro.x0 + PAREDE, x1: dentro.x1 - PAREDE, z0: dentro.z0 + PAREDE, z1: dentro.z1 - PAREDE }, furos)) m.caixa('#d5cab5', r.x1 - r.x0, LAJE, r.z1 - r.z0, (r.x0 + r.x1) / 2, y - LAJE / 2, (r.z0 + r.z1) / 2);
    g.add(chapa(semBuracos({ x0: dentro.x0 + 0.01, x1: dentro.x1 - 0.01, z0: dentro.z0 + 0.01, z1: dentro.z1 - 0.01 }, furos), dentro, y + 0.006, e.corPiso));
  }
  if (terraco) {
    const y = n * e.altura, r = { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 }, livres = semBuracos(r, v.vaos(n)); for (const q of livres) m.caixa('#d9ccb4', q.x1 - q.x0, LAJE, q.z1 - q.z0, (q.x0 + q.x1) / 2, y - LAJE / 2 + 0.001, (q.z0 + q.z1) / 2);
    for (const l of LADOS) { const meio = (NORMAL[l][0] ? d : w) / 2, q = retDaParede(e, l, -meio, meio), cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; m.caixa(e.cor, q.x1 - q.x0, MURETA, q.z1 - q.z0, cx, y + MURETA / 2, cz).caixa(escurecer(e.cor, 0.35), q.x1 - q.x0 + 0.06, 0.07, q.z1 - q.z0 + 0.06, cx, y + MURETA + 0.03, cz); }
    g.add(chapa(semBuracos({ x0: r.x0 + PAREDE, x1: r.x1 - PAREDE, z0: r.z0 + PAREDE, z1: r.z1 - PAREDE }, v.vaos(n)), r, y + 0.008, '#c9bfae'));
  } else if (fechado) telhado(m, n > 1 ? { ...e, altura: e.altura * n } : e);
  if (!m.vazio) g.add(malha(m.geometria())); if (!vidro.vazio) { const x = malha(vidro.geometria(), VIDRO, false); x.renderOrder = 2; g.add(x); } if (!marca.vazio) { const x = new T.Mesh(marca.geometria(), MARCA); x.renderOrder = 3; g.add(x); }
  if (e.nome && !(v.modo === 'cortadas' && !fechado) && pisos.includes(0)) g.add(...placas(e, fechado || topo > 0 || v.modo === 'fechadas' ? 'fechadas' : v.modo, v.baixas));
  return g;
}

/** As quatro paredes de um piso, com portas, janelas e marcas. */
function paredes(e: Edificio, k: number, m: Molde, vidro: Molde, marca: Molde, altura: (l: Lado) => number): void {
  const y = k * e.altura, base = escurecer(e.cor, 0.38), topo = escurecer(e.cor, 0.5), deste = <X extends { lado: Lado; andar?: number }>(l: readonly X[], lado: Lado) => l.filter((q) => q.lado === lado && (q.andar ?? 0) === k);
  const bloco = (l: Lado, a: number, b: number, y0: number, y1: number, cor: string, folga = 0, em = m) => { if (b - a < 1e-4 || y1 - y0 < 1e-4) return; const r = retDaParede(e, l, a, b); em.caixa(cor, r.x1 - r.x0 + folga * 2, y1 - y0, r.z1 - r.z0 + folga * 2, (r.x0 + r.x1) / 2, y + (y0 + y1) / 2, (r.z0 + r.z1) / 2); };
  for (const l of LADOS) {
    const h = altura(l), corpo = (a: number, b: number, y0: number, y1: number) => { const p = Math.min(y1, h), rodape = k ? 0 : 0.5; if (y0 < rodape) bloco(l, a, b, y0, Math.min(p, rodape), base, 0.012); bloco(l, a, b, Math.max(y0, rodape), p, e.cor); };
    const tampa = (a: number, b: number) => bloco(l, a, b, h, h + 0.06, topo, 0.02), janelas = deste(e.janelas ?? [], l) as Janela[];
    for (const [a, b] of trechos(e, l, k)) {
      let u = a; for (const j of janelas.filter((q) => q.posicao > a && q.posicao < b).sort((p, q) => p.posicao - q.posicao)) {
        const p = Math.max(u, j.posicao - j.largura / 2), q = Math.min(b, j.posicao + j.largura / 2), alto = j.peitoril + j.altura; corpo(u, p, 0, h); tampa(u, p); corpo(p, q, 0, j.peitoril); if (h > alto) corpo(p, q, alto, h); if (h > alto || h <= j.peitoril) tampa(p, q);
        const cor = j.quebra ? COR_DA_QUEBRA[j.quebra] : '#fff3e0'; if (h > j.peitoril) { bloco(l, p, q, j.peitoril - 0.03, j.peitoril + 0.05, cor, 0.035); const t = Math.min(h, alto); for (const v of [p, q]) bloco(l, v - 0.035, v + 0.035, j.peitoril, t, cor, 0.03); if (h >= alto) bloco(l, p, q, alto - 0.05, alto + 0.03, cor, 0.035); const r = retDaParede(e, l, p, q), nx = NORMAL[l][0]; vidro.caixa('#a8dbe8', nx ? 0.05 : r.x1 - r.x0, t - j.peitoril, nx ? r.z1 - r.z0 : 0.05, (r.x0 + r.x1) / 2, y + (t + j.peitoril) / 2, (r.z0 + r.z1) / 2); }
        u = q;
      }
      corpo(u, b, 0, h); tampa(u, b);
    }
    if (!e.janelas && h > 2) for (const j of deste(janelasDe(e), l)) { const r = retDaParede(e, l, j.posicao - j.largura / 2, j.posicao + j.largura / 2), [nx, nz] = NORMAL[l], ex = nx ? 0.03 : 0, ez = nz ? 0.03 : 0; for (const [cor, f] of [['#fff3e0', 0], ['#9fd0dc', 0.12]] as const) m.caixa(cor, r.x1 - r.x0 + ex * (f ? 3 : 2) - (nx ? 0 : f), j.altura - f, r.z1 - r.z0 + ez * (f ? 3 : 2) - (nz ? 0 : f), (r.x0 + r.x1) / 2, y + j.peitoril + j.altura / 2, (r.z0 + r.z1) / 2); }
    for (const p of deste(e.portas, l)) {
      const a = p.posicao - p.largura / 2, b = p.posicao + p.largura / 2;
      if (h > VERGA) { bloco(l, a, b, VERGA, h, e.cor); tampa(a, b); }
      for (const u of [a, b]) bloco(l, u - 0.05, u + 0.05, 0, Math.min(h + 0.08, VERGA + 0.05), '#7a4022', 0.03);
      if (h > VERGA) bloco(l, a - 0.05, b + 0.05, VERGA - 0.02, VERGA + 0.1, '#7a4022', 0.03);
      bloco(l, a, b, 0, 0.025, '#c8362a');
    }
    for (const q of deste(e.quebras ?? [], l)) bloco(l, q.posicao - q.largura / 2, q.posicao + q.largura / 2, 0.03, h + 0.07, COR_DA_QUEBRA[q.quebra], 0.045, marca);
  }
}

/** Piso em ladrilho, em um ou mais retângulos, com o desenho contado do canto do edifício. */
function chapa(rs: readonly Ret[], todo: Ret, y: number, cor: string): T.Mesh {
  const p = ladrilho(cor), t = new T.CanvasTexture(p.imagem); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  const pos: number[] = [], uv: number[] = [], nor: number[] = []; for (const r of rs) for (const [x, z] of [[r.x0, r.z0], [r.x0, r.z1], [r.x1, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) { pos.push(x, 0, z); nor.push(0, 1, 0); uv.push((x - todo.x0) / p.metros[0], (todo.z1 - z) / p.metros[1]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.88 })); m.position.y = y; m.receiveShadow = true; m.userData.proprio = true; return m;
}
