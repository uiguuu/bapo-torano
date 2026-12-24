import type { Ajuste, Valores } from '../cenas/cena.ts';
import { criar, num } from './dom.ts';

/** Monta os controles de uma lista de ajustes. ao recebe a mudança quando a pessoa solta o controle. */
export function formulario(pai: HTMLElement, ajustes: Ajuste[], v: Valores, ao: (id: string, valor: number) => void): void {
  pai.replaceChildren(...ajustes.map((a) => {
    if (a.tipo === 'chave') { const i = criar('input', { type: 'checkbox', checked: !!v[a.id] }); i.onchange = () => ao(a.id, i.checked ? 1 : 0); return criar('label', { className: 'chave' }, a.nome, i); }
    if (a.tipo === 'escolha') { const s = criar('select'); a.opcoes.forEach((o, k) => s.append(criar('option', { value: String(k), textContent: o, selected: v[a.id] === k }))); s.onchange = () => ao(a.id, Number(s.value)); return criar('label', { className: 'linha' }, a.nome, criar('span'), s); }
    const casas = (String(a.passo).split('.')[1] ?? '').length, ler = (x: number) => num(x, casas) + (a.unidade ?? ''), o = criar('output', { textContent: ler(v[a.id]) });
    const i = criar('input', { type: 'range', min: String(a.de), max: String(a.ate), step: String(a.passo) }); i.value = String(v[a.id]);
    i.oninput = () => { o.textContent = ler(Number(i.value)); }; i.onchange = () => ao(a.id, Number(i.value));
    return criar('label', { className: 'linha' }, a.nome, o, i);
  }));
}
