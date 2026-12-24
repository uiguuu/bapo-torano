import type { Cena, CenaViva, Valores } from '../cenas/cena.ts';
import { dist, girar, inv, limitar, mais, menos, unit, type V3, v3, vezes } from './contas.ts';
import { DT, Mundo, type Opcoes } from './mundo.ts';
import { objeto } from './objetos.ts';
import { R } from './motor.ts';
import type { Corpo, Dono } from './tipos.ts';

/** Tudo que mexe na simulação passa por aqui e fica anotado com o passo, para poder repetir igual. */
export type Comando =
  | { t: 'disparar' } | { t: 'empurrar'; o: V3; d: V3; forca: number } | { t: 'pegar'; o: V3; d: V3 } | { t: 'levar'; p: V3 } | { t: 'largar' }
  | { t: 'acender'; p: V3 } | { t: 'apagar'; p: V3 } | { t: 'explodir'; p: V3 } | { t: 'jogar'; o: V3; d: V3 };
export interface Anotado { passo: number; c: Comando }
export interface Mira { dono: Dono; p: V3 }

export class Sessao {
  mundo!: Mundo; viva!: CenaViva;
  readonly cena: Cena; readonly valores: Valores; readonly opcoes: Partial<Opcoes>;
  anotados: Anotado[] = [];
  private fila: Anotado[] = [];
  disparou = false;
  /** O que o mouse segura. */
  preso: { corpo: Corpo; local: V3; alvo: V3 } | null = null;

  constructor(cena: Cena, valores: Valores, opcoes: Partial<Opcoes> = {}) { this.cena = cena; this.valores = { ...valores }; this.opcoes = { ...opcoes }; this.montar(); }
  private montar(): void {
    this.mundo?.descartar();
    this.mundo = new Mundo(this.opcoes); this.preso = null; this.disparou = false; this.anotados = [];
    this.viva = this.cena.montar(this.mundo, this.valores);
    this.mundo.antes.push(() => this.puxar());
  }
  reiniciar(): void { this.fila = []; this.montar(); }
  /** Do começo, com os mesmos comandos nos mesmos passos. Sem nenhum, só dispara. */
  repetir(): void { const antes = this.anotados.length ? this.anotados : [{ passo: 20, c: { t: 'disparar' } as Comando }]; this.montar(); this.fila = antes.map((a) => ({ ...a })); }
  get repetindo(): boolean { return this.fila.length > 0; }

  mandar(c: Comando): void { this.fila = []; this.fazer(c); }
  private fazer(c: Comando): void { this.anotados.push({ passo: this.mundo.passo, c }); this.executar(c); }
  avancar(): void {
    while (this.fila.length && this.fila[0].passo <= this.mundo.passo) this.fazer(this.fila.shift()!.c);
    this.mundo.avancar(); this.viva.passo?.();
  }
  /** Primeira coisa que um raio encontra. */
  mirar(o: V3, d: V3): Mira | null {
    const r = this.mundo.w.castRay(new R.Ray(o, d), 300, true), dono = r && this.mundo.dono(r.collider.handle);
    return dono ? { dono, p: mais(o, d, r.timeOfImpact) } : null;
  }

  private executar(c: Comando): void {
    const m = this.mundo;
    switch (c.t) {
      case 'disparar': this.disparou = true; this.viva.disparar(); break;
      case 'empurrar': {
        const a = this.mirar(c.o, c.d); if (!a) return; const { corpo, pedaco } = a.dono, plano = unit(v3(c.d.x, 0.12, c.d.z));
        if (corpo.boneco) corpo.boneco.empurrar(vezes(plano, c.forca), limitar((a.p.y - corpo.boneco.tronco.p.y) / 1.38, 0.1, 1));
        else if (pedaco) pedaco.estrutura.golpe(pedaco, a.p, 0.5 * 30 * c.forca * c.forca, plano, c.forca);
        else if (corpo.rb.isDynamic()) { corpo.rb.applyImpulseAtPoint(vezes(plano, corpo.massa * c.forca / (1 + corpo.massa / 220)), a.p, true); m.reler(corpo); }
        m.eventos.push({ tipo: 'batida', p: a.p, forca: c.forca });
        break;
      }
      case 'pegar': {
        const a = this.mirar(c.o, c.d); if (!a) return; const { corpo } = a.dono;
        if (corpo.boneco?.emPe) corpo.boneco.soltar();
        if (corpo.rb.isDynamic()) this.preso = { corpo, local: girar(inv(corpo.q), menos(a.p, corpo.p)), alvo: a.p };
        break;
      }
      case 'levar': if (this.preso) this.preso.alvo = c.p; break;
      case 'largar': this.preso = null; break;
      case 'acender': m.fogo.esquentar(c.p, 0.45, 2.5); break;
      case 'apagar': m.fogo.apagar(c.p, 1.1); break;
      case 'explodir': m.explodir(mais(c.p, v3(0, 0.15, 0)), 4.2, 9); break;
      case 'jogar': objeto(m, 'bola', c.o, { v: vezes(c.d, 13), tipo: 'projetil', rapido: true, massa: 60 }); break;
    }
  }
  /** Mola amortecida até o ponteiro. A força tem teto: carro pesado se arrasta, não voa. */
  private puxar(): void {
    const a = this.preso; if (!a) return;
    if (!a.corpo.vivo || !a.corpo.rb.isDynamic()) { this.preso = null; return; }
    const c = a.corpo, p = mais(c.p, girar(c.q, a.local)), massa = c.boneco ? 40 : c.massa, d = menos(a.alvo, p), v = c.rb.velocityAtPoint(p);
    let f = mais(vezes(d, 120 * massa), v, -16 * massa); f.y += massa * this.mundo.o.gravidade;
    const teto = Math.min(9000, massa * 160 + 200), t = dist(f, v3()); if (t > teto) f = vezes(f, teto / t);
    c.rb.applyImpulseAtPoint(vezes(f, DT * (c.boneco ? 0.55 : 0.8)), p, true); c.rb.setAngvel(vezes(c.rb.angvel(), 0.94), true);
  }
}
