import { arredondar, prender } from '../modelo/limites.ts';
import { el } from './dom.ts';

/** Um campo sabe se mostrar de novo quando o mapa muda, sem atropelar quem está digitando nele. */
export interface Campo { no: HTMLElement; atualizar: () => void }
let serie = 0;
const linha = (nome: string, e: HTMLElement, unidade?: string): HTMLElement => { e.id ||= `c${++serie}`; return el('div', { className: 'campo' }, el('label', { htmlFor: e.id }, nome), el('span', { className: 'entrada' }, e, unidade && el('span', { className: 'unidade', 'aria-hidden': 'true' }, unidade))); };

export function numero(nome: string, ler: () => number, gravar: (v: number) => void, faixa: readonly [number, number], o: { passo?: number; unidade?: string; avisar?: (t: string) => void } = {}): Campo {
  const e = el('input', { type: 'number', step: 'any', min: String(faixa[0]), max: String(faixa[1]), inputMode: 'decimal' }), mostrar = () => { e.value = String(arredondar(ler())); };
  // As setas do teclado seguem o passo do editor, mas qualquer medida digitada é aceita.
  e.addEventListener('keydown', (ev) => { if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return; ev.preventDefault(); const v = Number.isFinite(e.valueAsNumber) ? e.valueAsNumber : ler(); e.value = String(arredondar(prender(v + (ev.key === 'ArrowUp' ? 1 : -1) * (o.passo ?? 0.5), faixa))); e.dispatchEvent(new Event('change')); });
  e.addEventListener('change', () => { const v = e.valueAsNumber; if (!Number.isFinite(v)) { o.avisar?.(`${nome} precisa ser um número.`); mostrar(); return; } const p = prender(arredondar(v), faixa); if (p !== arredondar(v)) o.avisar?.(`${nome} vai de ${faixa[0].toLocaleString('pt-BR')} a ${faixa[1].toLocaleString('pt-BR')}${o.unidade ? ` ${o.unidade}` : ''}.`); gravar(p); mostrar(); });
  mostrar(); return { no: linha(nome, e, o.unidade ?? 'm'), atualizar: () => { if (document.activeElement !== e) mostrar(); } };
}
export function texto(nome: string, ler: () => string, gravar: (v: string) => void, max: number, dica = ''): Campo {
  const e = el('input', { type: 'text', maxLength: max, placeholder: dica, autocomplete: 'off' }), mostrar = () => { e.value = ler(); };
  e.addEventListener('change', () => { gravar(e.value); mostrar(); }); mostrar();
  return { no: linha(nome, e), atualizar: () => { if (document.activeElement !== e) mostrar(); } };
}
export function escolha<T extends string>(nome: string, opcoes: readonly (readonly [T, string])[], ler: () => T, gravar: (v: T) => void): Campo {
  const e = el('select', {}, ...opcoes.map(([v, t]) => el('option', { value: v }, t))), mostrar = () => { e.value = ler(); };
  e.addEventListener('change', () => gravar(e.value as T)); mostrar(); return { no: linha(nome, e), atualizar: mostrar };
}
/** Subtítulo no meio dos campos. */
export const secao = (t: string): Campo => ({ no: el('h3', {}, t), atualizar: () => {} });
/** Frase que acompanha o mapa. */
export function frase(ler: () => string): Campo { const no = el('p', { className: 'nota' }), atualizar = () => { no.textContent = ler(); no.hidden = !no.textContent; }; atualizar(); return { no, atualizar }; }
export function marcar(nome: string, ler: () => boolean, gravar: (v: boolean) => void): Campo { const c = el('input', { type: 'checkbox', aoChange: () => { gravar(c.checked); v(); } }), v = () => { c.checked = ler(); }; v(); return { no: el('label', { className: 'marcar' }, c, nome), atualizar: v }; }
/** A cor aparece no mapa enquanto se escolhe e só entra no histórico quando a pessoa fecha o seletor. */
export function cor(nome: string, ler: () => string, provar: (v: string) => void, gravar: (v: string) => void): Campo {
  const e = el('input', { type: 'color' }), mostrar = () => { e.value = ler(); };
  e.addEventListener('input', () => provar(e.value)); e.addEventListener('change', () => gravar(e.value)); mostrar(); return { no: linha(nome, e), atualizar: mostrar };
}
