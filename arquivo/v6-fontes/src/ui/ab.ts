import type { Lados, Qual } from '../jogo/lados.ts';
import type { Ajustes } from '../sim/parametros.ts';
import { $, botao, el } from './dom.ts';

/** Os dois lados da comparação no painel: nome, usar e guardar por cima com o que está valendo. */
export class Ab {
  private lados: Lados;
  private campos = {} as Record<Qual, { nome: HTMLInputElement; usar: HTMLButtonElement }>;
  constructor(lados: Lados, a: { usar: (q: Qual) => void; atuais: () => Ajustes; mudou: () => void }) {
    this.lados = lados;
    for (const q of ['a', 'b'] as const) {
      const linha = el('div', 'lado'), nome = el('input'), usar = botao(q.toUpperCase(), () => a.usar(q)), letra = q.toUpperCase();
      nome.maxLength = 28; nome.value = lados.lados[q].nome; nome.setAttribute('aria-label', `Nome do lado ${letra}`); nome.autocomplete = 'off'; usar.id = `lado-${q}`; usar.title = 'Repetir a rodada deste jeito';
      nome.onchange = () => { lados.guardar(q, nome.value || letra, lados.lados[q].ajustes); nome.value = lados.lados[q].nome; };
      const por = botao('Pôr aqui', () => { lados.guardar(q, nome.value || letra, a.atuais()); a.mudou(); }); por.title = `Guardar em ${letra} os ajustes que estão valendo`; por.id = `por-${q}`;
      linha.append(usar, nome, por); $('lados').append(linha); this.campos[q] = { nome, usar };
    }
    if (lados.antigos) { const b = botao('Trazer os lados que eu tinha na versão 5', () => { lados.trazerAntigos(); for (const q of ['a', 'b'] as const) this.campos[q].nome.value = lados.lados[q].nome; a.mudou(); }, 'discreto'); b.id = 'lados-antigos'; $('lados').append(b); }
  }
  mostrar(ajustes: Ajustes): void { const v = this.lados.valendo(ajustes); for (const q of ['a', 'b'] as const) this.campos[q].usar.setAttribute('aria-pressed', String(v === q)); }
}
