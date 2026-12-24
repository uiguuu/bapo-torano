import { $, marcar } from './dom.ts';

export interface AcoesOpcoes { silenciar: (mudo: boolean) => void; mudo: () => boolean; sangue: () => boolean; mudarSangue: (v: boolean) => void; fps: () => number; mudarFps: (limite: number) => void; guardarNomes: () => void }

/** O pouco que dá para escolher: uma janela curta durante a rodada, com a mesma lista de nomes da abertura. */
export class Opcoes {
  private a: AcoesOpcoes;
  constructor(a: AcoesOpcoes) {
    this.a = a;
    $('ver-opcoes').onclick = () => this.abrir(!!$('opcoes').hidden);
    $<HTMLInputElement>('op-som').onchange = (e) => a.silenciar(!(e.target as HTMLInputElement).checked);
    $<HTMLInputElement>('op-sangue').onchange = (e) => a.mudarSangue((e.target as HTMLInputElement).checked);
    for (const r of this.limites) r.onchange = () => a.mudarFps(+r.value);
    // Depois de um clique o teclado volta para a cena: sem isto, o espaço apertaria o mesmo botão de novo em vez de pausar.
    $('barra').addEventListener('click', (e) => { if (e.detail > 0 && $('barra').contains(document.activeElement)) $('tela').focus(); });
  }
  private get limites(): NodeListOf<HTMLInputElement> { return document.querySelectorAll<HTMLInputElement>('input[name=fps]'); }
  /** A rodada começou: a lista de nomes passa da abertura para as opções. */
  comecar(): void { this.a.guardarNomes(); $('opcoes-nomes').append($('nomes'), $('nomes-aviso')); }
  silenciar(mudo: boolean): void { this.a.silenciar(mudo); $<HTMLInputElement>('op-som').checked = !mudo; }

  abrir(abrir: boolean): void {
    if (!abrir && !$('opcoes').hidden) this.a.guardarNomes();
    $<HTMLInputElement>('op-som').checked = !this.a.mudo(); $<HTMLInputElement>('op-sangue').checked = this.a.sangue(); for (const r of this.limites) r.checked = +r.value === this.a.fps();
    $('opcoes').hidden = !abrir; if (abrir) $('achar').hidden = true; marcar('ver-opcoes', abrir);
  }
  /** Como num vídeo: sem mexer no mouse, os botões e o cursor somem e fica só a cena. */
  quadro(assistindo: boolean): void {
    const some = assistindo && !!$('opcoes').hidden && !!$('achar').hidden && !!$('abertura').hidden && !$('barra').querySelector(':focus-visible');
    document.body.classList.toggle('assistindo', some);
  }
}
