import * as T from 'three';
import { Ator } from '../bapinho/animacoes.ts';
import type { Encaixe } from '../pecas/tipos.ts';
import type { Visual } from '../visual/formato.ts';
import { Elenco } from './elenco.ts';
import { Espelho } from './espelho.ts';
import { Loja } from './loja.ts';
import { Luzes } from './luzes.ts';
import { Pixel } from './pixel.ts';
import { Rua } from './rua.ts';

export type Foco = 'corpo' | 'cabeca' | 'tronco' | 'pes';
const FOCOS: Record<Foco, { zoom: number; y: number }> = { corpo: { zoom: 1, y: 0.86 }, cabeca: { zoom: 1.75, y: 1.2 }, tronco: { zoom: 1.4, y: 0.8 }, pes: { zoom: 1.95, y: 0.42 } };
export const focoDe = (e: Encaixe | 'conjuntos'): Foco => ({ chapeu: 'cabeca', cabelo: 'cabeca', oculos: 'cabeca', bigode: 'cabeca', roupa: 'tronco', calca: 'pes', sapato: 'pes', extra: 'tronco', conjuntos: 'corpo' } as const)[e];
const ALTURA = 2.35, ZOOM = { min: 0.8, max: 3.4 };

/** Junta provador, rua, espelho e pixel art num quadro só. Não conhece botão nenhum. */
export class Palco {
  readonly render: T.WebGLRenderer; readonly ator = new Ator(0); readonly elenco = new Elenco([this.ator]); private rua: Rua | null = null; private pixelArt: Pixel | null = null;
  private cena = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 40); private loja = new Loja(); private espelho = new Espelho(); private visual: Visual | null = null;
  private giro = 0.42; private giroDes = 0.42; private inercia = 0; private sobe = 0.17; private zoom = 1; private zoomDes = 1; private y = 0.86; private yDes = 0.86; private margem = { e: 0, d: 0, c: 0, b: 0 };
  pixel = false; naRua = false; pausado = false; calmo = false;

  constructor(tela: HTMLCanvasElement) {
    this.render = new T.WebGLRenderer({ canvas: tela, antialias: true, preserveDrawingBuffer: false }); this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.cena.background = new T.Color('#f0d9a8'); this.cena.add(this.loja.grupo, this.espelho.vidro, new Luzes(3.4, 2048).grupo); this.loja.tablado.add(this.elenco.grupo); this.ator.assentar(1);
  }
  vestir(v: Visual): void { this.visual = v; this.elenco.vestir(0, v); this.rua?.vestir(v); }
  tocar(id: string): void { this.ator.tocar(id); this.loja.cadeira.visible = !!this.ator.animacao.cadeira; if (this.ator.animacao.longe) this.focar('corpo'); }
  irPara(rua: boolean): void { this.naRua = rua; if (rua && !this.rua) { this.rua = new Rua(); if (this.visual) this.rua.vestir(this.visual); } if (rua) this.rua!.apontar(); }
  get daRua(): Rua | null { return this.rua; }

  focar(f: Foco): void { this.zoomDes = FOCOS[f].zoom; this.yDes = FOCOS[f].y; }
  girar(rad: number, solto = false): void { this.giroDes += rad; if (!solto) this.inercia = rad; }
  soltar(): void { this.giroDes += this.calmo ? 0 : this.inercia * 7; this.inercia = 0; }
  deFrente(): void { const v = Math.PI * 2; this.giroDes = Math.round((this.giroDes - 0.42) / v) * v + 0.42; this.sobe = 0.17; this.focar('corpo'); }
  inclinar(rad: number): void { this.sobe = Math.min(0.85, Math.max(-0.04, this.sobe + rad)); }
  aproximar(f: number): void { const antes = this.zoomDes; this.zoomDes = Math.min(ZOOM.max, Math.max(ZOOM.min, this.zoomDes * f)); if (this.zoomDes < antes) this.yDes += (0.86 - this.yDes) * Math.min(1, (antes - this.zoomDes) / Math.max(0.05, antes - 1)); else if (antes < 1.3) this.yDes = 1; }

  /** Pixels da tela cobertos por painéis, para o Bapinho ficar no meio do que sobra. */
  margens(e: number, d: number, c: number, b: number): void { this.margem = { e, d, c, b }; }
  tamanho(w: number, h: number, densidade: number): void { this.render.setPixelRatio(densidade); this.render.setSize(w, h, false); }

  quadro(dt: number): void {
    const passo = Math.min(dt, 0.05), anda = this.pausado ? 0 : passo, a = (v: number) => (this.calmo ? 1 : 1 - Math.exp(-v * passo)), { width: w, height: h } = this.render.getSize(new T.Vector2()), { e, d, c, b } = this.margem, dx = (e - d) / 2, dy = (c - b) / 2;
    if (this.naRua && this.rua) { this.rua.avancar(anda, passo); this.rua.enquadrar(w, h, dx, dy); this.pintar(this.rua.cena, this.rua.cam); return; }
    if (anda > 0) this.ator.avancar(anda); this.elenco.atualizar();
    this.giro += (this.giroDes - this.giro) * a(12); this.zoom += (this.zoomDes - this.zoom) * a(8); this.y += (this.yDes - this.y) * a(8); this.loja.tablado.rotation.y = this.giro;
    const livreH = Math.max(120, h - c - b), livreW = Math.max(120, w - e - d), alto = Math.max(ALTURA, (1.75 * livreH) / livreW) / this.zoom, u = alto / livreH, y = Math.min(this.y, 0.86 + (this.zoom - 1) * 0.9);
    const x = Math.min(1.5, Math.max(0.98, (ALTURA * livreW) / livreH / 2 - 0.36)); this.loja.pes.position.x = this.espelho.vidro.position.x = x; // o espelho encosta no que sobra de tela
    Object.assign(this.cam, { left: -(w / 2 + dx) * u, right: (w / 2 - dx) * u, top: (h / 2 + dy) * u, bottom: -(h / 2 - dy) * u });
    this.cam.position.set(0, y + Math.sin(this.sobe) * 12, Math.cos(this.sobe) * 12); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix();
    this.pintar(this.cena, this.cam); this.espelho.desenhar(this.render, this.cena, [this.loja.fundo], this.pixel);
  }
  private pintar(cena: T.Scene, cam: T.OrthographicCamera): void { if (this.pixel) (this.pixelArt ??= new Pixel()).desenhar(this.render, cena, cam); else { this.render.setRenderTarget(null); this.render.render(cena, cam); } }
  /** Quantos pixels um metro ocupa agora. Para testes. */
  get medidas() { return { chamadas: this.render.info.render.calls, triangulos: this.render.info.render.triangles, geometrias: this.render.info.memory.geometries, texturas: this.render.info.memory.textures, giro: this.giro, zoom: this.zoom, elenco: (this.naRua && this.rua ? this.rua.elenco : this.elenco).contar() }; }
}
