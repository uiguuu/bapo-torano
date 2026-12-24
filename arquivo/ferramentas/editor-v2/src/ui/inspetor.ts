import type { Editor } from '../app/editor.ts';
import type { Loja, PortaEscolhida } from '../app/loja.ts';
import { ajustarPortas, caixaDe, deslocar } from '../modelo/acoes.ts';
import { alturasDe, reassentar } from '../modelo/alturas.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, giroDe, medidas, nomeDoItem } from '../modelo/geometria.ts';
import { limpar } from '../modelo/leitor.ts';
import { arredondar, LIMITES } from '../modelo/limites.ts';
import { extremos, inclinar, redimensionar, type Pincel } from '../modelo/relevo.ts';
import type { Edificio, Giro, Item, Lado } from '../modelo/tipos.ts';
import { cor, escolha, frase, numero, secao, texto, type Campo } from './campos.ts';
import { botao, el, trocarFilhos } from './dom.ts';
import { daLigacao, daParede, daVia, doCruzamento, doEdificio, doPiso, PISOS_DE_CALCADA, PISOS_DE_RUA, type Mesa } from './fichas.ts';

/** Para onde a frente da peça aponta na planta, com o norte em cima. */
export const PARA_ONDE = ['Para baixo', 'Para a direita', 'Para cima', 'Para a esquerda'] as const;

/** Aba “Peça”: medidas e aparência do que está escolhido. Sem escolha, mostra o terreno. */
export class Inspetor {
  private lugar: HTMLElement; private loja: Loja; private editor: Editor; private campos: Campo[] = []; private chave = '';
  constructor(lugar: HTMLElement, loja: Loja, editor: Editor) { this.lugar = lugar; this.loja = loja; this.editor = editor; loja.ouvir(['mapa', 'selecao', 'ajustes', 'ferramenta'], () => this.mostrar()); this.mostrar(); }
  private get mesa(): Mesa { return { loja: this.loja, editor: this.editor, avisar: this.avisar, passo: this.loja.ajustes.encaixe || 0.1, refazer: () => { this.chave = ''; this.mostrar(); } }; }
  /** Muda quando os campos da ficha deixam de ser os mesmos. Enquanto ela é igual, só os valores são atualizados. */
  private forma(i: Item): string {
    const relevo = !!this.loja.mapa.terreno.relevo;
    switch (i.tipo) {
      case 'edificio': return JSON.stringify([i.portas, i.janelas, i.quebras, i.cota === undefined, relevo, i.andares]);
      case 'via': return `${i.classe}${i.pontos.length}`;
      case 'ligacao': return `${i.forma}${i.altura === undefined}${this.loja.pisos}`;
      case 'movel': case 'modulo': return `${i.andar ?? 0}/${relevo}/${'cota' in i}/${alturasDe(this.loja.mapa).plataformaEm(i.x, i.z)?.pisos ?? 0}`;
      case 'cruzamento': return String(i.bracos.length);
      default: return '';
    }
  }

  private get itens(): Item[] { return this.loja.mapa.itens.filter((i) => this.loja.selecao.has(i.id)); }
  private mostrar(): void {
    const itens = this.itens, p = this.loja.porta, um = itens.length === 1 ? itens[0] : null, f = this.loja.ferramenta;
    const chave = `${itens.map((i) => i.id).join()}|${p ? `${p.item}:${p.que ?? ''}${p.indice}` : ''}|${um ? (p ? this.loja.pisos : this.forma(um)) : ''}|${itens.length ? '' : `${f.tipo}${!!this.loja.mapa.terreno.relevo}`}`;
    if (chave === this.chave) { this.campos.forEach((c) => c.atualizar()); return; }
    this.chave = chave; this.campos = [];
    if (um?.tipo === 'edificio' && p) this.parede(um, p); else if (um) this.peca(um); else if (itens.length) this.varias(itens.length); else this.terreno();
  }
  private montar(titulo: string, sub: string, campos: Campo[], ...resto: (HTMLElement | null)[]): void {
    // A ficha pode ser refeita por causa do campo em que se está; quem usa o teclado continua nele.
    const ativo = this.lugar.contains(document.activeElement) ? document.activeElement!.closest('.campo')?.querySelector('label')?.textContent : null;
    this.campos = campos; trocarFilhos(this.lugar, el('h2', {}, titulo), sub && el('p', { className: 'nota' }, sub), ...campos.map((c) => c.no), ...resto);
    if (ativo) for (const c of campos) if (c.no.querySelector('label')?.textContent === ativo) { c.no.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true }); break; }
  }
  private avisar = (t: string) => this.editor.falar(t, 'aviso');
  private atual<T extends Item>(id: string): T { return this.loja.mapa.itens.find((i) => i.id === id) as T; }

  private botoes(gira: boolean): HTMLElement {
    const e = this.editor;
    return el('div', { className: 'acoes' }, gira && botao('horario', 'Girar', () => e.girar(-1), { atalho: 'R' }), gira && botao('anti', 'Girar ao contrário', () => e.girar(1), { atalho: 'Shift+R', mudo: true }), botao('duplicar', 'Duplicar', () => e.duplicar(), { atalho: 'Ctrl+D' }), botao('apagar', 'Apagar', () => e.apagar(), { atalho: 'Delete', classe: 'perigo' }));
  }
  private levar(): Campo { const c = el('input', { type: 'checkbox', aoChange: () => this.loja.ajustar({ levarDentro: c.checked }) }); const v = () => { c.checked = this.loja.ajustes.levarDentro; }; v(); return { no: el('label', { className: 'marcar' }, c, 'Levar junto os móveis de dentro'), atualizar: v }; }

  private peca(i: Item): void {
    const { editor, loja } = this, id = i.id, ler = <T extends Item>() => this.atual<T>(id), passo = loja.ajustes.encaixe || 0.1, muda = (nome: string, m: Record<string, unknown>) => editor.mudar(nome, (x) => ({ ...x, ...m }) as Item, id);
    const andar = (dx: number, dz: number) => { const ids = editor.levados(new Set([id])); loja.gravar('Mover', reassentar(deslocar(loja.mapa, ids, dx, dz), ids, loja.mapa)); };
    const c: Campo[] = [numero('Posição X', () => ler().x, (v) => andar(v - ler().x, 0), LIMITES.coordenada, { passo, avisar: this.avisar }), numero('Posição Z', () => ler().z, (v) => andar(0, v - ler().z), LIMITES.coordenada, { passo, avisar: this.avisar })];
    if ('giro' in i) c.push(escolha('Frente', PARA_ONDE.map((t, k) => [String(k), t] as const), () => String(giroDe(ler())), (v) => { const n = +v - giroDe(ler()); if (n) editor.girar(n); }));
    const lados = (faixa: readonly [number, number]) => (['largura', 'profundidade'] as const).map((k) => numero(k === 'largura' ? 'Largura' : 'Profundidade', () => ler<Edificio>()[k], (v) => editor.mudar('Mudar tamanho', (x) => { const n = { ...x, [k]: v } as Item; return n.tipo === 'edificio' ? ajustarPortas(n) : n; }, id), faixa, { passo, avisar: this.avisar }));
    if (i.tipo === 'rua') { c.push(...lados(LIMITES.area), escolha('Piso', PISOS_DE_RUA, () => ler<typeof i>().piso, (v) => muda('Mudar piso', { piso: v }))); this.montar('Rua', 'O risco amarelo aparece sozinho em ruas compridas de asfalto.', c, this.botoes(true)); }
    else if (i.tipo === 'calcada') { c.push(...lados(LIMITES.area), escolha('Piso', PISOS_DE_CALCADA, () => ler<typeof i>().piso, (v) => muda('Mudar piso', { piso: v }))); this.montar(nomeDoItem(i, loja.mapa), '', c, this.botoes(true)); }
    else if (i.tipo === 'edificio') {
      c.unshift(texto('Nome', () => ler<Edificio>().nome, (v) => muda('Mudar nome', { nome: limpar(v).slice(0, LIMITES.texto) }), LIMITES.texto, 'Aparece na placa'));
      const tinta = (nome: string, k: 'cor' | 'corPiso') => cor(nome, () => ler<Edificio>()[k], (v) => loja.previa({ ...loja.mapa, itens: loja.mapa.itens.map((x) => (x.id === id ? ({ ...x, [k]: v } as Item) : x)) }), (v) => { loja.previa({ ...loja.mapa, itens: loja.mapa.itens.map((x) => (x.id === id ? ({ ...x, [k]: v } as Item) : x)) }); loja.gravar('Mudar cor'); });
      c.push(...lados(LIMITES.edificio), numero('Altura', () => ler<Edificio>().altura, (v) => editor.mudar('Mudar altura', (x) => ajustarPortas({ ...x, altura: v } as Edificio), id), LIMITES.alturaEdificio, { passo: 0.5, avisar: this.avisar }), tinta('Paredes', 'cor'), tinta('Piso', 'corPiso'), escolha('Telhado', [['telha', 'Telha de barro'], ['laje', 'Laje com caixa-d’água'], ['terraco', 'Laje com terraço']], () => ler<Edificio>().telhado, (v) => editor.mudarPisos('Mudar telhado', (x) => ({ ...x, telhado: v }) as Item, id)));
      const e = doEdificio(this.mesa, i); this.montar(i.nome || 'Edifício', '', [...c, ...e.campos], this.levar().no, ...e.resto, this.botoes(true));
    } else if (i.tipo === 'ligacao') { const f = daLigacao(this.mesa, i); this.montar(nomeDoItem(i, loja.mapa), i.forma === 'elevador' ? '' : 'O pé fica na frente e o topo do outro lado.', [...f.campos, ...c], ...f.resto, this.botoes(true)); }
    else if (i.tipo === 'via') { const f = daVia(this.mesa, i); this.montar(nomeDoItem(i, loja.mapa), 'Arraste os pontos na planta ou no 3D para mudar a curva.', f.campos, ...f.resto, this.botoes(true)); }
    else if (i.tipo === 'cruzamento') {
      this.montar(nomeDoItem(i, loja.mapa), '', [...c, ...doCruzamento(this.mesa, i)], this.botoes(true));
    } else {
      const [w, d] = medidas(i, loja.mapa), m = i.tipo === 'modulo' ? acharModulo(loja.mapa, i.modulo) : null, k = i.tipo === 'movel' ? itemDoCatalogo(i.movel) : null;
      const sub = `${w.toLocaleString('pt-BR')} × ${d.toLocaleString('pt-BR')} m. ${m ? `Módulo importado, com ${m.pecas.length} caixas, ${m.portas.length} ${m.portas.length === 1 ? 'entrada' : 'entradas'} e ${m.pontos.length} ${m.pontos.length === 1 ? 'ponto de uso' : 'pontos de uso'}. A forma só muda no arquivo de origem.` : k?.solido ? '' : 'Pintada no chão, não atrapalha a passagem.'}`;
      this.montar(nomeDoItem(i, loja.mapa), sub.trim(), [...c, ...(i.tipo === 'movel' || i.tipo === 'modulo' ? doPiso(this.mesa, i) : [])], m ? this.levar().no : null, this.botoes(true));
    }
  }

  private parede(e: Edificio, p: PortaEscolhida): void {
    const f = daParede(this.mesa, e, p.que ?? 'portas', p.indice); this.montar(f.titulo, f.sub, f.campos, ...f.resto, this.botoes(false), botao('edificio', 'Voltar ao edifício', () => this.loja.escolher([e.id]), { classe: 'discreto' }));
  }
  private varias(n: number): void {
    const r = caixaDe(this.loja.mapa, this.loja.selecao)!;
    this.montar(`${n} peças`, `Juntas ocupam ${arredondar(r.x1 - r.x0).toLocaleString('pt-BR')} × ${arredondar(r.z1 - r.z0).toLocaleString('pt-BR')} m. Giram em volta do próprio meio.`, [], this.levar().no, this.botoes(true));
  }
  private rampa = { desnivel: 3, para: 'fundo' as Lado };
  private terreno(): void {
    const { loja, editor } = this, t = () => loja.mapa.terreno, f = loja.ferramenta, aj = () => loja.ajustes, extra: Campo[] = [];
    const lado = (k: 'largura' | 'profundidade', nome: string) => numero(nome, () => t()[k], (v) => { if (v !== t()[k]) editor.mudarTerreno('Mudar terreno', redimensionar(t(), { [k]: v })); }, LIMITES.terreno, { passo: 1, avisar: this.avisar });
    if (f.tipo === 'entrada') extra.push(numero('Largura da entrada', () => aj().larguraDaPorta, (v) => loja.ajustar({ larguraDaPorta: v }), LIMITES.porta, { passo: 0.1, avisar: this.avisar }));
    if (f.tipo === 'via') extra.push(escolha('Traçar', [['rua', 'Rua com calçadas'], ['calcada', 'Só calçada']], () => aj().classeDaVia, (v) => loja.ajustar({ classeDaVia: v })));
    if (f.tipo === 'relevo') extra.push(secao('Pincel'), escolha<Pincel>('O que faz', [['subir', 'Levanta'], ['baixar', 'Abaixa'], ['aplainar', 'Aplaina'], ['alisar', 'Alisa']], () => aj().pincel, (v) => loja.ajustar({ pincel: v })), numero('Raio', () => aj().raio, (v) => loja.ajustar({ raio: v }), [1, 30], { passo: 0.5, avisar: this.avisar }), numero('Por passada', () => aj().forca, (v) => loja.ajustar({ forca: v }), [0.05, 3], { passo: 0.05, avisar: this.avisar }), secao('Tamanho'));
    const [a, b] = extremos(t()), altos = () => { const [x, y] = extremos(t()); return x || y ? `O terreno vai de ${x.toLocaleString('pt-BR')} a ${y.toLocaleString('pt-BR')} m de altura.` : 'O terreno é plano.'; };
    if (a || b) this.rampa.desnivel = Math.round((b - a) * 100) / 100;
    this.montar('Terreno', f.tipo === 'relevo' ? '' : 'Clique numa peça da planta para ver as medidas dela.', [...extra, lado('largura', 'Largura'), lado('profundidade', 'Profundidade'), escolha('Chão', [['grama', 'Grama'], ['terra', 'Terra'], ['cimento', 'Cimento']], () => t().piso, (v) => editor.mudarTerreno('Mudar terreno', { ...t(), piso: v })),
      secao('Relevo'), frase(altos), numero('Desnível', () => this.rampa.desnivel, (v) => { this.rampa.desnivel = v; }, [0.5, 40], { passo: 0.5, avisar: this.avisar }), escolha<Lado>('Sobe para', [['fundo', 'O fundo'], ['frente', 'A frente'], ['direita', 'A direita'], ['esquerda', 'A esquerda']], () => this.rampa.para, (v) => { this.rampa.para = v; })],
    el('div', { className: 'acoes' }, botao('rampa', 'Inclinar', () => editor.mudarTerreno('Inclinar terreno', inclinar(t(), this.rampa.desnivel, this.rampa.para)), { id: 'inclinar' }), f.tipo !== 'relevo' && botao('relevo', 'Esculpir', () => loja.usar({ tipo: 'relevo' }), { atalho: 'L' }), !!(a || b) && botao(null, 'Zerar relevo', () => { editor.zerarRelevo(); editor.falar('Relevo zerado.', 'desfazer'); }, { classe: 'discreto' })),
    a || b ? el('p', { className: 'nota' }, 'Inclinar troca o relevo inteiro por uma ladeira reta.') : null);
  }
}
export const proximoGiro = (g: Giro): string => PARA_ONDE[g].toLowerCase();
