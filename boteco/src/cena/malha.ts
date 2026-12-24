import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Junta várias peças coloridas numa malha só, para manter poucas chamadas de desenho. */
export class Molde {
  /** Forma para ver de longe: caixas retas e menos lados. Mesmas medidas e cores. */
  private leve: boolean;
  constructor(leve = false) { this.leve = leve; }
  private partes: T.BufferGeometry[] = [];
  private lugar: T.Matrix4 | null = null;
  /** Tudo que vier depois é desenhado a partir deste ponto, inclinado para o lado se o chão for uma ladeira e virado de giro. Sem nada, volta à origem. */
  em(x = 0, y = 0, z = 0, cai = 0, giro = 0): this { this.lugar = x || y || z || cai || giro ? new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationZ(cai)) : null; if (giro) this.lugar!.multiply(new T.Matrix4().makeRotationY(giro)); return this; }
  por(g: T.BufferGeometry, cor: string | number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): this {
    const n = g.index ? g.toNonIndexed() : g.clone();
    n.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
    if (this.lugar) n.applyMatrix4(this.lugar);
    const c = new T.Color(cor), k = n.getAttribute('position').count, a = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    n.setAttribute('color', new T.BufferAttribute(a, 3));
    n.deleteAttribute('uv');
    this.partes.push(n);
    return this;
  }
  caixa(cor: string | number, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.por(new T.BoxGeometry(w, h, d), cor, x, y, z, rx, ry, rz);
  }
  macia(cor: string | number, w: number, h: number, d: number, r: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.por(this.leve ? new T.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, r), cor, x, y, z, rx, ry, rz);
  }
  bola(cor: string | number, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): this {
    return this.por(new T.SphereGeometry(r, 16, 12), cor, x, y, z, 0, 0, 0, sx, sy, sz);
  }
  tubo(cor: string | number, r0: number, r1: number, h: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, seg = 14): this {
    return this.por(new T.CylinderGeometry(r0, r1, h, this.leve ? Math.max(4, Math.round(seg / 2)) : seg), cor, x, y, z, rx, ry, rz);
  }
  geometria(): T.BufferGeometry {
    const g = mergeGeometries(this.partes)!;
    this.partes = [];
    return g;
  }
}

export const MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });

export function malha(g: T.BufferGeometry, mat: T.Material = MAT, sombra = true, recebe = true): T.Mesh {
  const m = new T.Mesh(g, mat);
  m.castShadow = sombra; m.receiveShadow = recebe;
  return m;
}

export function tela(w: number, h: number, desenhar: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  desenhar(cv.getContext('2d')!);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
