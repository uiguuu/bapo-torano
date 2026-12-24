import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Modulo } from '../base/tipos.ts';
import { Maquete } from './maquete.ts';

/** Ângulo da câmera do jogo, copiado de boteco/src/cena/camera.ts. */
export const JOGO = { yaw: 0.36, pitch: 0.7 };
const DISTANCIA = 60, SOL = new T.Vector3(9, 15, 8);
export interface Margens { esquerda: number; direita: number; cima: number; baixo: number }

export class Visor {
  readonly render: T.WebGLRenderer;
  readonly maquete = new Maquete();
  private cena = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
  private controles: OrbitControls; private sol = new T.DirectionalLight('#ffedcf', 2.5);
  private yaw = JOGO.yaw; private pitch = JOGO.pitch; private yawAlvo = JOGO.yaw; private pitchAlvo = JOGO.pitch;
  private margens: Margens = { esquerda: 0, direita: 0, cima: 0, baixo: 0 };
  private w = 1; private h = 1; private pedido = 0; private animando = false; private mudou = false;
  private calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(tela: HTMLCanvasElement) {
    this.render = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.025; this.sol.shadow.radius = 3;
    this.cena.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target, this.maquete.raiz);
    this.controles = new OrbitControls(this.cam, tela); Object.assign(this.controles, { enableDamping: false, minPolarAngle: 0.02, maxPolarAngle: 1.42, minZoom: 0.5, maxZoom: 9, zoomSpeed: 1.1 });
    this.controles.addEventListener('start', () => { this.animando = false; this.mudou = true; tela.classList.add('arrastando'); }); this.controles.addEventListener('end', () => tela.classList.remove('arrastando'));
    this.controles.addEventListener('change', () => { this.yaw = this.yawAlvo = this.controles.getAzimuthalAngle(); this.pitch = this.pitchAlvo = Math.PI / 2 - this.controles.getPolarAngle(); this.pedir(); });
    tela.addEventListener('webglcontextrestored', () => this.pedir());
  }

  mostrar(m: Modulo): void {
    this.maquete.mostrar(m);
    const r = Math.hypot(m.largura, m.profundidade) / 2 + 1.5, c = this.sol.shadow.camera; this.sol.position.copy(SOL).multiplyScalar(Math.max(0.4, r / 9)); c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.5; c.far = this.sol.position.length() + r + 4; c.updateProjectionMatrix();
    this.enquadrar();
  }
  tamanho(w: number, h: number, margens: Margens): void {
    this.w = w; this.h = h; this.margens = margens; this.render.setPixelRatio(Math.min(devicePixelRatio, 2)); this.render.setSize(w, h, false); if (this.mudou) this.lente(); else this.enquadrar();
  }
  private escala = 1;
  /** O alvo da câmera aparece no meio da área livre, entre os painéis. */
  private lente(): void { const { esquerda: e, direita: d, cima: c, baixo: b } = this.margens, cx = e + (this.w - e - d) / 2, cy = c + (this.h - c - b) / 2; Object.assign(this.cam, { left: -cx / this.escala, right: (this.w - cx) / this.escala, top: cy / this.escala, bottom: -(this.h - cy) / this.escala }); this.cam.updateProjectionMatrix(); this.pedir(); }
  private mirar(yaw: number, pitch: number, alvo: T.Vector3): void {
    const cp = Math.min(pitch, Math.PI / 2 - 0.02); this.cam.position.set(Math.sin(yaw) * Math.cos(cp), Math.sin(cp), Math.cos(yaw) * Math.cos(cp)).multiplyScalar(DISTANCIA).add(alvo); this.cam.lookAt(alvo); this.cam.updateMatrixWorld();
  }
  /** Faz o módulo inteiro caber na área livre, no ângulo atual. */
  enquadrar(): void {
    const { modulo } = this.maquete; if (!modulo) return; this.mudou = false;
    const alto = Math.max(...modulo.pecas.map((p) => p.y + p.altura / 2)), alvo = new T.Vector3(), { sobra, alta } = Maquete.base(modulo); this.mirar(this.yaw, this.pitch, alvo);
    const e = this.cam.matrixWorld.elements, dir = new T.Vector3(e[0], e[1], e[2]), cima = new T.Vector3(e[4], e[5], e[6]), v = new T.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-alta * 1.5, alto]) { v.set((x * (modulo.largura + sobra)) / 2, y, (z * (modulo.profundidade + sobra)) / 2); const a = v.dot(dir), b = v.dot(cima); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const m = this.margens, livreW = Math.max(120, this.w - m.esquerda - m.direita - 36), livreH = Math.max(120, this.h - m.cima - m.baixo - 28);
    this.escala = Math.min(livreW / (x1 - x0), livreH / (y1 - y0), 260); alvo.addScaledVector(dir, (x0 + x1) / 2).addScaledVector(cima, (y0 + y1) / 2);
    this.cam.zoom = 1; this.controles.target.copy(alvo); this.mirar(this.yaw, this.pitch, alvo); this.lente();
  }
  virar(yaw: number, pitch: number): void { this.yawAlvo = yaw; this.pitchAlvo = pitch; if (this.calmo) { this.yaw = yaw; this.pitch = pitch; this.enquadrar(); } else { this.animando = true; this.pedir(); } }
  /** Quarto de volta a partir do ângulo de jogo mais próximo. */
  quarto(sentido: 1 | -1): void { const q = Math.round((this.yawAlvo - JOGO.yaw) / (Math.PI / 2)); this.virar(JOGO.yaw + ((q + sentido) * Math.PI) / 2, Math.abs(this.pitchAlvo - JOGO.pitch) < 0.5 ? JOGO.pitch : this.pitchAlvo); }
  camera(yaw: number, pitch: number): void { const perto = Math.round((this.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI + yaw; this.virar(perto, pitch); }
  aproximar(k: number): void { this.mudou = true; this.cam.zoom = T.MathUtils.clamp(this.cam.zoom * k, 0.5, 9); this.lente(); }

  pedir(): void { this.pedido ||= requestAnimationFrame(() => { this.pedido = 0; this.quadro(); }); }
  private quadro(): void {
    if (this.animando) {
      this.yaw += (this.yawAlvo - this.yaw) * 0.2; this.pitch += (this.pitchAlvo - this.pitch) * 0.2;
      if (Math.abs(this.yawAlvo - this.yaw) + Math.abs(this.pitchAlvo - this.pitch) < 0.002) { this.yaw = this.yawAlvo; this.pitch = this.pitchAlvo; this.animando = false; }
      this.enquadrar();
    }
    this.desenhar();
  }
  desenhar(): void { this.maquete.recortar(Math.sin(this.yaw) * Math.cos(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); this.render.render(this.cena, this.cam); }
  raio(px: number, py: number): T.Raycaster { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.cam); return r; }

  /** Foto pequena de cada módulo, com o mesmo desenho da tela grande. */
  miniaturas(lista: Modulo[], w: number, h: number): string[] {
    const antes = { m: this.maquete.modulo, l: this.maquete.ligadas, w: this.w, h: this.h, g: this.margens, y: this.yaw, p: this.pitch }, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!;
    this.maquete.ligadas = new Set(); this.yaw = JOGO.yaw; this.pitch = JOGO.pitch; this.w = w; this.h = h; this.margens = { esquerda: 0, direita: 0, cima: 0, baixo: 0 }; this.render.setPixelRatio(1); this.render.setSize(w, h, false);
    const fotos = lista.map((m) => { this.mostrar(m); this.escala *= 1.14; this.lente(); this.desenhar(); c.clearRect(0, 0, w, h); c.drawImage(this.render.domElement, 0, 0); return cv.toDataURL('image/png'); });
    this.maquete.ligadas = antes.l; this.yaw = antes.y; this.pitch = antes.p; this.mudou = false; if (antes.m) this.maquete.mostrar(antes.m); this.tamanho(antes.w, antes.h, antes.g); if (antes.m) this.mostrar(antes.m); return fotos;
  }
}
