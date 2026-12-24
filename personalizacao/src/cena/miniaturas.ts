import * as T from 'three';
import { Ator } from '../bapinho/animacoes.ts';
import { pecaDe } from '../pecas/catalogo.ts';
import type { Encaixe } from '../pecas/tipos.ts';
import { chaveDe, original, vestir, type Visual } from '../visual/formato.ts';
import { Elenco } from './elenco.ts';
import { Luzes } from './luzes.ts';

const LADO = 176;
/** Enquadramento de cada tipo de peça: altura do centro, meia altura do quadro e giro. */
const QUADRO: Record<Encaixe | 'corpo', [y: number, meio: number, gira: number]> = { chapeu: [1.17, 0.6, 0.45], cabelo: [1.1, 0.6, 0.6], oculos: [1.02, 0.46, 0.3], bigode: [0.93, 0.33, 0.3], roupa: [0.5, 0.42, 0.4], calca: [0.26, 0.32, 0.4], sapato: [0.14, 0.24, 0.55], extra: [0.5, 0.48, 0.4], corpo: [0.7, 0.8, 0.42] };
const DE_COSTAS = new Set(['extra.mochila', 'extra.violao', 'extra.asas', 'cabelo.rabo']);

/** Fotos pequenas das peças vestidas nele. Um fotógrafo só, com uma foto por vez para não travar a tela. */
export class Miniaturas {
  private render: T.WebGLRenderer | null = null; private cena = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20); private elenco: Elenco; private ator = new Ator(0); private fila: (() => void)[] = []; private correndo = false; private prontas = new Map<string, HTMLCanvasElement>();
  constructor() { this.elenco = new Elenco([this.ator]); this.ator.assentar(1); this.cena.add(new Luzes(1.6, 512).grupo, this.elenco.grupo); }

  deReceita(tela: HTMLCanvasElement, v: Visual): void { this.pedir(tela, `v|${chaveDe(v)}`, v, QUADRO.corpo); }
  dePeca(tela: HTMLCanvasElement, id: string, cores?: string[]): void { const v = original(), e = pecaDe(id)!.encaixe, [y, m, g] = QUADRO[e]; v.pecas[e] = vestir(id, cores); this.pedir(tela, `p|${chaveDe(v)}`, v, [y, m, DE_COSTAS.has(id) ? Math.PI + g * 1.3 : g]); }

  private pedir(tela: HTMLCanvasElement, chave: string, v: Visual, q: [number, number, number]): void {
    tela.width = tela.height = LADO; tela.dataset.foto = chave; const pronta = this.prontas.get(chave); if (pronta) { tela.getContext('2d')!.drawImage(pronta, 0, 0); return; }
    this.fila.push(() => { if (tela.dataset.foto !== chave) return; const f = this.prontas.get(chave) ?? this.fotografar(v, q); if (this.prontas.size > 400) this.prontas.delete(this.prontas.keys().next().value!); this.prontas.set(chave, f); tela.getContext('2d')!.drawImage(f, 0, 0); });
    if (!this.correndo) { this.correndo = true; requestAnimationFrame(this.revelar); }
  }
  /** Até 6 ms de fotos por quadro. */
  private revelar = (): void => { const ate = performance.now() + 6; do this.fila.shift()?.(); while (this.fila.length && performance.now() < ate); if (this.fila.length) requestAnimationFrame(this.revelar); else this.correndo = false; };
  private fotografar(v: Visual, [y, m, gira]: [number, number, number]): HTMLCanvasElement {
    if (!this.render) { this.render = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.render.setSize(LADO, LADO, false); this.render.shadowMap.enabled = true; }
    this.elenco.vestir(0, v); this.elenco.atualizar(); Object.assign(this.cam, { left: -m, right: m, top: m, bottom: -m }); this.cam.position.set(Math.sin(gira) * 6, y + 1.5, Math.cos(gira) * 6); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix(); this.render.render(this.cena, this.cam);
    const c = document.createElement('canvas'); c.width = c.height = LADO; c.getContext('2d')!.drawImage(this.render.domElement, 0, 0); return c;
  }
}
