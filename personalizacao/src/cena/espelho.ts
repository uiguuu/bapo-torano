import * as T from 'three';
import { ESPELHO } from './loja.ts';

/** O vidro do espelho: uma segunda câmera olha o tablado de trás e o quadro sai virado. Mostra as costas enquanto se escolhe a frente. */
export class Espelho {
  readonly vidro: T.Mesh; private alvo = new T.WebGLRenderTarget(256, 560, { samples: 4, type: T.HalfFloatType }); private cam: T.OrthographicCamera; private fino = true;
  constructor() {
    const { larga: w, alta: h } = ESPELHO, g = new T.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    this.vidro = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.alvo.texture })); this.vidro.position.set(ESPELHO.x, ESPELHO.y, ESPELHO.z); this.vidro.rotation.y = ESPELHO.gira; this.vidro.translateZ(0.012); this.vidro.receiveShadow = true;
    const m = 0.98; this.cam = new T.OrthographicCamera((-m * w) / h, (m * w) / h, m, -m, 0.1, 9); this.cam.position.set(1.5, 1.35, -2.2); this.cam.lookAt(0, 0.86, 0); this.cam.layers.enableAll();
  }
  /** esconde são as coisas que ficariam entre a câmera de trás e o Bapinho. */
  desenhar(render: T.WebGLRenderer, cena: T.Scene, esconde: T.Object3D[], pixel: boolean): void {
    if (pixel === this.fino) { this.fino = !pixel; this.alvo.setSize(pixel ? 74 : 256, pixel ? 162 : 560); this.alvo.texture.magFilter = pixel ? T.NearestFilter : T.LinearFilter; this.alvo.texture.needsUpdate = true; }
    const fundo = cena.background; cena.background = new T.Color('#cfe3dc'); for (const o of [this.vidro, ...esconde]) o.visible = false;
    const s = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false; render.setRenderTarget(this.alvo); render.clear(); render.render(cena, this.cam); render.setRenderTarget(null); render.shadowMap.autoUpdate = s;
    for (const o of [this.vidro, ...esconde]) o.visible = true; cena.background = fundo;
  }
}
