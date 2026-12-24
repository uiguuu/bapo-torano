import * as T from 'three';
import type { Bairro, Trecho, Vidraca } from '../../sim/bairro/tipos.ts';
import type { Mundo } from '../../sim/mundo.ts';
import type { Planta } from '../../sim/planta.ts';
import { Molde, tela } from '../malha.ts';

/**
 * Paredes altas ao fundo e à esquerda, onde não escondem ninguém. As que ficariam na frente de alguém são cortadas como numa maquete:
 * uma mureta na altura da cintura, com colunas finas marcando portas e vidros. A parede física continua inteira.
 */
const ALTA = 2.75, MURETA = 0.62, COLUNA = 1.46;
interface Comercio { parede: string; barra: string; topo: string }
const COR: Record<string, Comercio> = {
  padaria: { parede: '#f3c98b', barra: '#b5562c', topo: '#8c4f2b' }, boteco: { parede: '#f6d9a0', barra: '#1f8f8a', topo: '#8c4f2b' },
  farmacia: { parede: '#e9f3ef', barra: '#2f9d63', topo: '#3b7d5a' }, mercado: { parede: '#f7e2d6', barra: '#c8362a', topo: '#a02a20' },
};
const corDe = (x: number, z: number) => (z > 10 ? COR.mercado : x < -8 ? COR.padaria : x < 8.2 ? COR.boteco : COR.farmacia);

function parede(m: Molde, r: Trecho): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, c = corDe(x, z), h = r.baixa ? MURETA : ALTA;
  m.caixa(c.parede, w, h, d, x, h / 2, z);
  m.caixa(c.barra, w + 0.02, r.baixa ? 0.2 : 0.95, d + 0.02, x, r.baixa ? 0.1 : 0.475, z);
  m.caixa(c.topo, w + 0.06, 0.08, d + 0.08, x, h + 0.03, z);
}
/** Coluna em cada ponta de trecho, para o vão da porta ficar claro. */
function colunas(m: Molde, r: Trecho): void {
  if (!r.baixa) return;
  const c = corDe((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
  const pontas = r.eixo === 'x' ? [[r.x0 + 0.07, (r.z0 + r.z1) / 2], [r.x1 - 0.07, (r.z0 + r.z1) / 2]] : [[(r.x0 + r.x1) / 2, r.z0 + 0.07], [(r.x0 + r.x1) / 2, r.z1 - 0.07]];
  for (const [x, z] of pontas) m.caixa(c.topo, 0.2, COLUNA, 0.4, x, COLUNA / 2, z, 0, r.eixo === 'x' ? 0 : Math.PI / 2);
}

/** Fundo do mapa: a parede de trás e a lateral esquerda de cada comércio. */
function fundos(m: Molde, p: Planta): void {
  const l = p.limite, z = l.z0 - 0.24, x = l.x0 - 0.24;
  for (const [a, b] of [[l.x0 - 0.15, -8.15], [-7.85, 7.85], [10.85, l.x1 + 0.15]]) parede(m, { nome: 'parede', h: ALTA, eixo: 'x', baixa: false, x0: a, x1: b, z0: z - 0.09, z1: z + 0.09 });
  parede(m, { nome: 'parede', h: ALTA, eixo: 'z', baixa: false, x0: x - 0.09, x1: x + 0.09, z0: l.z0 - 0.15, z1: 4.35 });
  parede(m, { nome: 'parede', h: ALTA, eixo: 'z', baixa: false, x0: x - 0.09, x1: x + 0.09, z0: 15.6, z1: l.z1 + 0.15 });
  m.caixa('#8b7f70', 2.4, ALTA, 0.18, 9.35, ALTA / 2, z); // fundo do beco
}

export function criarParedes(p: Planta, b: Bairro): T.BufferGeometry {
  const m = new Molde();
  fundos(m, p);
  for (const r of b.paredes) { parede(m, r); colunas(m, r); }
  for (const v of p.vidros) { // soleira e caixilho ficam mesmo depois de o vidro quebrar
    const x = (v.x0 + v.x1) / 2, z = (v.z0 + v.z1) / 2, w = v.eixo === 'x' ? v.x1 - v.x0 : 0.3, d = v.eixo === 'x' ? 0.3 : v.z1 - v.z0;
    m.caixa(corDe(x, z).topo, w, 0.07, d, x, 0.035, z).caixa(corDe(x, z).topo, v.eixo === 'x' ? w : 0.1, 0.07, v.eixo === 'x' ? 0.1 : d, x, COLUNA - 0.03, z);
  }
  return m.geometria();
}

/** Os materiais das vidraças. São os únicos assim no jogo: jogá-los fora a cada bairro faria a placa preparar tudo de novo, no começo da rodada e no primeiro vidro trincado. */
export interface DeVidro { vidro: T.Material; trinca: T.Material; caco: T.Material }
export function deVidro(): DeVidro {
  const vidro = new T.MeshStandardMaterial({ color: '#bfeaf5', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
  const risco = tela(256, 256, (c) => {
    c.strokeStyle = '#fff'; c.lineWidth = 2.4;
    for (let i = 0; i < 13; i++) { const a = i * 0.483 + 0.1; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * (70 + (i * 37) % 60), 128 + Math.sin(a) * (70 + (i * 53) % 60)); c.stroke(); }
    for (const r of [22, 44, 70]) { c.beginPath(); for (let i = 0; i <= 13; i++) { const a = i * 0.483 + 0.1; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); }
  });
  const trinca = new T.MeshBasicMaterial({ map: risco, transparent: true, side: T.DoubleSide, depthWrite: false }), caco = new T.MeshStandardMaterial({ color: '#d5f3f5', roughness: 0.1, transparent: true, opacity: 0.8 });
  return { vidro, trinca, caco };
}

/** As vidraças: inteiras refletem, trincadas mostram a teia, quebradas somem e deixam cacos na soleira. */
export class Vidros {
  readonly grupo = new T.Group();
  private folhas: { folha: T.Mesh; teia: T.Mesh; cacos: T.Mesh }[];
  private estado: number[];

  constructor(vidros: readonly Vidraca[], { vidro, trinca, caco }: DeVidro = deVidro()) {
    this.estado = vidros.map(() => -1);
    this.folhas = vidros.map((v) => {
      const x = (v.x0 + v.x1) / 2, z = (v.z0 + v.z1) / 2, w = v.eixo === 'x' ? v.x1 - v.x0 : v.z1 - v.z0, giro = v.eixo === 'x' ? 0 : Math.PI / 2, ALTO = 1.42, y = v.base ?? 0;
      const folha = new T.Mesh(new T.PlaneGeometry(w - 0.1, ALTO), vidro), teia = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), trinca), m = new Molde();
      for (let i = 0; i < w * 9; i++) { const u = ((i * 0.618) % 1 - 0.5) * (w - 0.1), f = ((i * 0.381) % 1 - 0.5) * 1.5; m.por(new T.TetrahedronGeometry(0.05 + (i % 4) * 0.02), '#ffffff', u, 0.05, f * (i % 5 ? 0.35 : 1), i, i * 2, 0, 1, 0.3, 1.4); }
      const cacos = new T.Mesh(m.geometria(), caco);
      folha.position.set(x, y + ALTO / 2 + 0.07, z); teia.position.set(x, y + 0.85, z); cacos.position.set(x, y, z);
      for (const o of [folha, teia, cacos]) { o.rotation.y = giro; o.renderOrder = 2; this.grupo.add(o); }
      return { folha, teia, cacos };
    });
  }
  atualizar(m: Mundo): void {
    for (let i = 0; i < this.folhas.length; i++) {
      const v = m.vidros[i], e = v.quebrado ? 2 : v.trinca > 0 ? 1 : 0, f = this.folhas[i];
      if (e === this.estado[i]) continue;
      this.estado[i] = e; f.folha.visible = e < 2; f.teia.visible = e === 1; f.cacos.visible = e === 2;
    }
  }
}
