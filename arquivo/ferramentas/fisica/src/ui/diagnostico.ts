import type { Palco } from '../desenho/palco.ts';
import type { Mundo } from '../fisica/mundo.ts';
import { criar, num, um } from './dom.ts';

const JANELA = 280;
/** Guarda os tempos dos últimos passos e quadros, e mostra quando o painel está aberto. */
export class Diagnostico {
  private passos = new Float32Array(JANELA); private i = 0; private n = 0;
  private quadros: number[] = []; private desenho = 0; private ultimo = 0;
  private dd = new Map<string, HTMLElement>();
  readonly raiz = um('#diag');
  private g = um<HTMLCanvasElement>('#grafico').getContext('2d')!;
  passo(m: Mundo): void { this.passos[this.i++ % JANELA] = m.tempos.motor + m.tempos.regras; this.n = Math.min(JANELA, this.n + 1); }
  zerar(): void { this.i = this.n = 0; this.passos.fill(0); this.quadros = []; }
  quadro(agora: number, desenho: number): void { this.quadros.push(agora); while (this.quadros[0] < agora - 1000) this.quadros.shift(); this.desenho += (desenho - this.desenho) * 0.08; }
  resumo(): { fps: number; medio: number; p95: number; pior: number; desenho: number } {
    const v = [...this.passos.slice(0, this.n)].sort((a, b) => a - b), q = (k: number) => v[Math.min(v.length - 1, Math.floor(v.length * k))] ?? 0;
    return { fps: this.quadros.length, medio: v.reduce((a, b) => a + b, 0) / (v.length || 1), p95: q(0.95), pior: q(1), desenho: this.desenho };
  }
  mostrar(m: Mundo, p: Palco, agora: number): void {
    if (this.raiz.hidden || agora - this.ultimo < 200) return; this.ultimo = agora;
    const r = this.resumo(), pedacos = m.estruturas.reduce((s, e) => s + e.pedacos.length, 0);
    this.linha('Quadros por segundo', num(r.fps)); this.linha('Passo: média / 95% / pior', `${num(r.medio, 1)} / ${num(r.p95, 1)} / ${num(r.pior, 1)} ms`); this.linha('Preparar o desenho', `${num(r.desenho, 1)} ms`);
    this.linha('Corpos soltos / limite', `${m.soltos} / ${m.o.limite}`); this.linha('Acordados', num(m.acordados)); this.linha('Colisores / juntas', `${m.w.colliders.len()} / ${m.w.impulseJoints.len()}`);
    this.linha('Pedaços de estrutura', num(pedacos)); this.linha('Objetos em chamas', num(m.fogo.acesos)); this.linha('Retirados pelo limite', num(m.aparados));
    this.linha('Chamadas de desenho', num(p.render.info.render.calls)); this.linha('Tempo de cena', `${num(m.passo / 60, 1)} s`);
    const { g } = this, w = g.canvas.width, h = g.canvas.height, teto = Math.max(20, r.pior * 1.1), y = (v: number) => h - (v / teto) * h;
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < this.n; k++) { const v = this.passos[(this.i - this.n + k + JANELA * 2) % JANELA]; g.fillStyle = v > 16.7 ? '#ff7a5c' : '#6fd3a4'; g.fillRect((k / JANELA) * w, y(v), w / JANELA, h - y(v)); }
    g.fillStyle = '#ffd45e'; g.fillRect(0, y(16.7), w, 2);
  }
  private linha(nome: string, v: string): void { let d = this.dd.get(nome); if (!d) { d = criar('dd'); um('#diag dl').append(criar('dt', { textContent: nome }), d); this.dd.set(nome, d); } d.textContent = v; }
}
