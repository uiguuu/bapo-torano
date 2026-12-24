import type { Editor } from '../app/editor.ts';
import type { Loja } from '../app/loja.ts';
import { deslocar, encaixarEm, LARGURA_DO_VAO, pecaNova, TAMANHO_PADRAO, trocar, trocarVaos, vaos, viaNova, type Que } from '../modelo/acoes.ts';
import { alturasDe, aparece, reassentar } from '../modelo/alturas.ts';
import { centrado, dentro, ehChao, nomeDoItem, pegada } from '../modelo/geometria.ts';
import { arredondar, LIMITES, prender } from '../modelo/limites.ts';
import { moverPonto, pontosNoMapa } from '../modelo/manchas.ts';
import { esculpir } from '../modelo/relevo.ts';
import type { Item, Mapa, Ponto, PontoNoAndar, Ret, Via } from '../modelo/tipos.ts';
import { ALCAS, type Alca } from './alcas.ts';
import { atrapalha, itemEm, paredePerto, portaEm, type LugarDePorta } from './busca.ts';
import { cruzamentoNovo, ligacaoPara, LISTA_DA_FERRAMENTA, noAndar, noEm, vaoNovo } from './novas.ts';
import type { Lugar, Olho } from './olho.ts';
import type { Toque } from './ponteiro.ts';

export type Gesto =
  | { tipo: 'deslizar' }
  | { tipo: 'clicar'; x: number; y: number; item: Item | null; lugar: Lugar; somar: boolean }
  | { tipo: 'mover'; base: Mapa; ids: ReadonlySet<string>; lugar: Lugar; rx: number; rz: number }
  | { tipo: 'medir'; base: Mapa; id: string; r: Ret; alca: Alca }
  | { tipo: 'cercar'; x: number; z: number; antes: ReadonlySet<string> }
  | { tipo: 'area'; que: 'rua' | 'calcada' | 'edificio'; x: number; z: number; px: number; py: number }
  | { tipo: 'porta'; base: Mapa; item: string; indice: number; que?: Que; lugar: Lugar }
  | { tipo: 'esculpir'; alvo: number; x: number; z: number }
  | { tipo: 'no'; base: Mapa; id: string; indice: number }
  | { tipo: 'ponta'; base: Mapa; id: string; ponta: 'de' | 'para' };

const SETAS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const CURSOR: Partial<Record<Gesto['tipo'], string>> = { deslizar: 'grabbing', mover: 'move', porta: 'move', ponta: 'move', no: 'move' };

/** Transforma gestos em ações do editor. Uma só para as duas vistas: o que está na mão aparece igual na planta e na prévia. */
export class Mao {
  falar: (t: string) => void = () => {};
  aoMoverPonteiro: (p: Ponto | null) => void = () => {};
  /** Chamado quando algo que não está no mapa muda: fantasma, cerca, mira. */
  aoMudar: () => void = () => {};
  gesto: Gesto | null = null;
  fantasma: { item: Item; serve: boolean } | null = null;
  vaga: LugarDePorta | null = null; partida: PontoNoAndar | null = null;
  /** Pontos já clicados da rua em curva que está sendo traçada. */
  tracado: [number, number][] = []; cerca: Ret | null = null;
  mira: Ponto | null = null; ponteiro: Lugar | null = null;
  private loja: Loja; private editor: Editor;
  private olho: Olho | null = null; private solto = false; private espaco = false; private ultimo: Toque | null = null; private tela: [number, number] | null = null;

  constructor(loja: Loja, editor: Editor) {
    this.loja = loja; this.editor = editor;
    loja.ouvir(['mapa', 'selecao'], () => { if (!this.gesto && this.olho && this.tela) this.cursor(); });
    loja.ouvir(['ferramenta'], () => { this.partida = null; this.tracado = []; this.espreitar(); this.aoMudar(); });
    loja.ouvir(['andar'], () => { this.espreitar(); this.aoMudar(); });
    window.addEventListener('keydown', (ev) => { if (ev.code === 'Space' && !this.espaco && !(ev.target as HTMLElement).closest?.('button, input, select, textarea, dialog, summary, a')) { this.espaco = true; ev.preventDefault(); this.cursor(); } });
    window.addEventListener('keyup', (ev) => { if (ev.code === 'Space') { this.espaco = false; this.cursor(); } });
  }
  get temPartida(): boolean { return this.partida !== null; }
  /** Onde está a ponta do que se faz agora, venha do mouse ou das setas. */
  get aqui(): Ponto | null { return this.mira ?? this.ponteiro; }

  /** Onde o pincel do relevo vai passar. */
  get pincel(): (Ponto & { raio: number }) | null { const p = this.aqui; return this.loja.ferramenta.tipo === 'relevo' && p ? { x: p.x, z: p.z, raio: this.loja.ajustes.raio } : null; }

  // ——— encaixe ———
  encaixar = (v: number): number => { const e = this.solto ? 0 : this.loja.ajustes.encaixe; return e ? arredondar(Math.round(v / e) * e) : Math.round(v * 100) / 100; };
  /** Áreas e construções alinham a quina à grade; móveis, o centro. */
  private encaixarItem(i: Item): Item { if (i.tipo === 'movel') return { ...i, x: this.encaixar(i.x), z: this.encaixar(i.z) }; const r = pegada(i, this.loja.mapa); return { ...i, x: arredondar(this.encaixar(r.x0) + (r.x1 - r.x0) / 2), z: arredondar(this.encaixar(r.z0) + (r.z1 - r.z0) / 2) }; }
  private pecaDaMao(p: Ponto): Item | null {
    const f = this.loja.ferramenta, base = { id: '', x: p.x, z: p.z, giro: this.editor.giroNovo };
    const { mapa, andar } = this.loja, noPiso = (i: Item): Item => (andar && !ehChao(i) ? ({ ...i, ...noAndar(mapa, i, andar) } as Item) : i);
    if (f.tipo === 'movel') return noPiso(this.encaixarItem({ ...base, tipo: 'movel', movel: f.movel }));
    if (f.tipo === 'modulo') return noPiso(this.encaixarItem({ ...base, tipo: 'modulo', modulo: f.modulo }));
    if (f.tipo === 'cruzamento') return this.encaixarItem(cruzamentoNovo(p.x, p.z, base.giro));
    if (f.tipo === 'ligacao') { const l = this.encaixarItem(ligacaoPara(mapa, f.forma, p, base.giro, andar)); return this.encaixarItem(ligacaoPara(mapa, f.forma, l, base.giro, andar)); }
    if (f.tipo === 'via') { const q: [number, number] = [this.encaixar(p.x), this.encaixar(p.z)], u = this.tracado.at(-1); return u && Math.hypot(u[0] - q[0], u[1] - q[1]) > 0.3 ? viaNova([...this.tracado, q], this.loja.ajustes.classeDaVia) : this.tracado.length > 1 ? viaNova(this.tracado, this.loja.ajustes.classeDaVia) : null; }
    if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio') { const [w, d] = TAMANHO_PADRAO[f.tipo]; return this.encaixarItem(pecaNova(f.tipo, centrado(p.x, p.z, w, d))); }
    return null;
  }

  /** Atualiza o que aparece sob o ponteiro ou a mira antes de clicar. */
  espreitar(): void {
    const p = this.aqui, f = this.loja.ferramenta; this.fantasma = null; this.vaga = null;
    if (p && !this.gesto) {
      const item = this.pecaDaMao(p); if (item) this.fantasma = { item, serve: item.tipo === 'via' || !atrapalha(this.loja.mapa, item) };
      if (f.tipo in LISTA_DA_FERRAMENTA) this.vaga = this.parede(p, LISTA_DA_FERRAMENTA[f.tipo]!);
    }
    this.cursor();
  }
  private parede(p: Lugar, que: Que): LugarDePorta | null { const { mapa, ajustes, andar } = this.loja; return paredePerto(mapa, p.x, p.z, que === 'portas' ? ajustes.larguraDaPorta : LARGURA_DO_VAO[que], this.encaixar, undefined, 1.5, p.andar ?? andar, que); }
  paira(t: Toque | null, olho: Olho): void {
    this.olho = olho; this.solto = !!t?.ev.altKey;
    if (t) { this.tela = [t.x, t.y]; this.ponteiro = this.apontado(t.x, t.y); this.mira = null; } else { this.tela = null; this.ponteiro = null; }
    this.aoMoverPonteiro(this.ponteiro); this.espreitar(); this.aoMudar();
  }
  /** Quem procura parede aponta para ela; o resto aponta para o chão. */
  private apontado(px: number, py: number): Lugar {
    if (this.loja.ferramenta.tipo in LISTA_DA_FERRAMENTA) return this.olho!.lugarSob(px, py);
    const [x, z] = this.olho!.paraMapa(px, py); return { x, z };
  }
  private cursor(): void {
    const o = this.olho; if (!o) return;
    const f = this.loja.ferramenta.tipo, g = this.gesto; let c = f === 'selecionar' ? (o.nome === 'maquete' ? 'grab' : 'default') : 'crosshair';
    if (this.espaco || f === 'mao') c = 'grab';
    if (g) c = g.tipo === 'medir' ? ALCAS[g.alca].cursor : CURSOR[g.tipo] ?? c;
    else if (f === 'selecionar' && !this.espaco && this.tela) {
      const [x, y] = this.tela, a = this.alcaEm(x, y);
      if (a) c = ALCAS[a].cursor; else if (noEm(this.unicaVia(), o, x, y) >= 0) c = 'move'; else if (this.pontaEm(x, y) || o.portaSob(x, y)) c = 'pointer';
      else { const i = o.itemSob(x, y); if (i) c = this.loja.selecao.has(i.id) ? 'move' : 'pointer'; }
    }
    o.cursor(c);
  }

  unicaArea() { const { mapa, selecao, porta } = this.loja; if (selecao.size !== 1 || porta) return null; const i = mapa.itens.find((q) => selecao.has(q.id)); return i && (i.tipo === 'rua' || i.tipo === 'calcada' || i.tipo === 'edificio') ? i : null; }
  unicaVia(): Via | null { const { mapa, selecao } = this.loja; if (selecao.size !== 1) return null; const i = mapa.itens.find((q) => selecao.has(q.id)); return i?.tipo === 'via' ? i : null; }
  private alcaEm(px: number, py: number): Alca | null {
    const i = this.unicaArea(); if (!i) return null;
    const r = pegada(i, this.loja.mapa); let melhor: Alca | null = null, d = 9;
    for (const a of Object.keys(ALCAS) as Alca[]) { const [x, y] = this.olho!.naTela(...ALCAS[a].onde(r)), q = Math.max(Math.abs(px - x), Math.abs(py - y)); if (q <= d) { d = q; melhor = a; } }
    return melhor;
  }
  private pontaEm(px: number, py: number): { id: string; ponta: 'de' | 'para' } | null { for (const t of this.loja.mapa.trajetos) for (const ponta of ['para', 'de'] as const) { const [x, y] = this.olho!.naTela(t[ponta].x, t[ponta].z, t[ponta].andar ?? 0); if (Math.hypot(x - px, y - py) < 13) return { id: t.id, ponta }; } return null; }

  // ——— gestos ———
  baixa(t: Toque, olho: Olho): void {
    this.olho = olho; this.tela = [t.x, t.y]; this.solto = t.ev.altKey; const f = this.loja.ferramenta, { mapa } = this.loja; this.mira = null; this.ponteiro = this.apontado(t.x, t.y);
    const { x, z } = this.ponteiro;
    if (t.ev.button === 1 || t.ev.button === 2 || this.espaco || f.tipo === 'mao') { this.gesto = { tipo: 'deslizar' }; this.ultimo = t; this.cursor(); return; }
    if (t.ev.button !== 0) return;
    if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio') { this.gesto = { tipo: 'area', que: f.tipo, x: this.encaixar(x), z: this.encaixar(z), px: t.x, py: t.y }; return; }
    if (f.tipo === 'relevo') { this.gesto = { tipo: 'esculpir', alvo: alturasDe(mapa).terreno(x, z), x, z }; this.passarPincel(x, z); this.aoMudar(); return; }
    if (f.tipo === 'selecionar' || f.tipo === 'trajeto') { const q = this.pontaEm(t.x, t.y); if (q && !(f.tipo === 'trajeto' && this.partida)) { this.loja.escolher([q.id]); this.gesto = { tipo: 'ponta', base: mapa, ...q }; return; } }
    if (f.tipo !== 'selecionar') { this.espreitar(); return; } // peça, entrada e trajeto entram ao soltar
    const somar = t.ev.shiftKey || t.ev.ctrlKey || t.ev.metaKey, alca = this.alcaEm(t.x, t.y);
    if (alca && !somar) { const i = this.unicaArea()!; this.gesto = { tipo: 'medir', base: mapa, id: i.id, r: pegada(i, mapa), alca }; return; }
    const via = this.unicaVia(), no = somar ? -1 : noEm(via, olho, t.x, t.y); if (no >= 0) { this.gesto = { tipo: 'no', base: mapa, id: via!.id, indice: no }; return; }
    const porta = olho.portaSob(t.x, t.y), item = olho.itemSob(t.x, t.y), lugar = olho.lugarSob(t.x, t.y);
    if (porta && !somar && item?.tipo !== 'movel') { this.loja.escolher([porta.item], porta); this.gesto = { tipo: 'porta', base: mapa, ...porta, lugar }; return; }
    this.gesto = { tipo: 'clicar', x: t.x, y: t.y, item, lugar, somar }; this.ultimo = t;
  }

  move(t: Toque, olho: Olho): void {
    this.olho = olho; this.tela = [t.x, t.y]; this.solto = t.ev.altKey; let g = this.gesto; const { loja } = this;
    if (!g) { this.paira(t, olho); return; }
    if (g.tipo === 'clicar') { if (Math.hypot(t.x - g.x, t.y - g.y) < 4) return; g = this.gesto = this.comecarArraste(g); this.cursor(); }
    if (g.tipo === 'deslizar') { olho.deslizar(t.x - this.ultimo!.x, t.y - this.ultimo!.y); this.ultimo = t; this.aoMudar(); return; }
    const [x, z] = olho.paraMapa(t.x, t.y, 'lugar' in g ? g.lugar.y : undefined); this.ponteiro = { x, z }; this.aoMoverPonteiro(this.ponteiro);
    switch (g.tipo) {
      case 'mover': loja.previa(reassentar(deslocar(g.base, g.ids, arredondar(this.encaixar(g.rx + x - g.lugar.x) - g.rx), arredondar(this.encaixar(g.rz + z - g.lugar.z) - g.rz)), g.ids, g.base)); break;
      case 'medir': this.medir(g, x, z); break;
      case 'cercar': case 'area': this.cerca = this.retDaCerca(g, x, z); break;
      case 'porta': { const { base, item, indice, que = 'portas' } = g, e = base.itens.find((i) => i.id === item); if (e?.tipo !== 'edificio') break; const lista = vaos(e, que), v = paredePerto(base, x, z, lista[indice].largura, this.encaixar, { item, indice }, 1.5, lista[indice].andar, que); if (v?.serve) loja.previa(trocar(base, e.id, () => trocarVaos(e, que, lista.map((q, k) => (k === indice ? { ...q, ...v.porta } : q))))); break; }
      case 'esculpir': if (Math.hypot(x - g.x, z - g.z) >= loja.ajustes.raio * 0.12) { g.x = x; g.z = z; this.passarPincel(x, z); } break;
      case 'no': { const { id, indice } = g; loja.previa(trocar(g.base, id, (i) => (i.tipo === 'via' ? moverPonto(i, indice, this.encaixar(x), this.encaixar(z)) : i))); break; }
      case 'ponta': { const { id, ponta } = g, q = noAndar(g.base, { x: this.encaixar(x), z: this.encaixar(z) }, loja.andar); loja.previa({ ...g.base, trajetos: g.base.trajetos.map((r) => (r.id === id ? { ...r, [ponta]: q } : r)) }); break; }
    }
    this.aoMudar();
  }
  private passarPincel(x: number, z: number): void { const { loja } = this, { pincel, raio, forca } = loja.ajustes, g = this.gesto; loja.previa({ ...loja.mapa, terreno: esculpir(loja.mapa.terreno, pincel, x, z, raio, forca, g?.tipo === 'esculpir' ? g.alvo : alturasDe(loja.mapa).terreno(x, z)) }); }
  private medir(g: Extract<Gesto, { tipo: 'medir' }>, x: number, z: number): void {
    const r = { ...g.r }, { dx, dz } = ALCAS[g.alca], base = g.base.itens.find((i) => i.id === g.id)!; if (base.tipo !== 'rua' && base.tipo !== 'calcada' && base.tipo !== 'edificio') return;
    const [min, max] = base.tipo === 'edificio' ? LIMITES.edificio : LIMITES.area;
    if (dx < 0) r.x0 = prender(this.encaixar(x), [r.x1 - max, r.x1 - min]); if (dx > 0) r.x1 = prender(this.encaixar(x), [r.x0 + min, r.x0 + max]);
    if (dz < 0) r.z0 = prender(this.encaixar(z), [r.z1 - max, r.z1 - min]); if (dz > 0) r.z1 = prender(this.encaixar(z), [r.z0 + min, r.z0 + max]);
    this.loja.previa(trocar(g.base, g.id, () => encaixarEm(base, r)));
  }
  private retDaCerca(g: { tipo: string; x: number; z: number }, x: number, z: number): Ret { const [a, b] = g.tipo === 'area' ? [this.encaixar(x), this.encaixar(z)] : [x, z]; return { x0: Math.min(g.x, a), x1: Math.max(g.x, a), z0: Math.min(g.z, b), z1: Math.max(g.z, b) }; }

  /** Um clique que virou arraste. Peça vai junto com o ponteiro. Chão que não estava escolhido: a planta abre uma cerca; a prévia desliza a câmera, e cerca com Ctrl. */
  private comecarArraste(g: Extract<Gesto, { tipo: 'clicar' }>): Gesto {
    const { loja } = this, i = g.item, o = this.olho!;
    if (!i || g.somar || (ehChao(i) && !loja.selecao.has(i.id))) { if (o.nome === 'maquete' && !g.somar) return { tipo: 'deslizar' }; const [x, z] = o.paraMapa(g.x, g.y); return { tipo: 'cercar', x, z, antes: g.somar ? loja.selecao : new Set() }; }
    if (!loja.selecao.has(i.id)) loja.escolher([i.id]); else if (loja.porta) loja.escolher(loja.selecao);
    const r = pegada(i, loja.mapa), [rx, rz] = i.tipo === 'movel' ? [i.x, i.z] : i.tipo === 'via' ? pontosNoMapa(i)[0] : [r.x0, r.z0];
    return { tipo: 'mover', base: loja.mapa, ids: this.editor.levados(), lugar: g.lugar, rx, rz };
  }

  solta(t: Toque, cancelado: boolean, olho: Olho): void {
    this.olho = olho; const g = this.gesto, { loja } = this; this.gesto = null; const cerca = this.cerca; this.cerca = null;
    if (cancelado) { loja.cancelar(); this.espreitar(); this.aoMudar(); return; }
    if (!g) { if (t.ev.button === 0) this.usar(this.apontado(t.x, t.y), t.ev.shiftKey); }
    else switch (g.tipo) {
      case 'clicar': { const id = g.item?.id; if (!id) { if (!g.somar) loja.escolher([]); } else if (g.somar) { const s = new Set(loja.selecao); if (!s.delete(id)) s.add(id); loja.escolher(s); } else loja.escolher([id]); break; }
      case 'mover': loja.gravar('Mover'); break;
      case 'medir': loja.gravar('Mudar tamanho'); break;
      case 'porta': loja.gravar(g.que === 'janelas' ? 'Mover janela' : g.que ? 'Mover marca' : 'Mover entrada'); break;
      case 'esculpir': loja.gravar('Esculpir terreno'); break;
      case 'no': loja.gravar('Mudar curva'); break;
      case 'ponta': loja.gravar('Mover trajeto'); break;
      case 'cercar': if (cerca) loja.escolher([...g.antes, ...loja.mapa.itens.filter((i) => aparece(i, loja.mapa, loja.andar, loja.so) && dentro(pegada(i, loja.mapa), cerca)).map((i) => i.id)]); break;
      case 'area': {
        const [x, z] = olho.paraMapa(t.x, t.y), r = this.retDaCerca(g, x, z), arrastou = Math.hypot(t.x - g.px, t.y - g.py) > 6, min = (g.que === 'edificio' ? LIMITES.edificio : LIMITES.area)[0];
        if (!arrastou) this.usar({ x, z }, t.ev.shiftKey); else if (r.x1 - r.x0 < min || r.z1 - r.z0 < min) this.editor.falar(`Arraste mais um pouco: o menor lado é de ${min.toLocaleString('pt-BR')} m.`, 'aviso');
        else { this.editor.porArea(g.que, r); if (!t.ev.shiftKey) loja.usar({ tipo: 'selecionar' }); } break;
      }
    }
    this.espreitar(); this.aoMudar();
  }

  /** Usa a ferramenta da mão num ponto. Serve o clique e o Enter. */
  private usar(p: Lugar, continuar: boolean): void {
    const { loja, editor } = this, f = loja.ferramenta, que = LISTA_DA_FERRAMENTA[f.tipo];
    if (f.tipo === 'movel' || f.tipo === 'modulo') { const i = this.pecaDaMao(p); if (i && editor.por(i)) this.falar(`${nomeDoItem(i, loja.mapa)} em ${medida(i.x)}, ${medida(i.z)}.`); }
    else if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio' || f.tipo === 'cruzamento' || f.tipo === 'ligacao') { const i = this.pecaDaMao(p); if (i && editor.por(i, true) && !continuar) loja.usar({ tipo: 'selecionar' }); }
    else if (que) { const v = this.parede(p, que); if (!v) editor.falar(que === 'portas' ? 'Clique perto da parede de um edifício. As entradas dos módulos importados já vêm prontas.' : 'Clique perto da parede de um edifício que tenha este piso.', 'aviso'); else if (!v.serve) editor.falar(que === 'portas' ? 'Já existe uma entrada ou janela neste trecho da parede.' : que === 'janelas' ? 'Já existe uma janela ou entrada neste trecho da parede.' : 'Este trecho já está marcado.', 'aviso'); else editor.porVao(v.edificio, que, vaoNovo(que, v.porta)); }
    else if (f.tipo === 'relevo') { this.passarPincel(p.x, p.z); loja.gravar('Esculpir terreno'); }
    else if (f.tipo === 'via') { const q: [number, number] = [this.encaixar(p.x), this.encaixar(p.z)], u = this.tracado.at(-1); if (u && Math.hypot(u[0] - q[0], u[1] - q[1]) < 0.3) { this.terminarVia(continuar); return; } if (this.tracado.length >= LIMITES.pontosDaVia) editor.falar(`Cada curva tem até ${LIMITES.pontosDaVia} pontos.`, 'aviso'); else { this.tracado = [...this.tracado, q]; this.falar(`Ponto ${this.tracado.length} em ${medida(q[0])}, ${medida(q[1])}.`); } }
    else if (f.tipo === 'trajeto') { const q = noAndar(loja.mapa, { x: this.encaixar(p.x), z: this.encaixar(p.z) }, loja.andar); if (!this.partida) { this.partida = q; this.falar('Partida marcada. Escolha o destino.'); } else { const de = this.partida; this.partida = null; editor.porTrajeto(de, q); } }
    this.espreitar(); this.aoMudar();
  }
  /** Fecha a rua que está sendo traçada. Clique duplo e Enter chegam aqui. */
  terminarVia(continuar = false): boolean {
    if (this.tracado.length < 2) return false; const v = viaNova(this.tracado, this.loja.ajustes.classeDaVia); this.tracado = [];
    if (this.editor.por(v, true) && !continuar) this.loja.usar({ tipo: 'selecionar' }); this.espreitar(); this.aoMudar(); return true;
  }
  /** Tira o último ponto clicado da curva. */
  voltarPonto(): boolean { if (!this.tracado.length) return false; this.tracado = this.tracado.slice(0, -1); this.espreitar(); this.aoMudar(); return true; }
  /** Desfaz o que está pela metade. Devolve false se não havia nada. */
  largar(): boolean {
    if (this.gesto || this.loja.mexendo) { this.gesto = null; this.cerca = null; this.loja.cancelar(); this.espreitar(); this.aoMudar(); return true; }
    if (this.partida) { this.partida = null; this.aoMudar(); return true; }
    if (this.tracado.length) { this.tracado = []; this.espreitar(); this.aoMudar(); return true; }
    return false;
  }

  // ——— teclado ———
  soltarTecla(ev: KeyboardEvent): void { if (ev.key in SETAS && this.loja.mexendo && !this.gesto) this.loja.gravar('Mover'); }
  sair(): void { if (this.loja.mexendo && !this.gesto) this.loja.gravar('Mover'); this.mira = null; this.espreitar(); this.aoMudar(); }
  tecla(ev: KeyboardEvent, olho: Olho): void {
    const seta = SETAS[ev.key], { loja } = this; this.olho = olho;
    if (seta && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault(); const s = olho.rumo(...seta), passo = ev.shiftKey ? 5 : loja.ajustes.encaixe || 0.1;
      if (loja.ferramenta.tipo === 'selecionar' && loja.selecao.size && !loja.porta && loja.mapa.itens.some((i) => loja.selecao.has(i.id))) { if (!this.gesto) this.editor.empurrar(s[0] * passo, s[1] * passo); return; }
      const c = olho.meio(), m = this.mira ?? { x: this.encaixar(c.x), z: this.encaixar(c.z) }; this.mira = this.mira ? { x: arredondar(m.x + s[0] * passo), z: arredondar(m.z + s[1] * passo) } : m;
      olho.mostrar(this.mira.x, this.mira.z); this.aoMoverPonteiro(this.mira);
      const i = itemEm(loja.mapa, this.mira.x, this.mira.z, 0, loja.andar, loja.so); this.falar(`${medida(this.mira.x)}, ${medida(this.mira.z)}${i ? `, ${nomeDoItem(i, loja.mapa)}` : ''}`); this.espreitar(); this.aoMudar(); return;
    }
    if (ev.key === 'Enter' && !this.mira && this.terminarVia(ev.shiftKey)) { ev.preventDefault(); return; }
    if (ev.key === 'Enter' && this.mira) {
      ev.preventDefault();
      if (loja.ferramenta.tipo !== 'selecionar') { this.usar(this.mira, ev.shiftKey); return; }
      const porta = portaEm(loja.mapa, this.mira.x, this.mira.z, 0.1, loja.andar), i = itemEm(loja.mapa, this.mira.x, this.mira.z, 0.1, loja.andar, loja.so);
      if (porta && i?.tipo !== 'movel') loja.escolher([porta.item], porta); else loja.escolher(i ? (ev.shiftKey ? [...loja.selecao, i.id] : [i.id]) : []);
    }
  }
}
export const medida = (v: number): string => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m`;
