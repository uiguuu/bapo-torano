import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** 1 e 2 são as cores que a pessoa escolhe. Um texto é cor fixa, que não muda. */
export type Tinta = 1 | 2 | string;
export interface Onde { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; /** Mais claro ou mais escuro que a cor. */ tom?: number }

/**
 * Junta formas numa malha só, com faces planas, cor por vértice e a zona de cada face.
 * Quem desenha multiplica a cor do vértice pela cor escolhida para a zona, então uma geometria serve para todas as cores.
 */
export class Costura {
  private partes: T.BufferGeometry[] = [];

  por(g: T.BufferGeometry, tinta: Tinta | ((triangulo: number) => Tinta), o: Onde = {}): this {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const a of Object.keys(n.attributes)) if (a !== 'position') n.deleteAttribute(a);
    const { sx = 1, sy = 1, sz = 1, tom = 1 } = o;
    n.applyMatrix4(new T.Matrix4().compose(new T.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new T.Vector3(sx, sy, sz)));
    if (sx * sy * sz < 0) virar(n);
    n.computeVertexNormals();
    const p = n.getAttribute('position').count, cor = new Float32Array(p * 3), zona = new Float32Array(p), c = new T.Color();
    for (let i = 0; i < p; i += 3) {
      const t = typeof tinta === 'function' ? tinta(i / 3) : tinta;
      if (typeof t === 'number') c.setRGB(1, 1, 1); else c.set(t);
      c.multiplyScalar(tom * matiz(n, i));
      for (let j = i; j < i + 3; j++) { cor.set([c.r, c.g, c.b], j * 3); zona[j] = typeof t === 'number' ? t : 0; }
    }
    n.setAttribute('color', new T.BufferAttribute(cor, 3)); n.setAttribute('zona', new T.BufferAttribute(zona, 1));
    this.partes.push(n);
    return this;
  }
  caixa(tinta: Tinta, w: number, h: number, d: number, o: Onde = {}): this { return this.por(new T.BoxGeometry(w, h, d), tinta, o); }
  /** Bolinha de poucas faces. */
  bola(tinta: Tinta, r: number, o: Onde = {}): this { return this.por(new T.IcosahedronGeometry(r, 0), tinta, o); }
  geometria(): T.BufferGeometry { const g = mergeGeometries(this.partes)!; this.partes = []; return g; }
}

function virar(g: T.BufferGeometry): void {
  const p = g.getAttribute('position'), a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i + 1); b.fromBufferAttribute(p, i + 2); p.setXYZ(i + 1, b.x, b.y, b.z); p.setXYZ(i + 2, a.x, a.y, a.z); }
}

/** Cada plano um tiquinho mais claro ou escuro que o vizinho, como no corpo dele. Triângulos do mesmo plano recebem o mesmo valor. */
function matiz(g: T.BufferGeometry, i: number): number {
  const n = g.getAttribute('normal'), h = Math.round(n.getX(i) * 40) * 7.13 + Math.round(n.getY(i) * 40) * 3.77 + Math.round(n.getZ(i) * 40) * 5.31;
  return 1 + ((((h * 0.618034) % 1) + 1) % 1 - 0.5) * 0.1;
}
