export const um = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
export function criar<K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}, ...filhos: (Node | string)[]): HTMLElementTagNameMap[K] { const e = Object.assign(document.createElement(tag), o); e.append(...filhos); return e; }
export const num = (n: number, casas = 0): string => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
/** Botões em que só um fica apertado. */
export function escolherUm<T>(pai: HTMLElement, itens: { nome: string; dica?: string; v: T }[], ao: (v: T) => void): (v: T) => void {
  const bs = itens.map((i) => { const b = criar('button', { type: 'button', textContent: i.nome, title: i.dica ?? '' }); b.onclick = () => { marcar(i.v); ao(i.v); }; pai.append(b); return b; });
  const marcar = (v: T) => itens.forEach((i, k) => bs[k].setAttribute('aria-pressed', String(i.v === v)));
  return marcar;
}
