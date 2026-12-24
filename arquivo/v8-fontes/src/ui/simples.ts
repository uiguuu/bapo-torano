import type { Turma } from '../jogo/turma.ts';
import { $, marcar, plural } from './dom.ts';

/** O jogo abre simples; com ?oficina no endereço, abre com as ferramentas de teste. */
export const ehOficina = (busca: string) => new URLSearchParams(busca).has('oficina');

export interface AcoesSimples { silenciar: (mudo: boolean) => void; mudo: () => boolean; guardarNomes: () => void }

/** A tela de quem só quer assistir: nomes na abertura e uma janela curta de opções. Usa os mesmos campos da oficina, só que em outro lugar. */
export class Simples {
  private turma: Turma;
  private a: AcoesSimples;
  constructor(turma: Turma, a: AcoesSimples) {
    this.turma = turma; this.a = a;
    $('abertura-nomes').append($('nomes'), $('nomes-aviso')); $('opcoes-soma').append($('soma')); $('usar-nomes').hidden = true;
    $('por-nomes').onclick = () => { const abrir = !!$('abertura-nomes').hidden; $('abertura-nomes').hidden = !abrir; $('por-nomes').setAttribute('aria-expanded', String(abrir)); if (abrir) $('nomes').focus(); else this.dizer(); };
    $('ver-opcoes').onclick = () => this.opcoes(!!$('opcoes').hidden);
    $<HTMLInputElement>('op-som').onchange = (e) => a.silenciar(!(e.target as HTMLInputElement).checked);
    $<HTMLInputElement>('op-sangue').onchange = () => $('visual-sangue').click();
    // Depois de um clique o teclado volta para a cena: sem isto, o espaço apertaria o mesmo botão de novo em vez de pausar.
    $('barra').addEventListener('click', (e) => { if (e.detail > 0 && $('barra').contains(document.activeElement)) $('tela').focus(); });
    this.dizer();
  }
  private dizer(): void { const n = this.turma.nomes.length; $('por-nomes').textContent = n ? `${plural(n, 'nome', 'nomes')} do chat. Mudar` : 'Colocar os nomes do chat'; }

  /** A rodada começou: a lista de nomes passa da abertura para as opções. */
  comecar(): void { this.a.guardarNomes(); $('opcoes-nomes').append($('nomes'), $('nomes-aviso')); }

  opcoes(abrir: boolean): void {
    if (!abrir && !$('opcoes').hidden) this.a.guardarNomes();
    $<HTMLInputElement>('op-som').checked = !this.a.mudo(); $<HTMLInputElement>('op-sangue').checked = $<HTMLInputElement>('visual-sangue').checked;
    $('opcoes').hidden = !abrir; marcar('ver-opcoes', abrir);
  }
  /** Como num vídeo: sem mexer no mouse, os botões e o cursor somem e fica só a cena. */
  quadro(assistindo: boolean): void {
    const some = assistindo && !!$('opcoes').hidden && !!$('achar').hidden && !!$('abertura').hidden && !$('barra').querySelector(':focus-visible');
    document.body.classList.toggle('assistindo', some);
  }
}
