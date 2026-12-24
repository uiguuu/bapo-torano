import type { Turma } from '../jogo/turma.ts';
import { $, marcar, plural } from './dom.ts';

export interface AcoesOpcoes { silenciar: (mudo: boolean) => void; mudo: () => boolean; sangue: () => boolean; mudarSangue: (v: boolean) => void; guardarNomes: () => void }

/** O pouco que dá para escolher: nomes na abertura e uma janela curta durante a rodada. */
export class Opcoes {
  private turma: Turma;
  private a: AcoesOpcoes;
  constructor(turma: Turma, a: AcoesOpcoes) {
    this.turma = turma; this.a = a;
    $('por-nomes').onclick = () => { const abrir = !!$('abertura-nomes').hidden; $('abertura-nomes').hidden = !abrir; $('por-nomes').setAttribute('aria-expanded', String(abrir)); if (abrir) $('nomes').focus(); else this.dizer(); };
    $('ver-opcoes').onclick = () => this.abrir(!!$('opcoes').hidden);
    $<HTMLInputElement>('op-som').onchange = (e) => a.silenciar(!(e.target as HTMLInputElement).checked);
    $<HTMLInputElement>('op-sangue').onchange = (e) => a.mudarSangue((e.target as HTMLInputElement).checked);
    // Depois de um clique o teclado volta para a cena: sem isto, o espaço apertaria o mesmo botão de novo em vez de pausar.
    $('barra').addEventListener('click', (e) => { if (e.detail > 0 && $('barra').contains(document.activeElement)) $('tela').focus(); });
    this.dizer();
  }
  private dizer(): void { const n = this.turma.nomes.length; $('por-nomes').textContent = n ? `${plural(n, 'nome', 'nomes')} do chat. Mudar` : 'Colocar os nomes do chat'; }

  /** A rodada começou: a lista de nomes passa da abertura para as opções. */
  comecar(): void { this.a.guardarNomes(); $('opcoes-nomes').append($('nomes'), $('nomes-aviso')); }
  silenciar(mudo: boolean): void { this.a.silenciar(mudo); $<HTMLInputElement>('op-som').checked = !mudo; }

  abrir(abrir: boolean): void {
    if (!abrir && !$('opcoes').hidden) this.a.guardarNomes();
    $<HTMLInputElement>('op-som').checked = !this.a.mudo(); $<HTMLInputElement>('op-sangue').checked = this.a.sangue();
    $('opcoes').hidden = !abrir; marcar('ver-opcoes', abrir);
  }
  /** Como num vídeo: sem mexer no mouse, os botões e o cursor somem e fica só a cena. */
  quadro(assistindo: boolean): void {
    const some = assistindo && !!$('opcoes').hidden && !!$('achar').hidden && !!$('abertura').hidden && !$('barra').querySelector(':focus-visible');
    document.body.classList.toggle('assistindo', some);
  }
}
