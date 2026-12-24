import type { Mundo } from '../sim/mundo.ts';
import type { Evento } from '../sim/tipos.ts';
import { $, el } from './dom.ts';
import { COMPROU, frase, INICIO, type Pedaco } from './textos.ts';

/** Frases curtas sobre o que acabou de acontecer. Opcional: começa desligada. */
export class Narracao {
  private _ligada = false;
  private fila: { p: Pedaco[]; prio: number; t: number }[] = [];
  private atual: { prio: number; desde: number } | null = null;
  private t = 0;

  get ligada(): boolean { return this._ligada; }
  set ligada(v: boolean) { this._ligada = v; this.limpar(); }
  limpar(): void { this.fila = []; this.atual = null; $('narracao').replaceChildren(); }

  receber(e: Evento, m: Mundo): void {
    if (!this._ligada) return;
    const poe = (modelo: string, prio: number) => this.fila.push({ p: frase(modelo, { a: e.a, b: e.b, c: e.c }), prio, t: this.t });
    const coisa = e.objeto === 'cadeira' ? ['a cadeira', 'uma cadeirada'] : ['a garrafa', 'uma garrafada'];
    switch (e.tipo) {
      case 'incidente': poe(INICIO[e.causa!]!, 10); break;
      case 'golpe':
        if (m.contagem.golpes === 1) poe(e.causa === 'empurrao' ? '{a} empurrou {b}' : '{a} partiu pra cima de {b}', 9);
        else if (e.c !== e.b && e.c >= 0) poe('{a} mirou em {c} e acertou {b}', 6);
        break;
      case 'comprou': {
        const porGolpe = e.causa === 'golpe' || e.causa === 'empurrao';
        if (COMPROU[e.causa!] && !(e.causa === 'golpe' && m.pessoas[e.a].envolvido && m.pessoas[e.b].envolvido)) poe(COMPROU[e.causa!]!, porGolpe ? 4 : 7);
        break; }
      case 'impacto': if (e.c !== e.b) poe(`{a} mirou em {c} e acertou ${coisa[0]} em {b}`, 8); else poe(`{a} acertou ${coisa[1]} em {b}`, 5); break;
      case 'agarrou': poe('{a} ergueu {b} acima da cabeça', 7); break;
      case 'jogou': poe('{a} jogou {b} longe', 9); break;
      case 'caiu-no-carro': poe('{a} caiu em cima de um carro', 10); break;
      case 'embarcou': if (e.forca) poe('{a} fugiu de carro', 7); break;
      case 'cuspido': poe('{a} voou para fora do carro', 9); break;
      case 'queda-alta': poe('{a} caiu lá de cima', 8); break;
      case 'rolou': poe('{a} rolou escada abaixo', 7); break;
      case 'bloqueou': poe('{a} se defendeu com a cadeira', 6); break;
      case 'tropecou': poe('{a} tropeçou', 3); break;
      case 'mesa-virou': if (e.a >= 0) poe('{a} virou a mesa', 5); break;
      case 'desmaiou': poe('{a} apagou', 6); break;
      case 'morreu': poe(e.b >= 0 ? '{a} não resistiu a {b}' : '{a} não resistiu ao tombo', 10); break;
      case 'escapou': poe('{a} conseguiu escapar de {b}', 5); break;
      case 'apaziguou': poe('{a} acalmou {b}', 4); break;
      case 'soltou': poe('{a} não quis papo com {b}', 3); break;
      case 'acordou': poe('{a} acordou', 2); break;
      case 'deixa-pra-la': if (m.contagem.golpes === 0) poe('{a} deixou pra lá', 8); break;
    }
  }

  quadro(m: Mundo, dt: number): void {
    if (!this._ligada) return;
    this.t += dt;
    this.fila = this.fila.filter((f) => this.t - f.t < 1.6 + f.prio * 0.12);
    const idade = this.atual ? this.t - this.atual.desde : 99;
    if (this.fila.length) {
      this.fila.sort((a, b) => b.prio - a.prio || a.t - b.t);
      const f = this.fila[0];
      if (idade > 2.3 || (f.prio > (this.atual?.prio ?? 0) + 1 && idade > 1.1)) {
        this.fila.shift(); this.atual = { prio: f.prio, desde: this.t };
        const fala = el('div', 'fala');
        for (const x of f.p) fala.append(typeof x === 'string' ? el('span', '', x.trim()) : el('b', '', m.pessoas[x.quem].nome));
        $('narracao').replaceChildren(fala);
        return;
      }
    }
    if (this.atual && idade > 3.6) { this.atual = null; $('narracao').firstElementChild?.classList.add('sai'); }
  }
}
