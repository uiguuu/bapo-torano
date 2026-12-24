import * as T from 'three';
import type { V3 } from '../fisica/contas.ts';

/** Câmera ortográfica como a do jogo, só que aqui se pode girar. */
export class Camera {
  readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  private alvo = new T.Vector3(); private alvoDes = new T.Vector3();
  private altura = 8; private alturaDes = 8;
  yaw = 0.36; pitch = 0.6; private yawDes = 0.36; private pitchDes = 0.6;
  private casa = { p: new T.Vector3(), altura: 8, yaw: 0.36, pitch: 0.6 };
  private w = 1; private h = 1;
  /** Margens da tela cobertas por painéis, em pixels. A cena se centra no que sobra. */
  margem = { e: 0, d: 0, b: 0 };

  situar(p: V3, altura: number, yaw = 0.36, pitch = 0.6): void { this.casa = { p: new T.Vector3(p.x, p.y, p.z), altura, yaw, pitch }; this.voltar(); this.alvo.copy(this.alvoDes); this.altura = this.alturaDes; this.yaw = yaw; this.pitch = pitch; }
  voltar(): void { this.alvoDes.copy(this.casa.p); this.alturaDes = this.casa.altura; const k = Math.round((this.yawDes - this.casa.yaw) / (Math.PI * 2)); this.yawDes = this.casa.yaw + k * Math.PI * 2; this.pitchDes = this.casa.pitch; }
  tamanho(w: number, h: number): void { this.w = w; this.h = h; }
  /** Metros por pixel. */
  get escala(): number { return this.altura / this.util.h; }
  private get util(): { w: number; h: number } { return { w: Math.max(200, this.w - this.margem.e - this.margem.d), h: Math.max(200, this.h - this.margem.b) }; }
  girar(dx: number, dy: number): void { this.yawDes -= dx * 0.006; this.pitchDes = Math.max(0.12, Math.min(1.5, this.pitchDes + dy * 0.005)); }
  quarto(s: number): void { this.yawDes += s * Math.PI / 4; }
  deslizar(dx: number, dy: number): void { const e = this.escala, r = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 1); this.alvoDes.addScaledVector(r, -dx * e).addScaledVector(u, dy * e); this.alvoDes.clampLength(0, 16); }
  aproximar(f: number): void { this.alturaDes = Math.max(1.6, Math.min(24, this.alturaDes / f)); }
  seguir(p: V3 | null): void { if (p) this.alvoDes.set(p.x, p.y, p.z); }

  quadro(dt: number): void {
    const a = 1 - Math.exp(-9 * dt), { cam, util } = this;
    this.alvo.lerp(this.alvoDes, a); this.altura += (this.alturaDes - this.altura) * a; this.yaw += (this.yawDes - this.yaw) * a; this.pitch += (this.pitchDes - this.pitch) * a;
    // Tela estreita mostra mais altura, para caber na largura.
    const alto = Math.max(this.altura, this.altura * 1.45 * (util.h / util.w)), m = alto / util.h, cx = (this.margem.d - this.margem.e) / 2 * m, cy = -this.margem.b / 2 * m;
    Object.assign(cam, { left: -this.w / 2 * m, right: this.w / 2 * m, top: this.h / 2 * m, bottom: -this.h / 2 * m }); cam.updateProjectionMatrix();
    cam.position.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(60).add(this.alvo); cam.lookAt(this.alvo);
    // A margem desloca a câmera, e não o enquadramento: o pixel art do jogo só aceita enquadramento simétrico.
    cam.translateX(cx); cam.translateY(cy); cam.updateMatrixWorld();
  }
  /** Raio que sai da tela, em pixels da página. */
  raio(x: number, y: number): { o: V3; d: V3 } {
    const n = new T.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, -1).unproject(this.cam), d = new T.Vector3(0, 0, -1).transformDirection(this.cam.matrixWorld);
    return { o: { x: n.x, y: n.y, z: n.z }, d: { x: d.x, y: d.y, z: d.z } };
  }
  naTela(p: V3): { x: number; y: number } { const v = new T.Vector3(p.x, p.y, p.z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
}
