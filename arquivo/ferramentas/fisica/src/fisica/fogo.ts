import { dist, girar, limitar, mais, type V3, v3 } from './contas.ts';
import type { Mundo } from './mundo.ts';
import type { Corpo } from './tipos.ts';
import type { Pedaco } from './estrutura.ts';

/** Como cada coisa pega fogo. calor é quanto precisa para acender; duracao, quantos segundos arde; forca, quanto esquenta os vizinhos. */
export const QUEIMA = {
  papelao: { calor: 0.6, duracao: 9, forca: 1 }, madeira: { calor: 1, duracao: 16, forca: 1.15 }, lona: { calor: 0.5, duracao: 6, forca: 0.9 },
  gas: { calor: 1.5, duracao: 2.4, forca: 0.6 }, gente: { calor: 0.8, duracao: 0, forca: 0 },
} as const;
export type Material = keyof typeof QUEIMA;

export interface Brasa {
  corpo: Corpo; pedaco: Pedaco | null; material: Material;
  calor: number; ardendo: boolean; /** Segundos de fogo que ainda tem. */ resta: number; tamanho: number; acendeu: number;
  /** Fração já queimada. */
  gasto: number;
}
/** Mudar o fogo a cada passo não faz diferença que se veja. */
const A_CADA = 6;

/**
 * Fogo de desenho animado: cada objeto tem calor e combustível, esquenta quem está perto, mais para cima e a favor do vento.
 * Não simula ar nem temperatura real.
 */
export class Fogo {
  readonly brasas: Brasa[] = [];
  /** Multiplicadores que a cena oferece como ajuste. */
  alastra = 1; vento: V3 = v3();
  queimados = 0;
  private m: Mundo;
  constructor(m: Mundo) { this.m = m; }

  por(corpo: Corpo, material: Material, tamanho: number, pedaco: Pedaco | null = null): Brasa {
    const b: Brasa = { corpo, pedaco, material, calor: 0, ardendo: false, resta: QUEIMA[material].duracao * (0.85 + this.m.rng.n() * 0.3), tamanho, acendeu: -1, gasto: 0 };
    if (!pedaco) corpo.brasa = b;
    this.brasas.push(b); return b;
  }
  esquecer(c: Corpo): void { for (let i = this.brasas.length - 1; i >= 0; i--) if (this.brasas[i].corpo === c) this.brasas.splice(i, 1); }
  onde(b: Brasa): V3 {
    if (b.pedaco) return b.pedaco.centro();
    if (b.corpo.boneco) return b.corpo.boneco.centro();
    return b.corpo.p;
  }
  get acesos(): number { let n = 0; for (const b of this.brasas) if (b.ardendo) n++; return n; }

  /** Quem é tocado por uma ferramenta de fogo ou de água. */
  esquentar(p: V3, raio: number, quanto: number): void {
    for (const b of this.brasas) { const d = dist(this.onde(b), p) - b.tamanho; if (d < raio) b.calor = Math.max(0, b.calor + quanto * (1 - Math.max(0, d) / raio)); }
  }
  apagar(p: V3, raio: number): void { for (const b of this.brasas) if (dist(this.onde(b), p) - b.tamanho < raio) { b.calor = -0.8; b.ardendo = false; } }

  passo(): void {
    if (this.m.passo % A_CADA || !this.brasas.length) return;
    const dt = A_CADA / 60, acesas = this.brasas.filter((b) => b.ardendo), pos = new Map(this.brasas.map((b) => [b, { ...this.onde(b) }]));
    for (const a of acesas) {
      const p = pos.get(a)!, f = QUEIMA[a.material].forca * this.alastra * Math.min(1, (this.m.passo - a.acendeu) / 70);
      for (const b of this.brasas) {
        if (b === a || b.ardendo || b.gasto >= 1) continue;
        const q = pos.get(b)!, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), vao = Math.max(0, d - a.tamanho - b.tamanho), alcance = 0.85 + a.tamanho * 0.5;
        if (vao > alcance * 2) continue;
        const sobe = 1 + 0.9 * limitar(dy / (d || 1), -0.6, 1), sopra = 1 + (dx * this.vento.x + dz * this.vento.z) / (d || 1);
        const k = Math.max(0, 1 - vao / (alcance * Math.max(0.35, sobe * Math.max(0.2, sopra))));
        b.calor += k * k * f * Math.max(0, sobe) * Math.max(0.1, sopra) * 0.55 * dt;
      }
    }
    for (const b of [...this.brasas]) {
      const q = QUEIMA[b.material];
      if (!b.ardendo) {
        if (b.material === 'gente') { const t = limitar(b.calor / q.calor, 0, 1) * 0.72; for (const c of b.corpo.boneco!.lista) for (const x of c.pecas) x.tisna = Math.max(x.tisna, t); if (t > 0.5) b.corpo.boneco!.soltar(); continue; }
        if (b.calor >= q.calor && b.gasto < 1) { b.ardendo = true; b.acendeu = this.m.passo; } else b.calor -= b.calor * 0.12 * dt;
        continue;
      }
      b.resta -= dt; b.gasto = limitar(1 - b.resta / q.duracao, 0, 1);
      const pecas = b.pedaco ? [b.pedaco.peca] : b.corpo.pecas;
      for (const x of pecas) x.tisna = b.material === 'gas' ? 0 : Math.min(1, b.gasto * 1.35);
      if (b.material === 'gas') { if (!b.corpo.rb.isFixed() && b.corpo.rb.isEnabled()) b.corpo.rb.applyImpulse(v3(this.m.rng.sino() * 4, b.corpo.massa * 0.5 * this.m.rng.n(), this.m.rng.sino() * 4), true); }
      if (b.pedaco) b.pedaco.estrutura.enfraquecer(b.pedaco, 1 - 0.85 * b.gasto);
      if (b.resta <= 0) this.acabar(b);
    }
  }
  /** Virou cinza, ou estourou, se era gás. */
  private acabar(b: Brasa): void {
    const p = { ...this.onde(b) }; b.ardendo = false; b.gasto = 1; this.queimados++;
    const i = this.brasas.indexOf(b); if (i >= 0) this.brasas.splice(i, 1);
    if (b.material === 'gas') { this.m.remover(b.corpo); this.m.explodir(p, 4.2, 6); this.esquentar(p, 3, 1.3); return; }
    this.m.eventos.push({ tipo: 'cinza', p, forca: 1 + b.tamanho });
    if (b.pedaco) b.pedaco.estrutura.consumir(b.pedaco); else this.m.remover(b.corpo);
  }
  /** Ponto da chama de cada brasa acesa, para desenhar. */
  chama(b: Brasa): V3 { return b.pedaco ? b.pedaco.centro() : mais(b.corpo.p, girar(b.corpo.q, v3())); }
}
