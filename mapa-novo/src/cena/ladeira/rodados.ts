import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import type { Rodado, TipoRodado } from '../../sim/rodas/rodado.ts';
import { difAng } from '../../sim/util.ts';
import { Apoio } from '../apoio.ts';
import { malha, Molde } from '../malha.ts';

/** Cadeiras de rodas e carrinhos de compras. A frente aponta para +z, como a dos moradores. */
const RODA = 0.29, RODINHA = 0.085, FERRO = '#3b4048', PNEU = '#26262c';

function cadeira(): T.BufferGeometry {
  const m = new Molde();
  m.caixa('#c8362a', 0.46, 0.07, 0.44, 0, 0.42, 0.02).caixa('#c8362a', 0.46, 0.42, 0.06, 0, 0.68, -0.22, -0.1);
  for (const s of [-1, 1]) {
    m.caixa(FERRO, 0.04, 0.05, 0.46, s * 0.26, 0.62, 0).caixa('#1f2329', 0.07, 0.04, 0.3, s * 0.26, 0.66, 0.02).caixa(FERRO, 0.04, 0.42, 0.04, s * 0.26, 0.42, 0.2).caixa(FERRO, 0.04, 0.6, 0.04, s * 0.22, 0.72, -0.25);
    m.caixa('#1f2329', 0.05, 0.05, 0.2, s * 0.22, 0.99, -0.34).caixa(FERRO, 0.035, 0.3, 0.035, s * 0.14, 0.24, 0.3, 0.35).caixa(FERRO, 0.16, 0.03, 0.14, s * 0.12, 0.1, 0.4);
    m.tubo(PNEU, RODINHA, RODINHA, 0.04, s * 0.2, RODINHA, 0.27, 0, 0, Math.PI / 2, 8);
  }
  return m.geometria();
}
function carrinho(): T.BufferGeometry {
  const m = new Molde(), arame = '#c9d0d6';
  m.caixa('#aab3ba', 0.42, 0.03, 0.66, 0, 0.42, 0.02);
  for (const y of [0.52, 0.64, 0.76]) { for (const s of [-1, 1]) m.caixa(arame, 0.025, 0.03, 0.72, s * 0.23, y, 0.02); m.caixa(arame, 0.46, 0.03, 0.025, 0, y, 0.38).caixa(arame, 0.46, 0.03, 0.025, 0, y, -0.34); }
  for (const s of [-1, 1]) { for (const z of [-0.3, -0.06, 0.18, 0.36]) m.caixa(arame, 0.022, 0.38, 0.022, s * 0.23, 0.6, z); m.caixa(FERRO, 0.035, 0.34, 0.035, s * 0.2, 0.26, -0.28).caixa(FERRO, 0.035, 0.34, 0.035, s * 0.2, 0.26, 0.28).caixa(FERRO, 0.03, 0.26, 0.03, s * 0.21, 0.88, -0.38, -0.3); }
  m.caixa('#c8362a', 0.5, 0.055, 0.055, 0, 1.0, -0.43);
  m.caixa('#2f9d63', 0.16, 0.2, 0.16, -0.1, 0.55, 0.16).caixa('#f3b92f', 0.14, 0.26, 0.2, 0.09, 0.57, 0.1).bola('#d8432f', 0.09, 0.02, 0.52, -0.14).caixa('#f5f0e2', 0.13, 0.2, 0.13, -0.11, 0.54, -0.16);
  for (const s of [-1, 1]) for (const z of [-0.28, 0.28]) m.tubo(PNEU, RODINHA, RODINHA, 0.05, s * 0.2, RODINHA, z, 0, 0, Math.PI / 2, 8);
  return m.geometria();
}
/** Raios à mostra, para dar para ver que está girando. */
function roda(): T.BufferGeometry {
  const m = new Molde().por(new T.TorusGeometry(RODA - 0.025, 0.028, 6, 18), PNEU, 0, 0, 0, 0, Math.PI / 2);
  for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) m.caixa('#aab3ba', 0.015, 0.018, RODA * 1.9, 0, 0, 0, a);
  return m.tubo('#c9d0d6', 0.04, 0.04, 0.06, 0, 0, 0, 0, 0, Math.PI / 2, 8).geometria();
}

interface Peca { raiz: T.Group; corpo: T.Group; rodas: T.Mesh[]; giro: number }
const INCLINA = new T.Quaternion();

export class Rodados {
  readonly grupo = new T.Group();
  private formas: Record<TipoRodado, T.BufferGeometry> = { cadeira: cadeira(), carrinho: carrinho() };
  private roda = roda();
  private pecas: Peca[] = [];
  private chave = '';
  private apoio = new Apoio();

  private montar(m: Mundo): void {
    this.grupo.clear(); this.apoio.situar(m.planta);
    this.pecas = m.rodados.map((r) => {
      const raiz = new T.Group(), corpo = new T.Group(), rodas: T.Mesh[] = []; corpo.add(malha(this.formas[r.tipo]));
      if (r.tipo === 'cadeira') for (const s of [-1, 1]) { const q = malha(this.roda); q.position.set(s * 0.3, RODA, -0.08); rodas.push(q); corpo.add(q); }
      raiz.add(corpo); this.grupo.add(raiz); return { raiz, corpo, rodas, giro: 0 };
    });
  }
  atualizar(m: Mundo, k: number): void {
    const chave = m.rodados.map((r) => r.tipo).join(); if (chave !== this.chave) { this.chave = chave; this.montar(m); }
    m.rodados.forEach((r, i) => this.mover(r, this.pecas[i], k));
  }
  private mover(r: Rodado, p: Peca, k: number): void {
    const x = r.px + (r.x - r.px) * k, z = r.pz + (r.z - r.pz) * k, dir = r.pdir + difAng(r.dir, r.pdir) * k, tomb = r.ptomb + (r.tomb - r.ptomb) * k, deita = tomb * Math.PI / 2;
    p.raiz.position.set(x, r.py + (r.y - r.py) * k, z); p.raiz.rotation.set(0, dir, 0);
    if (r.estado !== 'voando') p.raiz.quaternion.premultiply(this.apoio.inclinar(x, z, INCLINA));
    p.corpo.rotation.z = deita; p.corpo.position.set(0, Math.abs(Math.sin(deita)) * 0.3, 0); // deitada, apoia na lateral
    p.giro = (x * Math.sin(dir) + z * Math.cos(dir)) / RODA; for (const q of p.rodas) q.rotation.x = p.giro;
  }
}
