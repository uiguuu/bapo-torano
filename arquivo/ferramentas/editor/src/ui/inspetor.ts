import type { Editor } from '../app/editor.ts';
import type { Loja } from '../app/loja.ts';
import { ajustarPortas, caixaDe, deslocar, porNaParede, portaOcupa } from '../modelo/acoes.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, comprimento, giroDe, medidas, nomeDoItem } from '../modelo/geometria.ts';
import { limpar } from '../modelo/leitor.ts';
import { arredondar, LIMITES } from '../modelo/limites.ts';
import type { Edificio, Giro, Item, Lado, Terreno } from '../modelo/tipos.ts';
import { cor, escolha, numero, texto, type Campo } from './campos.ts';
import { botao, el, trocarFilhos } from './dom.ts';

/** Para onde a frente da peça aponta na planta, com o norte em cima. */
export const PARA_ONDE = ['Para baixo', 'Para a direita', 'Para cima', 'Para a esquerda'] as const;
const LADO: Record<Lado, string> = { frente: 'Frente', direita: 'Lado direito', fundo: 'Fundo', esquerda: 'Lado esquerdo' };

/** Aba “Peça”: medidas e aparência do que está escolhido. Sem escolha, mostra o terreno. */
export class Inspetor {
  private lugar: HTMLElement; private loja: Loja; private editor: Editor; private campos: Campo[] = []; private chave = '';
  constructor(lugar: HTMLElement, loja: Loja, editor: Editor) { this.lugar = lugar; this.loja = loja; this.editor = editor; loja.ouvir(['mapa', 'selecao', 'ajustes', 'ferramenta'], () => this.mostrar()); this.mostrar(); }

  private get itens(): Item[] { return this.loja.mapa.itens.filter((i) => this.loja.selecao.has(i.id)); }
  private mostrar(): void {
    const itens = this.itens, p = this.loja.porta, um = itens.length === 1 ? itens[0] : null, f = this.loja.ferramenta;
    const chave = `${itens.map((i) => i.id).join()}|${p ? `${p.item}:${p.indice}` : ''}|${um?.tipo === 'edificio' ? um.portas.length : ''}|${itens.length ? '' : f.tipo}`;
    if (chave === this.chave) { this.campos.forEach((c) => c.atualizar()); return; }
    this.chave = chave; this.campos = [];
    if (um?.tipo === 'edificio' && p) this.porta(um, p.indice); else if (um) this.peca(um); else if (itens.length) this.varias(itens.length); else this.terreno();
  }
  private montar(titulo: string, sub: string, campos: Campo[], ...resto: (HTMLElement | null)[]): void { this.campos = campos; trocarFilhos(this.lugar, el('h2', {}, titulo), sub && el('p', { className: 'nota' }, sub), ...campos.map((c) => c.no), ...resto); }
  private avisar = (t: string) => this.editor.falar(t, 'aviso');
  private atual<T extends Item>(id: string): T { return this.loja.mapa.itens.find((i) => i.id === id) as T; }

  private botoes(gira: boolean): HTMLElement {
    const e = this.editor;
    return el('div', { className: 'acoes' }, gira && botao('horario', 'Girar', () => e.girar(-1), { atalho: 'R' }), gira && botao('anti', 'Girar ao contrário', () => e.girar(1), { atalho: 'Shift+R', mudo: true }), botao('duplicar', 'Duplicar', () => e.duplicar(), { atalho: 'Ctrl+D' }), botao('apagar', 'Apagar', () => e.apagar(), { atalho: 'Delete', classe: 'perigo' }));
  }
  private levar(): Campo { const c = el('input', { type: 'checkbox', aoChange: () => this.loja.ajustar({ levarDentro: c.checked }) }); const v = () => { c.checked = this.loja.ajustes.levarDentro; }; v(); return { no: el('label', { className: 'marcar' }, c, 'Levar junto os móveis de dentro'), atualizar: v }; }

  private peca(i: Item): void {
    const { editor, loja } = this, id = i.id, ler = <T extends Item>() => this.atual<T>(id), passo = loja.ajustes.encaixe || 0.1, muda = (nome: string, m: Record<string, unknown>) => editor.mudar(nome, (x) => ({ ...x, ...m }) as Item, id);
    const andar = (dx: number, dz: number) => loja.gravar('Mover', deslocar(loja.mapa, editor.levados(new Set([id])), dx, dz));
    const c: Campo[] = [numero('Posição X', () => ler().x, (v) => andar(v - ler().x, 0), LIMITES.coordenada, { passo, avisar: this.avisar }), numero('Posição Z', () => ler().z, (v) => andar(0, v - ler().z), LIMITES.coordenada, { passo, avisar: this.avisar })];
    if ('giro' in i) c.push(escolha('Frente', PARA_ONDE.map((t, k) => [String(k), t] as const), () => String(giroDe(ler())), (v) => { const n = +v - giroDe(ler()); if (n) editor.girar(n); }));
    const lados = (faixa: readonly [number, number]) => (['largura', 'profundidade'] as const).map((k) => numero(k === 'largura' ? 'Largura' : 'Profundidade', () => ler<Edificio>()[k], (v) => editor.mudar('Mudar tamanho', (x) => { const n = { ...x, [k]: v } as Item; return n.tipo === 'edificio' ? ajustarPortas(n) : n; }, id), faixa, { passo, avisar: this.avisar }));
    if (i.tipo === 'rua') { c.push(...lados(LIMITES.area), escolha('Piso', [['asfalto', 'Asfalto'], ['paralelepipedo', 'Paralelepípedo'], ['terra', 'Terra']], () => ler<typeof i>().piso, (v) => muda('Mudar piso', { piso: v }))); this.montar('Rua', 'O risco amarelo aparece sozinho em ruas compridas de asfalto.', c, this.botoes(true)); }
    else if (i.tipo === 'calcada') { c.push(...lados(LIMITES.area), escolha('Piso', [['ondas', 'Pedra portuguesa'], ['cimento', 'Cimento'], ['praca', 'Praça']], () => ler<typeof i>().piso, (v) => muda('Mudar piso', { piso: v }))); this.montar(nomeDoItem(i, loja.mapa), '', c, this.botoes(true)); }
    else if (i.tipo === 'edificio') {
      c.unshift(texto('Nome', () => ler<Edificio>().nome, (v) => muda('Mudar nome', { nome: limpar(v).slice(0, LIMITES.texto) }), LIMITES.texto, 'Aparece na placa'));
      const tinta = (nome: string, k: 'cor' | 'corPiso') => cor(nome, () => ler<Edificio>()[k], (v) => loja.previa({ ...loja.mapa, itens: loja.mapa.itens.map((x) => (x.id === id ? ({ ...x, [k]: v } as Item) : x)) }), (v) => { loja.previa({ ...loja.mapa, itens: loja.mapa.itens.map((x) => (x.id === id ? ({ ...x, [k]: v } as Item) : x)) }); loja.gravar('Mudar cor'); });
      c.push(...lados(LIMITES.edificio), numero('Altura', () => ler<Edificio>().altura, (v) => muda('Mudar altura', { altura: v }), LIMITES.alturaEdificio, { passo: 0.5, avisar: this.avisar }), tinta('Paredes', 'cor'), tinta('Piso', 'corPiso'), escolha('Telhado', [['telha', 'Telha de barro'], ['laje', 'Laje com caixa-d’água']], () => ler<Edificio>().telhado, (v) => muda('Mudar telhado', { telhado: v })));
      const portas = el('div', { className: 'portas' }, el('h3', {}, 'Entradas'), ...i.portas.map((p, k) => el('button', { type: 'button', className: 'linha', aoClick: () => loja.escolher([id], { item: id, indice: k }) }, `${LADO[p.lado]}, ${p.largura.toLocaleString('pt-BR')} m`)), !i.portas.length && el('p', { className: 'nota' }, 'Nenhuma ainda.'), botao('entrada', 'Pôr entrada', () => loja.usar({ tipo: 'entrada' }), { atalho: 'P' }));
      this.montar(i.nome || 'Edifício', '', c, this.levar().no, portas, this.botoes(true));
    } else {
      const [w, d] = medidas(i, loja.mapa), m = i.tipo === 'modulo' ? acharModulo(loja.mapa, i.modulo) : null, k = i.tipo === 'movel' ? itemDoCatalogo(i.movel) : null;
      const sub = `${w.toLocaleString('pt-BR')} × ${d.toLocaleString('pt-BR')} m. ${m ? `Módulo importado, com ${m.pecas.length} caixas, ${m.portas.length} ${m.portas.length === 1 ? 'entrada' : 'entradas'} e ${m.pontos.length} ${m.pontos.length === 1 ? 'ponto de uso' : 'pontos de uso'}. A forma só muda no arquivo de origem.` : k?.solido ? '' : 'Pintada no chão, não atrapalha a passagem.'}`;
      this.montar(nomeDoItem(i, loja.mapa), sub.trim(), c, m ? this.levar().no : null, this.botoes(true));
    }
  }

  private porta(e: Edificio, indice: number): void {
    const { editor, loja } = this, ler = () => this.atual<Edificio>(e.id).portas[indice] ?? e.portas[indice], id = e.id;
    const tentar = (lado: Lado, posicao: number, largura: number, nome: string) => {
      const x = this.atual<Edificio>(id), p = porNaParede(x, lado, posicao, largura);
      if (!p) this.avisar('Esta parede é curta demais para uma entrada.'); else if (portaOcupa(x, p, indice)) this.avisar('Já existe outra entrada neste trecho da parede.'); else editor.mudar(nome, () => ({ ...x, portas: x.portas.map((q, k) => (k === indice ? p : q)) }), id);
    };
    const meio = comprimento(e, ler().lado) / 2;
    this.montar('Entrada', `De ${nomeDoItem(e, loja.mapa)}. Arraste na planta para levar a outra parede.`, [
      escolha('Parede', (Object.keys(LADO) as Lado[]).map((l) => [l, LADO[l]] as const), () => ler().lado, (l) => { tentar(l, 0, ler().largura, 'Mover entrada'); this.campos.forEach((c) => c.atualizar()); }),
      numero('Do meio', () => ler().posicao, (v) => tentar(ler().lado, v, ler().largura, 'Mover entrada'), [-meio, meio], { passo: 0.25, avisar: this.avisar }),
      numero('Largura', () => ler().largura, (v) => { loja.ajustar({ larguraDaPorta: v }); tentar(ler().lado, ler().posicao, v, 'Mudar entrada'); }, LIMITES.porta, { passo: 0.1, avisar: this.avisar }),
    ], this.botoes(false), botao('edificio', 'Voltar ao edifício', () => loja.escolher([id]), { classe: 'discreto' }));
  }
  private varias(n: number): void {
    const r = caixaDe(this.loja.mapa, this.loja.selecao)!;
    this.montar(`${n} peças`, `Juntas ocupam ${arredondar(r.x1 - r.x0).toLocaleString('pt-BR')} × ${arredondar(r.z1 - r.z0).toLocaleString('pt-BR')} m. Giram em volta do próprio meio.`, [], this.levar().no, this.botoes(true));
  }
  private terreno(): void {
    const { loja } = this, t = () => loja.mapa.terreno, muda = (m: Partial<Terreno>) => loja.gravar('Mudar terreno', { ...loja.mapa, terreno: { ...t(), ...m } }), f = loja.ferramenta;
    const lado = (k: 'largura' | 'profundidade', nome: string) => numero(nome, () => t()[k], (v) => { if (v !== t()[k]) muda({ [k]: v }); }, LIMITES.terreno, { passo: 1, avisar: this.avisar });
    const extra = f.tipo === 'entrada' ? [numero('Largura da entrada', () => loja.ajustes.larguraDaPorta, (v) => loja.ajustar({ larguraDaPorta: v }), LIMITES.porta, { passo: 0.1, avisar: this.avisar })] : [];
    this.montar('Terreno', 'Clique numa peça da planta para ver as medidas dela.', [...extra, lado('largura', 'Largura'), lado('profundidade', 'Profundidade'), escolha('Chão', [['grama', 'Grama'], ['terra', 'Terra'], ['cimento', 'Cimento']], () => t().piso, (v) => muda({ piso: v }))]);
  }
}
export const proximoGiro = (g: Giro): string => PARA_ONDE[g].toLowerCase();
