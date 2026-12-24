import type { Aviso } from '../analise/avisos.ts';
import type { Resultado } from '../analise/trajeto.ts';
import type { Loja } from '../app/loja.ts';
import { itemEm, portaEm, tudo } from '../gestos/busca.ts';
import type { Mao } from '../gestos/mao.ts';
import type { Lugar, Olho } from '../gestos/olho.ts';
import { fatorDaRoda, ouvirPonteiro } from '../gestos/ponteiro.ts';
import { novosIds, pecaNova } from '../modelo/acoes.ts';
import { pegada, unir } from '../modelo/geometria.ts';
import type { Item, Ponto } from '../modelo/tipos.ts';
import { desenharPlanta, type Cenario } from './sobreposto.ts';
import { Vista } from './vista.ts';

/** A planta: olha a loja e desenha. Os gestos vão para a mão, que é a mesma da prévia 3D. */
export class Planta implements Olho {
  readonly nome = 'planta';
  readonly vista = new Vista();
  avisos: readonly Aviso[] = []; rotas: readonly Resultado[] = [];
  /** Peças a realçar porque o ponteiro está sobre um aviso ou linha da lista. */
  realce: readonly string[] = [];
  private tela: HTMLCanvasElement; private loja: Loja; private mao: Mao; private pedido = 0;

  constructor(tela: HTMLCanvasElement, loja: Loja, mao: Mao) {
    this.tela = tela; this.loja = loja; this.mao = mao;
    loja.ouvir(['mapa', 'selecao', 'ajustes', 'andar'], () => this.pedir());
    ouvirPonteiro(tela, {
      baixa: (t) => { tela.focus({ preventScroll: true }); mao.baixa(t, this); }, move: (t) => mao.move(t, this), solta: (t, c) => mao.solta(t, c, this), paira: (t) => mao.paira(t, this),
      dois: (dx, dy, f, x, y) => { this.vista.arrastar(dx, dy); this.vista.aproximar(f, x, y); this.pedir(); },
      roda: (ev, x, y) => { this.vista.aproximar(fatorDaRoda(ev), x, y); this.pedir(); },
    });
    tela.addEventListener('keydown', (ev) => mao.tecla(ev, this)); tela.addEventListener('keyup', (ev) => mao.soltarTecla(ev)); tela.addEventListener('blur', () => mao.sair());
  }

  // ——— o que a mão pergunta ———
  get escala(): number { return this.vista.escala; }
  paraMapa(px: number, py: number): [number, number] { return this.vista.paraMapa(px, py); }
  lugarSob(px: number, py: number): Lugar { const [x, z] = this.vista.paraMapa(px, py); return { x, z }; }
  itemSob(px: number, py: number): Item | null { return itemEm(this.loja.mapa, ...this.vista.paraMapa(px, py), 4 / this.escala, this.loja.andar, this.loja.so); }
  portaSob(px: number, py: number) { return portaEm(this.loja.mapa, ...this.vista.paraMapa(px, py), 4 / this.escala, this.loja.andar); }
  deslizar(dx: number, dy: number): void { this.vista.arrastar(dx, dy); }
  meio(): Ponto { return { x: this.vista.x, z: this.vista.z }; }
  rumo(dx: number, dz: number): readonly [number, number] { return [dx, dz]; }
  mostrar(x: number, z: number): void { const { vista: v } = this, [px, py] = v.paraTela(x, z), b = 50; v.arrastar(px < b ? b - px : px > v.w - b ? v.w - b - px : 0, py < b ? b - py : py > v.h - b ? v.h - b - py : 0); }
  cursor(c: string): void { this.tela.style.cursor = c; }

  // ——— vista ———
  tamanho(w: number, h: number): void { const k = Math.min(2, window.devicePixelRatio || 1); this.tela.width = Math.round(w * k); this.tela.height = Math.round(h * k); this.vista.tamanho(w, h); this.desenhar(); }
  enquadrar(ids?: ReadonlySet<string>): void { const m = this.loja.mapa, r = ids?.size ? unir(m.itens.filter((i) => ids.has(i.id)).map((i) => pegada(i, m))) : null; this.vista.enquadrar(r ?? tudo(m), r ? 90 : 40); this.pedir(); }
  aproximar(f: number): void { this.vista.aproximar(f); this.pedir(); }
  irPara(x: number, z: number): void { this.vista.irPara(x, z); this.pedir(); }

  // ——— desenho ———
  pedir(): void { if (!this.pedido) this.pedido = requestAnimationFrame(() => { this.pedido = 0; this.desenhar(); }); }
  private desenhar(): void {
    const { mapa, selecao, porta, andar, so } = this.loja, { mao } = this, c = this.tela.getContext('2d'); if (!c) return;
    const area = mao.gesto?.tipo === 'area' ? mao.gesto : null, r = mao.cerca; let casa: Item | null = mao.fantasma?.item ?? null; if (area && r && r.x1 > r.x0 && r.z1 > r.z0) casa = pecaNova(area.que, r);
    const cena: Cenario = {
      mapa, vista: this.vista, selecao, porta, andar, so, via: mao.unicaVia(), tracado: mao.tracado, pincel: mao.pincel, area: mao.unicaArea(), realce: this.realce, avisos: this.avisos, rotas: this.rotas,
      fantasma: casa ? { item: casa.id ? casa : { ...casa, id: novosIds(mapa, 1)[0] }, serve: mao.fantasma?.serve ?? true, medir: !!area } : null,
      vaga: mao.vaga, cerca: mao.gesto?.tipo === 'cercar' ? r : null, mira: mao.mira, partida: mao.partida, ate: mao.aqui,
    };
    c.setTransform(this.tela.width / this.vista.w, 0, 0, this.tela.height / this.vista.h, 0, 0); desenharPlanta(c, cena);
  }
  naTela(x: number, z: number): [number, number] { return this.vista.paraTela(x, z); }
}
