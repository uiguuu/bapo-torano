import type { Aviso } from '../analise/avisos.ts';
import type { Resultado } from '../analise/trajeto.ts';
import type { Editor } from '../app/editor.ts';
import type { Loja } from '../app/loja.ts';
import { deslocar, encaixarEm, novosIds, pecaNova, TAMANHO_PADRAO, trocar } from '../modelo/acoes.ts';
import { centrado, dentro, ehChao, nomeDoItem, paraFora, pegada } from '../modelo/geometria.ts';
import { arredondar, LIMITES, prender } from '../modelo/limites.ts';
import type { Item, Mapa, Ponto, Ret } from '../modelo/tipos.ts';
import { atrapalha, itemEm, paredePerto, portaEm, tudo, type LugarDePorta } from './busca.ts';
import { fatorDaRoda, ouvirPonteiro, type Toque } from './ponteiro.ts';
import { ALCAS, desenharPlanta, type Alca, type Cenario } from './sobreposto.ts';
import { Vista } from './vista.ts';

type Gesto =
  | { tipo: 'deslizar' }
  | { tipo: 'clicar'; x: number; y: number; item: Item | null; somar: boolean }
  | { tipo: 'mover'; base: Mapa; ids: ReadonlySet<string>; x: number; z: number; rx: number; rz: number }
  | { tipo: 'medir'; base: Mapa; id: string; r: Ret; alca: Alca }
  | { tipo: 'cercar'; x: number; z: number; antes: ReadonlySet<string> }
  | { tipo: 'area'; que: 'rua' | 'calcada' | 'edificio'; x: number; z: number; px: number; py: number }
  | { tipo: 'porta'; base: Mapa; item: string; indice: number }
  | { tipo: 'ponta'; base: Mapa; id: string; ponta: 'de' | 'para' };

const SETAS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** A planta: olha a loja, desenha e transforma gestos em ações do editor. */
export class Planta {
  readonly vista = new Vista();
  avisos: readonly Aviso[] = []; rotas: readonly Resultado[] = [];
  /** Peças a realçar porque o ponteiro está sobre um aviso ou linha da lista. */
  realce: readonly string[] = [];
  aoMoverPonteiro: (p: Ponto | null) => void = () => {};
  falar: (t: string) => void = () => {};
  private tela: HTMLCanvasElement; private loja: Loja; private editor: Editor;
  private gesto: Gesto | null = null; private pedido = 0; private espaco = false; private solto = false;
  private mira: Ponto | null = null; private ponteiro: Ponto | null = null; private cerca: Ret | null = null;
  private fantasma: { item: Item; serve: boolean } | null = null; private vaga: LugarDePorta | null = null;
  private partida: Ponto | null = null;

  constructor(tela: HTMLCanvasElement, loja: Loja, editor: Editor) {
    this.tela = tela; this.loja = loja; this.editor = editor;
    loja.ouvir(['mapa', 'selecao', 'ajustes'], () => this.pedir());
    loja.ouvir(['ferramenta'], () => { this.partida = null; this.espreitar(); this.pedir(); });
    ouvirPonteiro(tela, {
      baixa: (t) => this.baixa(t), move: (t) => this.move(t), solta: (t, c) => this.solta(t, c),
      paira: (t) => { this.solto = !!t?.ev.altKey; this.apontar(t); },
      dois: (dx, dy, f, x, y) => { this.vista.arrastar(dx, dy); this.vista.aproximar(f, x, y); this.pedir(); },
      roda: (ev, x, y) => { this.vista.aproximar(fatorDaRoda(ev), x, y); this.pedir(); },
    });
    tela.addEventListener('keydown', (ev) => this.tecla(ev)); tela.addEventListener('keyup', (ev) => { if (ev.key in SETAS && this.loja.mexendo && !this.gesto) this.loja.gravar('Mover'); });
    tela.addEventListener('blur', () => { if (this.loja.mexendo && !this.gesto) this.loja.gravar('Mover'); this.mira = null; this.espreitar(); this.pedir(); });
    window.addEventListener('keydown', (ev) => { if (ev.code === 'Space' && !this.espaco && !(ev.target as HTMLElement).closest?.('button, input, select, textarea, dialog, summary, a')) { this.espaco = true; ev.preventDefault(); this.cursor(); } });
    window.addEventListener('keyup', (ev) => { if (ev.code === 'Space') { this.espaco = false; this.cursor(); } });
  }
  tamanho(w: number, h: number): void { const k = Math.min(2, window.devicePixelRatio || 1); this.tela.width = Math.round(w * k); this.tela.height = Math.round(h * k); this.vista.tamanho(w, h); this.desenhar(); }
  enquadrar(ids?: ReadonlySet<string>): void { const m = this.loja.mapa, itens = ids?.size ? m.itens.filter((i) => ids.has(i.id)) : []; const r = itens.length ? itens.map((i) => pegada(i, m)).reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) })) : tudo(m); this.vista.enquadrar(r, itens.length ? 90 : 40); this.pedir(); }
  aproximar(f: number): void { this.vista.aproximar(f); this.pedir(); }
  irPara(x: number, z: number): void { this.vista.irPara(x, z); this.pedir(); }

  // ——— encaixe ———
  private encaixar = (v: number): number => { const e = this.solto ? 0 : this.loja.ajustes.encaixe; return e ? arredondar(Math.round(v / e) * e) : Math.round(v * 100) / 100; };
  /** Áreas e construções alinham a quina à grade; móveis, o centro. */
  private encaixarItem(i: Item): Item { if (i.tipo === 'movel') return { ...i, x: this.encaixar(i.x), z: this.encaixar(i.z) }; const r = pegada(i, this.loja.mapa); return { ...i, x: arredondar(this.encaixar(r.x0) + (r.x1 - r.x0) / 2), z: arredondar(this.encaixar(r.z0) + (r.z1 - r.z0) / 2) }; }
  private pecaDaMao(p: Ponto): Item | null {
    const f = this.loja.ferramenta, base = { id: '', x: p.x, z: p.z, giro: this.editor.giroNovo };
    if (f.tipo === 'movel') return this.encaixarItem({ ...base, tipo: 'movel', movel: f.movel });
    if (f.tipo === 'modulo') return this.encaixarItem({ ...base, tipo: 'modulo', modulo: f.modulo });
    if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio') { const [w, d] = TAMANHO_PADRAO[f.tipo]; return this.encaixarItem(pecaNova(f.tipo, centrado(p.x, p.z, w, d))); }
    return null;
  }

  /** Atualiza o que aparece sob o ponteiro ou a mira antes de clicar. */
  private espreitar(): void {
    const p = this.mira ?? this.ponteiro, f = this.loja.ferramenta; this.fantasma = null; this.vaga = null;
    if (p && !this.gesto) {
      const item = this.pecaDaMao(p); if (item) this.fantasma = { item, serve: !atrapalha(this.loja.mapa, item) };
      if (f.tipo === 'entrada') this.vaga = paredePerto(this.loja.mapa, p.x, p.z, this.loja.ajustes.larguraDaPorta, this.encaixar);
    }
    this.cursor();
  }
  private apontar(t: Toque | null): void { if (t) { const [x, z] = this.vista.paraMapa(t.x, t.y); this.ponteiro = { x, z }; this.mira = null; } else this.ponteiro = null; this.aoMoverPonteiro(this.ponteiro); this.espreitar(); this.pedir(); }
  private cursor(): void {
    const f = this.loja.ferramenta.tipo, g = this.gesto?.tipo; let c = f === 'selecionar' ? 'default' : 'crosshair';
    if (this.espaco || f === 'mao') c = 'grab'; if (g === 'deslizar') c = 'grabbing'; else if (g === 'mover' || g === 'porta' || g === 'ponta') c = 'move'; else if (g === 'medir') c = ALCAS[(this.gesto as { alca: Alca }).alca].cursor;
    else if (f === 'selecionar' && !g && !this.espaco && this.ponteiro) { const p = this.ponteiro, a = this.alcaEm(p); if (a) c = ALCAS[a].cursor; else if (this.pontaEm(p) || portaEm(this.loja.mapa, p.x, p.z, 0.1)) c = 'pointer'; else { const i = itemEm(this.loja.mapa, p.x, p.z, 0.1); if (i) c = this.loja.selecao.has(i.id) ? 'move' : 'pointer'; } }
    this.tela.style.cursor = c;
  }

  private unicaArea() { const { mapa, selecao, porta } = this.loja; if (selecao.size !== 1 || porta) return null; const i = mapa.itens.find((q) => selecao.has(q.id)); return i && (i.tipo === 'rua' || i.tipo === 'calcada' || i.tipo === 'edificio') ? i : null; }
  private alcaEm(p: Ponto): Alca | null {
    const i = this.unicaArea(); if (!i) return null;
    const r = pegada(i, this.loja.mapa), f = 9 / this.vista.escala; let melhor: Alca | null = null, d = f;
    for (const a of Object.keys(ALCAS) as Alca[]) { const [x, z] = ALCAS[a].onde(r), q = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)); if (q <= d) { d = q; melhor = a; } }
    return melhor;
  }
  private pontaEm(p: Ponto): { id: string; ponta: 'de' | 'para' } | null { const f = 13 / this.vista.escala; for (const t of this.loja.mapa.trajetos) for (const ponta of ['para', 'de'] as const) if (Math.hypot(t[ponta].x - p.x, t[ponta].z - p.z) < f) return { id: t.id, ponta }; return null; }

  // ——— gestos ———
  private baixa(t: Toque): void {
    this.tela.focus({ preventScroll: true }); this.solto = t.ev.altKey; const [x, z] = this.vista.paraMapa(t.x, t.y), p = { x, z }, f = this.loja.ferramenta, { mapa } = this.loja; this.mira = null; this.ponteiro = p;
    if (t.ev.button === 1 || t.ev.button === 2 || this.espaco || f.tipo === 'mao') { this.gesto = { tipo: 'deslizar' }; this.ultimo = t; this.cursor(); return; }
    if (t.ev.button !== 0) return;
    if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio') { this.gesto = { tipo: 'area', que: f.tipo, x: this.encaixar(x), z: this.encaixar(z), px: t.x, py: t.y }; return; }
    if (f.tipo === 'selecionar' || f.tipo === 'trajeto') { const q = this.pontaEm(p); if (q && !(f.tipo === 'trajeto' && this.partida)) { this.loja.escolher([q.id]); this.gesto = { tipo: 'ponta', base: mapa, ...q }; return; } }
    if (f.tipo !== 'selecionar') { this.espreitar(); return; } // peça, entrada e trajeto entram ao soltar
    const somar = t.ev.shiftKey || t.ev.ctrlKey || t.ev.metaKey, alca = this.alcaEm(p);
    if (alca && !somar) { const i = this.unicaArea()!; this.gesto = { tipo: 'medir', base: mapa, id: i.id, r: pegada(i, mapa), alca }; return; }
    const porta = portaEm(mapa, x, z, 4 / this.vista.escala), item = itemEm(mapa, x, z, 4 / this.vista.escala);
    if (porta && !somar && item?.tipo !== 'movel') { this.loja.escolher([porta.item], porta); this.gesto = { tipo: 'porta', base: mapa, ...porta }; return; }
    this.gesto = { tipo: 'clicar', x: t.x, y: t.y, item, somar };
  }
  private ultimo: Toque | null = null;

  private move(t: Toque): void {
    this.solto = t.ev.altKey; const [x, z] = this.vista.paraMapa(t.x, t.y); this.ponteiro = { x, z }; this.aoMoverPonteiro(this.ponteiro);
    let g = this.gesto; if (!g) { this.espreitar(); this.pedir(); return; }
    if (g.tipo === 'clicar') { if (Math.hypot(t.x - g.x, t.y - g.y) < 4) return; g = this.gesto = this.comecarArraste(g); this.cursor(); }
    const { loja } = this;
    switch (g.tipo) {
      case 'deslizar': this.vista.arrastar(t.x - this.ultimo!.x, t.y - this.ultimo!.y); this.ultimo = t; break;
      case 'mover': loja.previa(deslocar(g.base, g.ids, arredondar(this.encaixar(g.rx + x - g.x) - g.rx), arredondar(this.encaixar(g.rz + z - g.z) - g.rz))); break;
      case 'medir': {
        const r = { ...g.r }, { dx, dz } = ALCAS[g.alca], base = g.base.itens.find((i) => i.id === (g as { id: string }).id)!; if (base.tipo === 'movel' || base.tipo === 'modulo') break;
        const [min, max] = base.tipo === 'edificio' ? LIMITES.edificio : LIMITES.area;
        if (dx < 0) r.x0 = prender(this.encaixar(x), [r.x1 - max, r.x1 - min]); if (dx > 0) r.x1 = prender(this.encaixar(x), [r.x0 + min, r.x0 + max]);
        if (dz < 0) r.z0 = prender(this.encaixar(z), [r.z1 - max, r.z1 - min]); if (dz > 0) r.z1 = prender(this.encaixar(z), [r.z0 + min, r.z0 + max]);
        loja.previa(trocar(g.base, g.id, () => encaixarEm(base, r))); break;
      }
      case 'cercar': case 'area': this.cerca = this.retDaCerca(g, x, z); break;
      case 'porta': { const e = g.base.itens.find((i) => i.id === (g as { item: string }).item); if (e?.tipo !== 'edificio') break; const { indice } = g, v = paredePerto(g.base, x, z, e.portas[indice].largura, this.encaixar, { item: e.id, indice }); if (v?.serve) loja.previa(trocar(g.base, e.id, () => ({ ...e, portas: e.portas.map((q, k) => (k === indice ? v.porta : q)) }))); break; }
      case 'ponta': { const { id, ponta } = g, q = { x: this.encaixar(x), z: this.encaixar(z) }; loja.previa({ ...g.base, trajetos: g.base.trajetos.map((r) => (r.id === id ? { ...r, [ponta]: q } : r)) }); break; }
    }
    this.pedir();
  }
  private retDaCerca(g: { tipo: string; x: number; z: number }, x: number, z: number): Ret { const [a, b] = g.tipo === 'area' ? [this.encaixar(x), this.encaixar(z)] : [x, z]; return { x0: Math.min(g.x, a), x1: Math.max(g.x, a), z0: Math.min(g.z, b), z1: Math.max(g.z, b) }; }

  /** Um clique que virou arraste. Peça vai junto com o ponteiro; chão e terreno, se não estavam escolhidos, abrem uma cerca de seleção. */
  private comecarArraste(g: Extract<Gesto, { tipo: 'clicar' }>): Gesto {
    const { loja } = this, i = g.item, [x, z] = this.vista.paraMapa(g.x, g.y);
    if (!i || g.somar || (ehChao(i) && !loja.selecao.has(i.id))) return { tipo: 'cercar', x, z, antes: g.somar ? loja.selecao : new Set() };
    if (!loja.selecao.has(i.id)) loja.escolher([i.id]); else if (loja.porta) loja.escolher(loja.selecao);
    const r = pegada(i, loja.mapa);
    return { tipo: 'mover', base: loja.mapa, ids: this.editor.levados(), x, z, rx: i.tipo === 'movel' ? i.x : r.x0, rz: i.tipo === 'movel' ? i.z : r.z0 };
  }

  private solta(t: Toque, cancelado: boolean): void {
    const g = this.gesto, { loja } = this; this.gesto = null; const cerca = this.cerca; this.cerca = null;
    const [x, z] = this.vista.paraMapa(t.x, t.y);
    if (cancelado) { loja.cancelar(); this.espreitar(); this.pedir(); return; }
    if (!g) { if (t.ev.button === 0) this.usar({ x, z }, t.ev.shiftKey); }
    else switch (g.tipo) {
      case 'clicar': { const id = g.item?.id; if (!id) { if (!g.somar) loja.escolher([]); } else if (g.somar) { const s = new Set(loja.selecao); if (!s.delete(id)) s.add(id); loja.escolher(s); } else loja.escolher([id]); break; }
      case 'mover': loja.gravar('Mover'); break;
      case 'medir': loja.gravar('Mudar tamanho'); break;
      case 'porta': loja.gravar('Mover entrada'); break;
      case 'ponta': loja.gravar('Mover trajeto'); break;
      case 'cercar': if (cerca) loja.escolher([...g.antes, ...loja.mapa.itens.filter((i) => dentro(pegada(i, loja.mapa), cerca)).map((i) => i.id)]); break;
      case 'area': { const r = this.retDaCerca(g, x, z), arrastou = Math.hypot(t.x - g.px, t.y - g.py) > 6, min = (g.que === 'edificio' ? LIMITES.edificio : LIMITES.area)[0]; if (!arrastou) this.usar({ x, z }, t.ev.shiftKey); else if (r.x1 - r.x0 < min || r.z1 - r.z0 < min) this.editor.falar(`Arraste mais um pouco: o menor lado é de ${min.toLocaleString('pt-BR')} m.`, 'aviso'); else { this.editor.porArea(g.que, r); if (!t.ev.shiftKey) loja.usar({ tipo: 'selecionar' }); } break; }
    }
    this.espreitar(); this.pedir();
  }

  /** Usa a ferramenta da mão num ponto. Serve o clique e o Enter. */
  private usar(p: Ponto, continuar: boolean): void {
    const { loja, editor } = this, f = loja.ferramenta;
    if (f.tipo === 'movel' || f.tipo === 'modulo') { const i = this.pecaDaMao(p); if (i && editor.por(i)) this.falar(`${nomeDoItem(i, loja.mapa)} em ${medida(i.x)}, ${medida(i.z)}.`); }
    else if (f.tipo === 'rua' || f.tipo === 'calcada' || f.tipo === 'edificio') { const i = this.pecaDaMao(p); if (i && editor.por(i, true) && !continuar) loja.usar({ tipo: 'selecionar' }); }
    else if (f.tipo === 'entrada') { const v = paredePerto(loja.mapa, p.x, p.z, loja.ajustes.larguraDaPorta, this.encaixar); if (!v) editor.falar('Clique perto da parede de um edifício. As entradas dos módulos importados já vêm prontas.', 'aviso'); else if (!v.serve) editor.falar('Já existe uma entrada neste trecho da parede.', 'aviso'); else editor.porPorta(v.edificio, v.porta); }
    else if (f.tipo === 'trajeto') { const q = { x: this.encaixar(p.x), z: this.encaixar(p.z) }; if (!this.partida) { this.partida = q; this.falar('Partida marcada. Escolha o destino.'); } else { const de = this.partida; this.partida = null; editor.porTrajeto(de, q); } }
    this.espreitar(); this.pedir();
  }
  /** Desfaz o que está pela metade. Devolve false se não havia nada. */
  largar(): boolean {
    if (this.gesto || this.loja.mexendo) { this.gesto = null; this.cerca = null; this.loja.cancelar(); this.espreitar(); this.pedir(); return true; }
    if (this.partida) { this.partida = null; this.pedir(); return true; }
    return false;
  }
  get temPartida(): boolean { return this.partida !== null; }

  // ——— teclado ———
  private tecla(ev: KeyboardEvent): void {
    const s = SETAS[ev.key], { loja } = this;
    if (s && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault(); const passo = ev.shiftKey ? 5 : loja.ajustes.encaixe || 0.1;
      if (loja.ferramenta.tipo === 'selecionar' && loja.selecao.size && !loja.porta && loja.mapa.itens.some((i) => loja.selecao.has(i.id))) { if (!this.gesto) this.editor.empurrar(s[0] * passo, s[1] * passo); return; }
      const m = this.mira ?? { x: this.encaixar(this.vista.x), z: this.encaixar(this.vista.z) }; this.mira = this.mira ? { x: arredondar(m.x + s[0] * passo), z: arredondar(m.z + s[1] * passo) } : m;
      const [px, py] = this.vista.paraTela(this.mira.x, this.mira.z), b = 50; this.vista.arrastar(px < b ? b - px : px > this.vista.w - b ? this.vista.w - b - px : 0, py < b ? b - py : py > this.vista.h - b ? this.vista.h - b - py : 0);
      this.aoMoverPonteiro(this.mira); const i = itemEm(loja.mapa, this.mira.x, this.mira.z); this.falar(`${medida(this.mira.x)}, ${medida(this.mira.z)}${i ? `, ${nomeDoItem(i, loja.mapa)}` : ''}`); this.espreitar(); this.pedir(); return;
    }
    if (ev.key === 'Enter' && this.mira) {
      ev.preventDefault();
      if (loja.ferramenta.tipo !== 'selecionar') { this.usar(this.mira, ev.shiftKey); return; }
      const porta = portaEm(loja.mapa, this.mira.x, this.mira.z, 0.1), i = itemEm(loja.mapa, this.mira.x, this.mira.z, 0.1);
      if (porta && i?.tipo !== 'movel') loja.escolher([porta.item], porta); else loja.escolher(i ? (ev.shiftKey ? [...loja.selecao, i.id] : [i.id]) : []);
    }
  }

  // ——— desenho ———
  pedir(): void { if (!this.pedido) this.pedido = requestAnimationFrame(() => { this.pedido = 0; this.desenhar(); }); }
  private desenhar(): void {
    const { mapa, selecao, porta } = this.loja, c = this.tela.getContext('2d'); if (!c) return;
    let casa: Item | null = this.fantasma?.item ?? null; if (this.gesto?.tipo === 'area' && this.cerca && this.cerca.x1 > this.cerca.x0 && this.cerca.z1 > this.cerca.z0) casa = pecaNova(this.gesto.que, this.cerca);
    const cena: Cenario = {
      mapa, vista: this.vista, selecao, porta, area: this.unicaArea(), realce: this.realce, avisos: this.avisos, rotas: this.rotas,
      fantasma: casa ? { item: casa.id ? casa : { ...casa, id: novosIds(mapa, 1)[0] }, serve: this.fantasma?.serve ?? true, medir: this.gesto?.tipo === 'area' } : null,
      vaga: this.vaga, cerca: this.gesto?.tipo === 'cercar' ? this.cerca : null, mira: this.mira, partida: this.partida, ate: this.mira ?? this.ponteiro,
    };
    c.setTransform(this.tela.width / this.vista.w, 0, 0, this.tela.height / this.vista.h, 0, 0); desenharPlanta(c, cena);
  }
  /** Onde fica na tela um ponto de uma peça, nas medidas dela. Serve para os testes clicarem no lugar certo. */
  naTela(x: number, z: number, item?: Item): [number, number] { return this.vista.paraTela(...(item ? paraFora(item, x, z) : ([x, z] as [number, number]))); }
}
export const medida = (v: number): string => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m`;
