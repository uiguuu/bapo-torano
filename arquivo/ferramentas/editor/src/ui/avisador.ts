import { botao, el, id } from './dom.ts';

/** Recados curtos no pé da tela, lidos também por leitores de tela. */
let relogio = 0;
export function recado(texto: string, tom: 'normal' | 'aviso' = 'normal', acao?: { nome: string; faz: () => void }): void {
  const lugar = id('recados'); clearTimeout(relogio);
  const some = () => { clearTimeout(relogio); lugar.replaceChildren(); };
  const caixa = el('div', { className: `recado ${tom}` }, el('span', {}, texto), acao && el('button', { type: 'button', className: 'forte', aoClick: () => { some(); acao.faz(); } }, acao.nome), botao('fechar', 'Fechar recado', some, { mudo: true }));
  lugar.replaceChildren(caixa);
  const conta = () => { relogio = window.setTimeout(some, tom === 'aviso' || acao ? 9000 : 4500); };
  caixa.addEventListener('pointerenter', () => clearTimeout(relogio)); caixa.addEventListener('pointerleave', conta); caixa.addEventListener('focusin', () => clearTimeout(relogio)); caixa.addEventListener('focusout', conta); conta();
}
/** Só para leitor de tela: posição da mira, etapa do trajeto. */
export function falar(texto: string): void { id('fala').textContent = texto; }
