import * as T from 'three';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import type { Item, Modulo } from '../modelo/tipos.ts';
import { JOGO } from './camera.ts';
import { ehVidro, geometriaDoModulo, VIDRO } from './construcoes.ts';
import { desenharEdificio } from './edificio.ts';
import { malha } from './molde.ts';
import { geometriaDoMovel } from './moveis.ts';

/** Fotografa as peças: de cima, para a planta, e na diagonal, para a paleta. Sem placa de vídeo, devolve null e a planta usa retângulos. */
class Oficina {
  private render: T.WebGLRenderer | null | undefined;
  private cena = new T.Scene(); private cam = new T.OrthographicCamera(); private sol = new T.DirectionalLight('#ffedcf', 2.4);
  private vistas = new Map<string, HTMLCanvasElement>();
  constructor() { this.cena.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.7), this.sol); }

  private fotografar(o: T.Object3D, w: number, h: number): HTMLCanvasElement | null {
    if (this.render === undefined) { try { this.render = new T.WebGLRenderer({ antialias: true, alpha: true }); this.render.setPixelRatio(1); } catch { this.render = null; } }
    if (!this.render) return null;
    this.cena.add(o); this.render.setSize(w, h, false); this.cam.updateProjectionMatrix(); this.render.render(this.cena, this.cam); this.cena.remove(o);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d')!.drawImage(this.render.domElement, 0, 0); return cv;
  }
  /** Vista de cima de um móvel, com pixels por metro. O desenho pode passar um pouco da pegada, então há margem. */
  deCima(id: string): HTMLCanvasElement | null {
    const pronta = this.vistas.get(id); if (pronta) return pronta;
    const c = itemDoCatalogo(id); if (!c) return null;
    const w = c.largura + MARGEM * 2, d = c.profundidade + MARGEM * 2;
    Object.assign(this.cam, { left: -w / 2, right: w / 2, top: d / 2, bottom: -d / 2, near: 0.1, far: 50 }); this.cam.position.set(0, 20, 0); this.cam.up.set(0, 0, -1); this.cam.lookAt(0, 0, 0); this.sol.position.set(4, 15, 6);
    const f = this.fotografar(malha(geometriaDoMovel(id), undefined, false), Math.round(w * DENSIDADE), Math.round(d * DENSIDADE)); if (f) this.vistas.set(id, f); return f;
  }
  /** Miniatura com o ângulo da câmera do jogo, ajustada ao tamanho da peça. */
  miniatura(o: T.Object3D, w: number, h: number): HTMLCanvasElement | null {
    const caixa = new T.Box3().setFromObject(o); if (caixa.isEmpty()) return null;
    const { giro: g, inclina: p } = JOGO, dir = new T.Vector3(Math.sin(g) * Math.cos(p), Math.sin(p), Math.cos(g) * Math.cos(p)), meio = caixa.getCenter(new T.Vector3()), t = caixa.getSize(new T.Vector3());
    const lw = t.x * Math.cos(g) + t.z * Math.sin(g), lh = t.y * Math.cos(p) + (t.x * Math.sin(g) + t.z * Math.cos(g)) * Math.sin(p), escala = Math.max(lw / w, lh / h) * 0.54;
    Object.assign(this.cam, { left: -w * escala, right: w * escala, top: h * escala, bottom: -h * escala, near: 0.1, far: 1000 }); this.cam.up.set(0, 1, 0); this.cam.position.copy(meio).addScaledVector(dir, 300); this.cam.lookAt(meio); this.sol.position.set(9, 15, 8);
    return this.fotografar(o, w, h);
  }
  miniaturaDoMovel(id: string, w: number, h: number): HTMLCanvasElement | null { return this.miniatura(malha(geometriaDoMovel(id), undefined, false), w, h); }
  miniaturaDoModulo(m: Modulo, w: number, h: number): HTMLCanvasElement | null { const g = new T.Group(); g.add(malha(geometriaDoModulo(m, 'abertas'), undefined, false)); if (m.pecas.some(ehVidro)) g.add(malha(geometriaDoModulo(m, 'abertas', true), VIDRO, false)); const f = this.miniatura(g, w, h); g.traverse((x) => { if (x instanceof T.Mesh) x.geometry.dispose(); }); return f; }
  miniaturaDoEdificio(i: Item, w: number, h: number): HTMLCanvasElement | null { return i.tipo === 'edificio' ? this.miniatura(desenharEdificio(i), w, h) : null; }
}
export const MARGEM = 0.15, DENSIDADE = 72;
export const oficina = new Oficina();
