import type { Resultado } from '../editor-v1/analise/trajeto.ts';
import { retDoTerreno } from '../editor-v1/modelo/geometria.ts';
import type { Ret } from '../editor-v1/modelo/tipos.ts';
import { desenharMapa } from '../editor-v1/planta/pincel.ts';
import { fatorDaRoda, ouvirPonteiro, type Toque } from '../editor-v1/planta/ponteiro.ts';
import { Vista } from '../editor-v1/planta/vista.ts';
import type { Bairro } from '../nucleo/gerar.ts';

export const CORES_DE_CAMINHO = ['#d81b72', '#1f4fc4', '#8a3ec8', '#c2410c'];
export interface Camadas { pessoas: boolean; nomes: boolean; caminhos: boolean }

/** A Vista do editor não afasta além de 2 pixels por metro. Num celular, um terreno de 200 m precisa de menos. */
class VistaLarga extends Vista {
  override enquadrar(r: Ret): void { const f = Math.min(24, this.w * 0.03); super.enquadrar(r, f); this.escala = Math.min(90, (this.w - f * 2) / (r.x1 - r.x0), (this.h - f * 2) / (r.z1 - r.z0)); }
}
/** A planta, só para olhar: arrastar, aproximar e clicar num lugar. */
export class Planta {
  readonly vista = new VistaLarga();
  camadas: Camadas = { pessoas: true, nomes: true, caminhos: false };
  destaque = -1;
  private bairro: Bairro | null = null; private rotas: Resultado[] = []; private pedido = 0;
  /** O desenho do mapa muda pouco; pessoas e nomes vão por cima dele. */
  private fundo = document.createElement('canvas'); private chave = '';
  private tela: HTMLCanvasElement;
  constructor(tela: HTMLCanvasElement, aoEscolher: (lote: number) => void, aoPairar: (lote: number) => void) {
    this.tela = tela; const v = this.vista; let ultimo: Toque | null = null, andou = 0;
    ouvirPonteiro(tela, {
      baixa: (t) => { ultimo = t; andou = 0; tela.classList.add('arrastando'); },
      move: (t) => { if (!ultimo) return; const dx = t.x - ultimo.x, dy = t.y - ultimo.y; andou += Math.abs(dx) + Math.abs(dy); ultimo = t; v.arrastar(dx, dy); this.pedir(); },
      solta: (t, cancelado) => { ultimo = null; tela.classList.remove('arrastando'); if (!cancelado && andou < 5) aoEscolher(this.lote(t.x, t.y)); },
      paira: (t) => aoPairar(t ? this.lote(t.x, t.y) : -1),
      dois: (dx, dy, f, x, y) => { v.arrastar(dx, dy); v.aproximar(f, x, y); this.pedir(); },
      roda: (ev, x, y) => { v.aproximar(fatorDaRoda(ev), x, y); this.pedir(); },
    });
    tela.addEventListener('keydown', (ev) => {
      const passo = 40, k: Record<string, () => void> = { ArrowLeft: () => v.arrastar(passo, 0), ArrowRight: () => v.arrastar(-passo, 0), ArrowUp: () => v.arrastar(0, passo), ArrowDown: () => v.arrastar(0, -passo), '+': () => v.aproximar(1.3), '=': () => v.aproximar(1.3), '-': () => v.aproximar(1 / 1.3) };
      if (k[ev.key] && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); k[ev.key](); this.pedir(); }
    });
  }
  private lote(px: number, py: number): number { const [x, z] = this.vista.paraMapa(px, py); return this.bairro?.lotes.findIndex((l) => x >= l.r.x0 && x <= l.r.x1 && z >= l.r.z0 && z <= l.r.z1) ?? -1; }
  tamanho(w: number, h: number): void { if (!w || !h) return; const k = Math.min(2, window.devicePixelRatio || 1); this.tela.width = Math.round(w * k); this.tela.height = Math.round(h * k); this.vista.tamanho(w, h); this.chave = ''; this.desenhar(); }
  mostrar(b: Bairro, rotas: Resultado[], enquadra: boolean): void { this.bairro = b; this.rotas = rotas; this.destaque = -1; this.chave = ''; if (enquadra) this.vista.enquadrar(retDoTerreno(b.mapa)); this.pedir(); }
  tudo(): void { if (this.bairro) this.vista.enquadrar(retDoTerreno(this.bairro.mapa)); this.pedir(); }
  irAte(lote: number): void { const b = this.bairro; if (!b) return; this.destaque = lote; const r = b.lotes[lote]?.r; if (r) { const e = this.vista.escala; this.vista.irPara((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); this.vista.escala = Math.max(e, Math.min(26, this.vista.w / 26)); } this.pedir(); }
  pedir(): void { if (!this.pedido) this.pedido = requestAnimationFrame(() => { this.pedido = 0; this.desenhar(); }); }

  private desenhar(): void {
    const b = this.bairro, c = this.tela.getContext('2d'); if (!b || !c) return;
    const v = this.vista, k = this.tela.width / v.w, chave = [v.x, v.z, v.escala, this.tela.width, this.tela.height].join();
    if (chave !== this.chave) {
      this.chave = chave; this.fundo.width = this.tela.width; this.fundo.height = this.tela.height;
      const f = this.fundo.getContext('2d')!; f.setTransform(k * v.escala, 0, 0, k * v.escala, (v.w / 2 - v.x * v.escala) * k, (v.h / 2 - v.z * v.escala) * k); desenharMapa(f, b.mapa, v);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.tela.width, this.tela.height); c.drawImage(this.fundo, 0, 0); c.setTransform(k, 0, 0, k, 0, 0);
    if (this.camadas.caminhos) this.caminhos(c);
    if (this.camadas.pessoas) this.pessoas(c, b);
    const d = b.lotes[this.destaque]; if (d) { const [x, y] = v.paraTela(d.r.x0, d.r.z0), w = (d.r.x1 - d.r.x0) * v.escala, h = (d.r.z1 - d.r.z0) * v.escala; c.lineWidth = 6; c.strokeStyle = 'rgba(20,12,8,.75)'; c.strokeRect(x, y, w, h); c.lineWidth = 3; c.strokeStyle = '#ffd45e'; c.strokeRect(x, y, w, h); }
    if (this.camadas.nomes) this.nomes(c, b);
  }
  private pessoas(c: CanvasRenderingContext2D, b: Bairro): void {
    const raio = Math.max(1.9, 0.3 * this.vista.escala); c.lineWidth = Math.min(1.5, raio * 0.4); c.strokeStyle = '#4a0a2a'; c.fillStyle = '#ff5fae';
    c.beginPath(); for (const p of b.populacao.pessoas) { const [x, y] = this.vista.paraTela(p.x, p.z); c.moveTo(x + raio, y); c.arc(x, y, raio, 0, 7); } c.fill(); c.stroke();
  }
  private caminhos(c: CanvasRenderingContext2D): void {
    c.lineJoin = c.lineCap = 'round';
    this.rotas.forEach((r, i) => {
      const p = r.pontos.map((q) => this.vista.paraTela(q.x, q.z)); if (p.length < 2) return;
      const linha = () => { c.beginPath(); p.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }, cor = CORES_DE_CAMINHO[i % CORES_DE_CAMINHO.length];
      c.lineWidth = 6; c.strokeStyle = '#fff3d0'; linha(); c.lineWidth = 3; c.strokeStyle = cor; linha();
      const [x0, y0] = p[0], [x1, y1] = p[p.length - 1]; c.lineWidth = 3; c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(x0, y0, 5, 0, 7); c.fill(); c.stroke(); c.fillStyle = cor; c.beginPath(); c.arc(x1, y1, 6.5, 0, 7); c.fill(); c.strokeStyle = '#fff3d0'; c.lineWidth = 2; c.stroke();
    });
  }
  /** Placas com nome. Comércio primeiro; quem não couber sem cobrir outra placa espera a pessoa aproximar. */
  private nomes(c: CanvasRenderingContext2D, b: Bairro): void {
    const v = this.vista, feitas: Ret[] = []; if (v.escala < 2.6) return;
    const ordem = { igreja: 0, praca: 1, comercio: 2, casa: 3 }, lista = b.lotes.map((l, i) => ({ l, i })).filter(({ l, i }) => l.tipo !== 'casa' || v.escala > 13 || i === this.destaque).sort((p, q) => Number(q.i === this.destaque) - Number(p.i === this.destaque) || ordem[p.l.tipo] - ordem[q.l.tipo]);
    const letra = v.escala < 6 ? 11.5 : 13.5; c.font = `700 ${letra}px "Barlow Semi Condensed", "Segoe UI", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const { l } of lista) {
      const [cx, y] = v.paraTela((l.r.x0 + l.r.x1) / 2, (l.r.z0 + l.r.z1) / 2), w = c.measureText(l.nome).width + 10, h = letra + 5;
      // Se o lugar está à vista, a placa encosta na borda em vez de sair cortada.
      const x = cx > 0 && cx < v.w ? Math.max(w / 2 + 3, Math.min(v.w - w / 2 - 3, cx)) : cx, r = { x0: x - w / 2, x1: x + w / 2, z0: y - h / 2, z1: y + h / 2 };
      if (r.x1 < 0 || r.x0 > v.w || r.z1 < 0 || r.z0 > v.h || feitas.some((q) => q.x0 < r.x1 + 2 && q.x1 > r.x0 - 2 && q.z0 < r.z1 + 1 && q.z1 > r.z0 - 1)) continue;
      feitas.push(r); c.fillStyle = l.tipo === 'praca' ? 'rgba(60,40,8,.88)' : 'rgba(18,63,51,.9)'; c.beginPath(); c.roundRect(r.x0, r.z0, w, h, 4); c.fill(); c.fillStyle = '#fff3d0'; c.fillText(l.nome, x, y + 0.5);
    }
  }
}
