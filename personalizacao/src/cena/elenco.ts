import * as T from 'three';
import type { Ator } from '../bapinho/animacoes.ts';
import { FACETADO } from '../original/cena/modelos/facetado.ts';
import type { Pecas } from '../original/cena/modelos/modelo.ts';
import type { Visual } from '../visual/formato.ts';
import { type Desenho, resolver } from '../visual/resolver.ts';
import { TECIDO } from './material.ts';

const CORPO = ['cabeca', 'tronco', 'bracoE', 'bracoD'] as const;
let pecasDoCorpo: Pecas | null = null;
const corpo = () => (pecasDoCorpo ??= FACETADO.criar());

/** O resto acompanha o corpo de tão perto que a sombra dele já basta. Corta um terço das chamadas de desenho. */
const FAZ_SOMBRA = new Set(['chapeu', 'cabelo', 'extra']);

interface LoteDePeca { malha: T.InstancedMesh; quem: { i: number; d: Desenho }[]; cabem: number }

/**
 * Desenha vários moradores vestidos. O corpo usa um lote por parte, como no jogo; cada geometria de peça em uso vira um lote a mais.
 * As cores só vão para a placa quando alguém troca de roupa. A cada quadro só as matrizes mudam.
 */
export class Elenco {
  readonly grupo = new T.Group();
  readonly atores: Ator[];
  private vestes: Desenho[][];
  private lotes = new Map<string, LoteDePeca>();
  private base: Record<(typeof CORPO)[number] | 'perna' | 'olhosAbertos' | 'olhosFechados', T.InstancedMesh>;
  private mudou = true;

  constructor(atores: Ator[]) {
    this.atores = atores; this.vestes = atores.map(() => []);
    const g = corpo(), n = atores.length, novo = (geo: T.BufferGeometry, q: number, sombra = true) => {
      const m = new T.InstancedMesh(geo, FACETADO.material, q); m.frustumCulled = false; m.castShadow = m.receiveShadow = sombra; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.grupo.add(m); return m;
    };
    this.base = { cabeca: novo(g.cabeca, n), tronco: novo(g.tronco, n), bracoE: novo(g.bracoE, n), bracoD: novo(g.bracoD, n), perna: novo(g.perna, n * 2), olhosAbertos: novo(g.olhosAbertos, n, false), olhosFechados: novo(g.olhosFechados, n, false) };
    for (const p of [...CORPO, 'perna'] as const) this.base[p].userData.dono = { base: 1, porDono: p === 'perna' ? 2 : 1 };
  }

  vestir(i: number, v: Visual): void { this.vestes[i] = resolver(v); this.mudou = true; }

  /** Passa as matrizes dos esqueletos para os lotes. Chame depois de avançar os atores. */
  atualizar(): void {
    if (this.mudou) { this.mudou = false; this.separar(); }
    const b = this.base; let abertos = 0, fechados = 0;
    this.atores.forEach(({ esqueleto: e }, i) => {
      for (const p of CORPO) b[p].setMatrixAt(i, e.juntas[p].matrixWorld);
      b.perna.setMatrixAt(i * 2, e.juntas.pernaE.matrixWorld); b.perna.setMatrixAt(i * 2 + 1, e.juntas.pernaD.matrixWorld);
      if (e.olhosAbertos) b.olhosAbertos.setMatrixAt(abertos++, e.juntas.cabeca.matrixWorld); else b.olhosFechados.setMatrixAt(fechados++, e.juntas.cabeca.matrixWorld);
    });
    b.olhosAbertos.count = abertos; b.olhosFechados.count = fechados; b.olhosAbertos.visible = abertos > 0; b.olhosFechados.visible = fechados > 0;
    for (const m of Object.values(b)) m.instanceMatrix.needsUpdate = true;
    for (const { malha, quem } of this.lotes.values()) { if (!malha.visible) continue; quem.forEach(({ i, d }, k) => malha.setMatrixAt(k, this.atores[i].esqueleto.juntas[d.junta].matrixWorld)); malha.instanceMatrix.needsUpdate = true; }
  }

  private separar(): void {
    for (const l of this.lotes.values()) l.quem = [];
    this.vestes.forEach((ds, i) => { for (const d of ds) { let l = this.lotes.get(d.chave); if (!l) this.lotes.set(d.chave, (l = { malha: null!, quem: [], cabem: 0 })); l.quem.push({ i, d }); } });
    for (const [k, l] of this.lotes) {
      if (l.quem.length > l.cabem) { if (l.malha) this.soltar(l); l.cabem = Math.min(this.atores.length * 2, Math.ceil(l.quem.length * 1.5)); l.malha = this.novoLote(l.quem[0].d, l.cabem); }
      if (!l.quem.length) { this.soltar(l); this.lotes.delete(k); continue; }
      const c1 = l.malha.geometry.getAttribute('cor1') as T.InstancedBufferAttribute, c2 = l.malha.geometry.getAttribute('cor2') as T.InstancedBufferAttribute, dono = l.malha.geometry.getAttribute('dono') as T.InstancedBufferAttribute, c = new T.Color();
      l.quem.forEach(({ i, d }, n) => { c.set(d.cores[0]); c1.setXYZ(n, c.r, c.g, c.b); c.set(d.cores[1]); c2.setXYZ(n, c.r, c.g, c.b); dono.setX(n, i + 1); });
      c1.needsUpdate = c2.needsUpdate = dono.needsUpdate = true; l.malha.count = l.quem.length;
    }
  }
  /** A cópia divide posição, cor e zona com a geometria do catálogo; só os atributos por cópia são dela. */
  private novoLote(d: Desenho, cabem: number): T.InstancedMesh {
    const g = new T.BufferGeometry(); for (const [n, a] of Object.entries(d.g.attributes)) g.setAttribute(n, a);
    g.setAttribute('cor1', new T.InstancedBufferAttribute(new Float32Array(cabem * 3), 3)); g.setAttribute('cor2', new T.InstancedBufferAttribute(new Float32Array(cabem * 3), 3)); g.setAttribute('dono', new T.InstancedBufferAttribute(new Float32Array(cabem), 1));
    const m = new T.InstancedMesh(g, TECIDO, cabem); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = FAZ_SOMBRA.has(d.encaixe) || d.junta === 'quadril'; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.userData.dono = { base: -1, porDono: 1 }; 
    this.grupo.add(m); return m;
  }
  private soltar(l: LoteDePeca): void { this.grupo.remove(l.malha); l.malha.geometry.dispose(); l.malha.dispose(); }

  contar(): { lotes: number; lotesDePecas: number; triangulos: number } {
    let t = 0, n = 0; for (const m of this.grupo.children as T.InstancedMesh[]) if (m.visible && m.count) { n++; t += (m.geometry.getAttribute('position').count / 3) * m.count; } return { lotes: n, lotesDePecas: this.lotes.size, triangulos: t };
  }
  descartar(): void { for (const l of this.lotes.values()) this.soltar(l); this.lotes.clear(); for (const m of Object.values(this.base)) m.dispose(); }
}
