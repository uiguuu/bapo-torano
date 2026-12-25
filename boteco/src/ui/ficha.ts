import type { Mundo } from '../sim/mundo.ts';
import { vivo } from '../sim/estados.ts';
import { NIVEL_MAXIMO } from '../sim/porrada/nivel.ts';
import { $, botao, el } from './dom.ts';
import { agora, comoMorreu, TEMPERAMENTO } from './textos.ts';

/** Quem é o morador selecionado. Como todos têm o mesmo corpo, é aqui que a personalidade aparece. */
export class Ficha {
  id = -1;
  private texto = '';
  private aoMudar: (id: number) => void;
  private seguir: () => void;
  constructor(aoMudar: (id: number) => void, seguir: () => void) { this.aoMudar = aoMudar; this.seguir = seguir; }

  selecionar(id: number, m: Mundo): void {
    if (id >= m.pessoas.length) id = -1;
    this.id = id; this.texto = ''; this.aoMudar(id);
    const f = $('ficha'); f.hidden = id < 0;
    if (id < 0) return;
    const p = m.pessoas[id], fechar = botao('×', () => this.selecionar(-1, m), 'fechar');
    fechar.setAttribute('aria-label', 'Fechar');
    const jeito = el('dl');
    for (const [nome, v] of [['Pavio curto', p.pavio], ['Coragem', p.coragem], ['Força', p.forca]] as const) {
      const barra = el('meter'); barra.min = 0; barra.max = 1; barra.value = v;
      const dd = el('dd'); dd.append(barra); jeito.append(el('dt', '', nome), dd);
    }
    jeito.append(el('dt', '', 'Nível'), el('dd', 'nivel'));
    const acoes = el('div', 'acoes'), dentro = el('div', 'dentro'); acoes.append(botao('Seguir', this.seguir, 'plaquinha forte'));
    f.querySelector('.dentro')?.remove(); f.append(dentro);
    dentro.append(el('b', '', p.nome), fechar, el('p', 'tipo', TEMPERAMENTO[p.temperamento]), jeito, el('p', 'agora'), acoes);
    this.quadro(m);
  }

  quadro(m: Mundo): void {
    if (this.id >= m.pessoas.length) return this.selecionar(-1, m); // era um bombeiro, e a rodada voltou para antes deles
    if (this.id < 0) return;
    const p = m.pessoas[this.id], morte = vivo(p) ? undefined : m.mortes.find((x) => x.quem === p.id);
    const s = morte ? `Eliminado nesta rodada. ${comoMorreu(morte, m.pessoas)}` : agora(p, m.pessoas);
    const nivel = `${p.nivel} de ${NIVEL_MAXIMO}`, chave = s + nivel;
    if (chave === this.texto) return;
    this.texto = chave; $('ficha').querySelector('.agora')!.textContent = s; $('ficha').querySelector('.nivel')!.textContent = nivel;
  }
}
