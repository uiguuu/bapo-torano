import type { Acervo } from '../nucleo/acervo.ts';
import { COMERCIOS, DENSIDADES, FAIXAS, limparSemente, NOMES, TRACADOS, type Config } from '../nucleo/config.ts';
import { botao, el, trocarFilhos } from './dom.ts';

const TAMANHOS = [['Pequeno', 64, 48], ['Médio', 104, 80], ['Grande', 144, 112], ['Enorme', 200, 160]] as const;
/** Desenho miúdo de cada traçado, para escolher pelo olho. */
const RISCOS: Record<Config['tracado'], string> = {
  xadrez: 'M0 9h36M0 19h36M12 0v28M24 0v28', avenida: 'M0 12h36M0 16h36M10 0v12M24 0v12M17 16v12M29 16v12', desencontrado: 'M14 0v28M0 11h14M14 18h22M25 0v18M7 11v17', vila: 'M0 14h36M9 5v9M20 14v9M29 5v9', matriz: 'M0 8h36M0 20h36M11 0v28M25 0v28',
};
export interface AoPedir { mudar(c: Partial<Config>): void; sortear(): void; colar(t: string): void; copiar(): void; biblioteca(): void; original(): void }

/** Coluna da esquerda: tudo o que a pessoa escolhe. Refeita a cada pedido novo, guardando o foco. */
export function pintarPedido(onde: HTMLElement, c: Config, codigo: string, acervo: Acervo, externa: boolean, ao: AoPedir): void {
  const foco = document.activeElement instanceof HTMLElement && onde.contains(document.activeElement) ? document.activeElement.dataset.foco : undefined, rolagem = onde.scrollTop, abertos = new Set([...onde.querySelectorAll('details[open]')].map((d) => d.id)), primeira = !onde.childElementCount;
  const numero = (rotulo: string, campo: 'largura' | 'profundidade' | 'populacao', unidade: string) => {
    const [min, max] = FAIXAS[campo];
    return el('label', { className: 'campo' }, el('span', {}, rotulo), el('span', { className: 'entrada' }, el('input', { type: 'number', min: String(min), max: String(max), step: '1', value: String(c[campo]), 'data-foco': campo, id: `campo-${campo}`, aoChange: (e: Event) => { const v = (e.target as HTMLInputElement).valueAsNumber; ao.mudar({ [campo]: Number.isFinite(v) ? Math.round(v) : c[campo] }); } }), el('span', { className: 'unidade' }, unidade)));
  };
  const escolha = <T extends string>(titulo: string, campo: 'tracado' | 'densidade' | 'comercio', opcoes: readonly T[], nomes: Record<T, string>, desenho?: (o: T) => string) =>
    el('fieldset', { className: `escolha ${campo}` }, el('legend', {}, titulo), el('div', { className: 'opcoes' }, ...opcoes.map((o) => el('label', {}, el('input', { type: 'radio', name: campo, value: o, checked: c[campo] === o, 'data-foco': `${campo}-${o}`, aoChange: () => ao.mudar({ [campo]: o }) }), el('span', {}, desenho ? risco(desenho(o)) : null, nomes[o])))));

  const todos = acervo.comercios.map((t) => t.id), ligados = new Set(c.tipos ?? todos), grupos = new Map<string, typeof acervo.comercios[number][]>();
  for (const t of [...acervo.comercios].sort((a, b) => Number(!!a.simples) - Number(!!b.simples) || a.categoria.localeCompare(b.categoria, 'pt-BR'))) grupos.set(t.categoria, [...(grupos.get(t.categoria) ?? []), t]);
  const trocar = (ids: string[], sim: boolean) => { const n = new Set(ligados); ids.forEach((i) => (sim ? n.add(i) : n.delete(i))); const l = todos.filter((i) => n.has(i)); ao.mudar({ tipos: l.length === todos.length ? null : l }); };
  const tamanho = TAMANHOS.find(([, l, p]) => l === c.largura && p === c.profundidade)?.[0];

  trocarFilhos(onde,
    el('section', {}, el('h2', {}, 'Semente'),
      el('div', { className: 'par' }, el('input', { id: 'semente', type: 'text', maxLength: 24, value: c.semente, spellcheck: false, autocomplete: 'off', 'aria-label': 'Semente', 'data-foco': 'semente', aoChange: (e: Event) => { const v = limparSemente((e.target as HTMLInputElement).value); if (v) ao.mudar({ semente: v }); else (e.target as HTMLInputElement).value = c.semente; } }), botao('dado', 'Sortear outra semente', ao.sortear, { mudo: true })),
      el('label', { className: 'codigo' }, el('span', {}, 'Código deste bairro'), el('input', { id: 'codigo', type: 'text', value: codigo, spellcheck: false, autocomplete: 'off', 'data-foco': 'codigo', aoChange: (e: Event) => ao.colar((e.target as HTMLInputElement).value), aoFocus: (e: Event) => (e.target as HTMLInputElement).select() })),
      el('div', { className: 'par' }, botao('duplicar', 'Copiar código', ao.copiar)), el('p', { className: 'nota' }, 'Quem colar este código aqui vê o mesmo bairro.')),
    el('section', {}, el('h2', {}, 'Terreno'), el('div', { className: 'presets', role: 'group', 'aria-label': 'Tamanhos prontos' }, ...TAMANHOS.map(([n, largura, profundidade]) => el('button', { type: 'button', 'aria-pressed': String(tamanho === n), 'data-foco': `tam-${n}`, title: `${largura} × ${profundidade} m`, aoClick: () => ao.mudar({ largura, profundidade }) }, n))), numero('Largura', 'largura', 'm'), numero('Profundidade', 'profundidade', 'm')),
    escolha('Ruas', 'tracado', TRACADOS, NOMES.tracado, (o) => RISCOS[o]),
    escolha('Ocupação', 'densidade', DENSIDADES, NOMES.densidade),
    escolha('Mistura', 'comercio', COMERCIOS, NOMES.comercio),
    el('section', {}, el('h2', {}, 'População'), numero('Pessoas', 'populacao', ''), el('input', { type: 'range', min: '10', max: '1000', step: '10', value: String(c.populacao), 'aria-label': 'Pessoas, controle deslizante', 'data-foco': 'pop-regua', aoInput: (e: Event) => { const n = document.getElementById('campo-populacao') as HTMLInputElement; n.value = (e.target as HTMLInputElement).value; }, aoChange: (e: Event) => ao.mudar({ populacao: (e.target as HTMLInputElement).valueAsNumber }) }), el('p', { className: 'nota' }, 'Mais gente pede mais comércio e mais casas, até onde a rua deixa.')),
    el('section', { className: 'tipos' }, el('h2', {}, 'Tipos de comércio'), el('div', { className: 'par' }, el('button', { type: 'button', 'data-foco': 'todos', disabled: ligados.size === todos.length, aoClick: () => ao.mudar({ tipos: null }) }, 'Todos'), el('button', { type: 'button', 'data-foco': 'nenhum', disabled: !ligados.size, aoClick: () => ao.mudar({ tipos: [] }) }, 'Nenhum')),
      ...[...grupos].map(([g, ts]) => el('fieldset', {}, el('legend', {}, g), ...ts.map((t) => el('label', { className: 'marcar' }, el('input', { type: 'checkbox', checked: ligados.has(t.id), 'data-foco': `tipo-${t.id}`, aoChange: (e: Event) => trocar([t.id], (e.target as HTMLInputElement).checked) }), el('span', {}, t.nome), el('small', {}, `${metro(t.largura)} × ${metro(t.profundidade)} m`)))))),
    el('section', {}, el('h2', {}, 'Biblioteca'), el('p', { className: 'nota' }, `${acervo.nome}: ${acervo.modulos.length} ${acervo.modulos.length === 1 ? 'módulo' : 'módulos'} em uso${acervo.moradias.length ? `, ${acervo.moradias.length} como moradia` : ''}.`), el('div', { className: 'acoes' }, botao('importar', 'Abrir outra biblioteca', ao.biblioteca, { id: 'abrir-biblioteca' }), externa && botao(null, 'Voltar à v1', ao.original, { classe: 'discreto', id: 'biblioteca-original' })),
      acervo.recusados.length > 0 && el('details', { id: 'recusados', open: abertos.has('recusados') }, el('summary', {}, `${acervo.recusados.length} ${acervo.recusados.length === 1 ? 'módulo ficou' : 'módulos ficaram'} de fora`), el('ul', { className: 'problemas' }, ...acervo.recusados.slice(0, 80).map((r) => el('li', {}, r))))));
  if (!primeira) onde.scrollTop = rolagem;
  if (foco) onde.querySelector<HTMLElement>(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const metro = (v: number) => v.toLocaleString('pt-BR');
function risco(d: string): SVGSVGElement { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 36 28'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }
