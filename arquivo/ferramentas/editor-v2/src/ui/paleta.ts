import type { Editor } from '../app/editor.ts';
import type { Ferramenta, Loja } from '../app/loja.ts';
import { oficina } from '../cena/oficina.ts';
import { CATALOGO } from '../modelo/catalogo.ts';
import type { Modulo } from '../modelo/tipos.ts';
import { botao, el, icone, trocarFilhos, type Icone } from './dom.ts';

/** Chave, nome, desenho, tecla e o que vai para a mão. */
type Linha = readonly [string, string, Icone, string, Ferramenta?];
const FERRAMENTAS: readonly Linha[] = [
  ['selecionar', 'Selecionar', 'selecionar', 'V'], ['mao', 'Mover a vista', 'mao', 'H'], ['rua', 'Rua', 'rua', 'U'], ['calcada', 'Calçada', 'calcada', 'C'],
  ['edificio', 'Edifício', 'edificio', 'E'], ['entrada', 'Entrada', 'entrada', 'P'], ['trajeto', 'Trajeto', 'trajeto', 'T'],
];
const CURVAS: readonly Linha[] = [['via', 'Rua em curva', 'via', 'B'], ['cruzamento', 'Cruzamento', 'cruzamento', 'X'], ['janela', 'Janela', 'janela', 'J'], ['quebra', 'Destrutível', 'quebra', 'Q']];
const ALTURAS: readonly Linha[] = [['relevo', 'Relevo', 'relevo', 'L'], ['escada', 'Escada', 'escada', 'D', { tipo: 'ligacao', forma: 'escada' }], ['rampa', 'Rampa', 'rampa', 'M', { tipo: 'ligacao', forma: 'rampa' }], ['elevador', 'Elevador', 'elevador', 'K', { tipo: 'ligacao', forma: 'elevador' }]];
const daLinha = ([chave, , , , f]: Linha): Ferramenta => f ?? ({ tipo: chave } as Ferramenta);
const mesma = (a: Ferramenta, b: Ferramenta) => a.tipo === b.tipo && (a.tipo !== 'ligacao' || b.tipo !== 'ligacao' || a.forma === b.forma);
export const POR_TECLA: ReadonlyMap<string, Ferramenta> = new Map([...FERRAMENTAS, ...CURVAS, ...ALTURAS].map((l) => [l[3].toLowerCase(), daLinha(l)]));
const FOTOS = new WeakMap<Modulo, HTMLCanvasElement | null>();

/** Coluna da esquerda: ferramentas, peças do catálogo e módulos trazidos de arquivo. */
export class Paleta {
  private botoes: { b: HTMLButtonElement; e: (f: Ferramenta) => boolean }[] = [];
  private dosModulos: Paleta['botoes'] = []; private lista = el('div', { className: 'pecas' }); private nota = el('p', { className: 'nota' }); private mostrados: readonly Modulo[] | null = null;
  private tirar: HTMLButtonElement;

  private loja: Loja; private editor: Editor;
  constructor(lugar: HTMLElement, loja: Loja, editor: Editor, importar: () => void, limpar: () => void) {
    this.loja = loja; this.editor = editor;
    const grade = (rotulo: string, linhas: readonly Linha[]) => el('div', { className: 'ferramentas', role: 'group', 'aria-label': rotulo }, ...linhas.map((l) => {
      const [chave, nome, ic, tecla] = l, alvo = daLinha(l);
      const b = el('button', { type: 'button', 'data-ferramenta': chave, title: `${nome} (${tecla})`, aoClick: () => editor.loja.usar(alvo) }, icone(ic), el('span', { className: nome.split(' ').some((p) => p.length > 9) ? 'comprido' : '' }, nome)); this.botoes.push({ b, e: (f) => mesma(f, alvo) }); return b;
    })), caixa = (t: string, linhas: readonly Linha[]) => el('details', { open: true }, el('summary', {}, t), grade(t, linhas));
    const grupos = [...new Set(CATALOGO.map((c) => c.grupo))].map((g) => el('details', { open: true }, el('summary', {}, g), el('div', { className: 'pecas' }, ...CATALOGO.filter((c) => c.grupo === g).map((c) => {
      const b = this.peca(c.nome, `${c.largura.toLocaleString('pt-BR')} × ${c.profundidade.toLocaleString('pt-BR')} m`, oficina.miniaturaDoMovel(c.id, 132, 96), c.cor, () => this.pegar({ tipo: 'movel', movel: c.id })); b.dataset.movel = c.id; this.botoes.push({ b, e: (f) => f.tipo === 'movel' && f.movel === c.id }); return b;
    }))));
    this.tirar = botao(null, 'Tirar os que o mapa não usa', limpar, { classe: 'discreto' });
    const modulos = el('details', { open: true, id: 'modulos' }, el('summary', {}, 'Módulos importados'), this.nota, this.lista, botao('importar', 'Importar módulos', importar, { id: 'importar-modulos' }), this.tirar);
    lugar.append(grade('Ferramentas', FERRAMENTAS), caixa('Relevo e andares', ALTURAS), caixa('Curvas e paredes', CURVAS), modulos, ...grupos);
    loja.ouvir(['ferramenta'], () => this.acender()); loja.ouvir(['mapa'], () => this.modulos()); this.modulos(); this.acender();
  }
  private pegar(f: Ferramenta): void { this.editor.giroNovo = 0; this.loja.usar(f); }
  private peca(nome: string, medida: string, foto: HTMLCanvasElement | null, cor: string, faz: () => void): HTMLButtonElement {
    const quadro = foto ?? el('span', { className: 'amostra' }); if (!foto) quadro.style.background = cor; else foto.setAttribute('aria-hidden', 'true');
    return el('button', { type: 'button', className: 'peca', title: `${nome}, ${medida}`, aoClick: faz }, quadro, el('span', { className: nome.split(' ').some((p) => p.length > 10) ? 'comprido' : '' }, nome));
  }
  private modulos(): void {
    const ms = this.loja.mapa.modulos; if (ms === this.mostrados) return; this.mostrados = ms;
    this.dosModulos = []; this.nota.textContent = ms.length ? `${ms.length} ${ms.length === 1 ? 'módulo pronto' : 'módulos prontos'} para usar.` : 'Construções e objetos prontos, trazidos de um arquivo .json.'; this.tirar.hidden = !ms.length;
    trocarFilhos(this.lista, ...ms.map((m) => {
      if (!FOTOS.has(m)) FOTOS.set(m, oficina.miniaturaDoModulo(m, 132, 96));
      const foto = FOTOS.get(m)!; const b = this.peca(m.nome, `${m.largura.toLocaleString('pt-BR')} × ${m.profundidade.toLocaleString('pt-BR')} m`, foto, '#8c4f2b', () => this.pegar({ tipo: 'modulo', modulo: m.id })); b.dataset.modulo = m.id; this.dosModulos.push({ b, e: (f) => f.tipo === 'modulo' && f.modulo === m.id }); return b;
    })); this.acender();
  }
  private acender(): void { const f = this.loja.ferramenta; for (const { b, e } of [...this.botoes, ...this.dosModulos]) b.setAttribute('aria-pressed', String(e(f))); }
}
