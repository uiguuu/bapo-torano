import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Junta peças coloridas numa malha só. Mesma ideia do Molde do jogo, para as formas daqui parecerem as de lá. */
export class Molde {
  private partes: T.BufferGeometry[] = [];
  por(g: T.BufferGeometry, cor: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): this {
    const n = g.index ? g.toNonIndexed() : g;
    n.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
    const c = new T.Color(cor), k = n.getAttribute('position').count, a = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    n.setAttribute('color', new T.BufferAttribute(a, 3)); n.deleteAttribute('uv');
    this.partes.push(n); return this;
  }
  caixa(cor: string, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this { return this.por(new T.BoxGeometry(w, h, d), cor, x, y, z, rx, ry, rz); }
  macia(cor: string, w: number, h: number, d: number, r: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this { return this.por(new RoundedBoxGeometry(w, h, d, 2, r), cor, x, y, z, rx, ry, rz); }
  bola(cor: string, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): this { return this.por(new T.SphereGeometry(r, 12, 9), cor, x, y, z, 0, 0, 0, sx, sy, sz); }
  tubo(cor: string, r0: number, r1: number, h: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, seg = 10): this { return this.por(new T.CylinderGeometry(r0, r1, h, seg), cor, x, y, z, rx, ry, rz); }
  get vazio(): boolean { return this.partes.length === 0; }
  geometria(): T.BufferGeometry { const g = this.partes.length ? mergeGeometries(this.partes)! : new T.BufferGeometry(); this.partes = []; return g; }
}

export const MATERIAL = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
export function malha(g: T.BufferGeometry, m: T.Material = MATERIAL, sombra = true): T.Mesh { const x = new T.Mesh(g, m); x.castShadow = sombra; x.receiveShadow = true; return x; }
export function tela(w: number, h: number, desenhar: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d')!); return cv; }
