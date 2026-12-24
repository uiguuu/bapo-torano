/** Cria elementos só com texto e atributos. Nada nesta interface usa innerHTML, porque nomes vêm de arquivos de fora. */
type Filho = Node | string | null | undefined | false;
interface Opcoes { classe?: string; rotulo?: string; dica?: string; tipo?: string; attrs?: Record<string, string>; clique?: (e: MouseEvent) => void }
export function cria<K extends keyof HTMLElementTagNameMap>(tag: K, o: Opcoes = {}, ...filhos: Filho[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (o.classe) e.className = o.classe;
  if (o.rotulo) e.setAttribute('aria-label', o.rotulo);
  if (o.dica) e.title = o.dica;
  if (tag === 'button') (e as HTMLButtonElement).type = 'button';
  if (o.tipo) (e as HTMLInputElement).type = o.tipo;
  for (const [k, v] of Object.entries(o.attrs ?? {})) e.setAttribute(k, v);
  if (o.clique) e.addEventListener('click', o.clique as EventListener);
  for (const f of filhos) if (f) e.append(f);
  return e;
}

const TRACOS = {
  esquerda: 'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 0 12h-3', direita: 'm15 5 5 5-5 5M20 10h-9a6 6 0 0 0 0 12h3', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', pausa: 'M8 5v14M16 5v14', tocar: 'M7 4v16l13-8z',
  antes: 'm15 5-7 7 7 7', depois: 'm9 5 7 7-7 7', dado: 'M4 4h16v16H4zM8.5 8.5v.01M15.5 15.5v.01M12 12v.01M15.5 8.5v.01M8.5 15.5v.01', estrela: 'm12 3 2.8 5.9 6.2.8-4.6 4.4 1.2 6.4L12 17.3l-5.6 3.2 1.2-6.4L3 9.7l6.2-.8z',
  desfazer: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H8', refazer: 'm16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h6', salvar: 'M12 4v11m-5-5 5 5 5-5M4 20h16', abrir: 'M12 15V4M7 9l5-5 5 5M4 20h16', fechar: 'm6 6 12 12M18 6 6 18', nada: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M5.7 5.7l12.6 12.6',
} as const;
export type Icone = keyof typeof TRACOS;
export function icone(n: Icone): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('icone', `i-${n}`); p.setAttribute('d', TRACOS[n]); s.append(p); return s;
}
/** Troca o desenho de um botão sem recriar o botão, para o foco do teclado não se perder. */
export const trocarIcone = (b: HTMLElement, n: Icone) => b.querySelector('svg')!.replaceWith(icone(n));
