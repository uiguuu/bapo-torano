export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
}
export function botao(texto: string, aoClicar: () => void, classe = ''): HTMLButtonElement { const b = el('button', classe, texto); b.onclick = aoClicar; return b; }
export const marcar = (id: string, ligado: boolean) => $(id).setAttribute('aria-pressed', String(ligado));
export const relogio = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const plural = (q: number, um: string, mais: string) => (q === 1 ? `1 ${um}` : `${q} ${mais}`);
/** 1.5 → "1,5". */
export const numero = (v: number, casas = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
