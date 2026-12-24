/** Monta elementos. Todo texto entra como texto: nada que venha de arquivo vira HTML. */
type Filho = Node | string | null | undefined | false;
type Props = Record<string, unknown>;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...filhos: Filho[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('ao')) e.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k in e && !k.includes('-') && k !== 'list') (e as unknown as Props)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...filhos.filter((f): f is Node | string => f !== null && f !== undefined && f !== false)); return e;
}
export const id = <T extends HTMLElement = HTMLElement>(nome: string): T => document.getElementById(nome) as T;
export function trocarFilhos(e: Element, ...filhos: Filho[]): void { e.replaceChildren(...filhos.filter((f): f is Node | string => f !== null && f !== undefined && f !== false)); }

/** Desenhos simples em traço, numa caixa de 24. Letra maiúscula M começa traço; “f:” no início preenche. */
const TRACOS = {
  selecionar: ['M5 3l13 8-6 1.6L9 19z'], mao: ['M8 12V6a1.5 1.5 0 013 0v5V4.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8c0 4-2.5 7-6 7-3 0-4.6-1.500-6-4l-2-3.600c-.6-1.200.9-2.300 1.900-1.300z'],
  rua: ['M7 3L4 21M17 3l3 18', 'M12 4v3M12 10.500v3M12 17v3'], calcada: ['M3 8c3-3 6-3 9 0s6 3 9 0M3 13c3-3 6-3 9 0s6 3 9 0M3 18c3-3 6-3 9 0s6 3 9 0'],
  edificio: ['M3 11l9-7 9 7M5 9.500V20h14V9.500', 'M10 20v-6h4v6'], entrada: ['M6 21V4h9v17M3 21h18', 'M15 6l4 1.500V21', 'M12 12v1.500'],
  trajeto: ['M6 20a2 2 0 100-4 2 2 0 000 4zM8 18h7a3 3 0 000-6H9a3 3 0 010-6h4', 'M13 3l3.500 3L13 9'],
  via: ['M4 21c0-9 5-6 7-11 1-3 0-5 0-7M12 21c0-6 4-5 7-10 1-3 1-5 1-8'], cruzamento: ['M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6', 'M12 10v4M10 12h4'], janela: ['M4 4h16v16H4z', 'M12 4v16M4 12h16'], quebra: ['M4 4h16v16H4z', 'M13 4l-3 6 4 2-3 8'],
  relevo: ['M2 19l6-10 4 6 3-4 7 8z', 'M2 21.500h20'], escada: ['M3 20h5v-4.500h4.500V11H17V6.500h4.500'], rampa: ['M3 19h18V7z'], elevador: ['M5 3h14v18H5z', 'M9 10l3-3.500L15 10M9 14l3 3.500 3-3.500'], pilha: ['M3 8l9-4 9 4-9 4z', 'M3 12.500l9 4 9-4M3 17l9 4 9-4'],
  desfazer: ['M9 5L4 10l5 5', 'M4 10h9a6 6 0 010 12h-3'], refazer: ['M15 5l5 5-5 5', 'M20 10h-9a6 6 0 000 12h3'],
  novo: ['M6 3h8l4 4v14H6z', 'M12 10v7M8.500 13.500h7'], abrir: ['M3 19V5h6l2 3h9v3', 'M3 19l3-8h16l-3 8z'], exportar: ['M12 3v12M7.500 10.500L12 15l4.500-4.500', 'M4 16v4h16v-4'],
  guardar: ['M4 4h13l3 3v13H4z', 'M8 4v5h7V4M7 20v-7h10v7'], mapas: ['M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z', 'M9 4v14M15 6v14'], ajuda: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M9.500 9.500a2.500 2.500 0 114 2c-1 .700-1.500 1.200-1.500 2.300M12 17v.2'],
  mais: ['M12 5v14M5 12h14'], menos: ['M5 12h14'], tudo: ['M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'], fechar: ['M6 6l12 12M18 6L6 18'],
  horario: ['M19 12a7 7 0 11-2.500-5.400', 'M19.500 3v5h-5'], anti: ['M5 12a7 7 0 102.500-5.400', 'M4.500 3v5h5'], duplicar: ['M8 8h12v12H8z', 'M4 16V4h12'], apagar: ['M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', 'M10.500 11v5M13.500 11v5'],
  importar: ['M12 15V3M7.500 7.500L12 3l4.500 4.500', 'M4 14v6h16v-6'], jogo: ['M4 15l8 4 8-4-8-4z', 'M12 11V5M9.500 7L12 4.500 14.500 7'], andar: ['f:M8 5l11 7-11 7z'], parar: ['f:M7 5h4v14H7zM13 5h4v14h-4z'], certo: ['M4 12.500l5 5L20 6.500'], mira: ['M12 3v6M12 15v6M3 12h6M15 12h6'],
} as const;
export type Icone = keyof typeof TRACOS;
export function icone(nome: Icone): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('icone');
  for (const d of TRACOS[nome]) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), cheio = d.startsWith('f:'); p.setAttribute('d', cheio ? d.slice(2) : d); if (cheio) p.classList.add('cheio'); s.append(p); }
  return s;
}
/** Botão com ícone. Sem rótulo visível, o nome vai para leitores de tela e para a dica. */
export function botao(ic: Icone | null, nome: string, faz: () => void, o: { atalho?: string; mudo?: boolean; classe?: string; id?: string } = {}): HTMLButtonElement {
  return el('button', { type: 'button', id: o.id, className: `${o.mudo ? 'so-icone ' : ''}${o.classe ?? ''}`.trim() || undefined, title: o.atalho ? `${nome} (${o.atalho})` : o.mudo ? nome : undefined, 'aria-label': o.mudo ? nome : undefined, aoClick: faz }, ic && icone(ic), !o.mudo && el('span', {}, nome));
}
