import * as T from 'three';
import type { Peca } from '../fisica/tipos.ts';

interface Vaga { ini: number; n: number; pos: Float32Array; nor: Float32Array; tisna: number; usada: number }
const c1 = new T.Color(), c2 = new T.Color(), NM = new T.Matrix3(), P = new T.Vector3();

/** Prisma do contorno, já com faces planas: frente e verso na cor da placa, lados na cor do miolo. */
function tecer(p: Peca): { pos: number[]; nor: number[]; lado: boolean[] } {
  const c = p.poligono!, z = p.esc.z / 2, pos: number[] = [], nor: number[] = [], lado: boolean[] = [];
  const tri = (a: number[], b: number[], d: number[], n: number[], l: boolean) => { pos.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { nor.push(...n); lado.push(l); } };
  for (let i = 1; i < c.length - 1; i++) { tri([...c[0], z], [...c[i], z], [...c[i + 1], z], [0, 0, 1], false); tri([...c[0], -z], [...c[i + 1], -z], [...c[i], -z], [0, 0, -1], false); }
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.hypot(dx, dy) || 1, n = [dy / t, -dx / t, 0];
    tri([...a, -z], [...b, -z], [...b, z], n, true); tri([...a, -z], [...b, z], [...a, z], n, true);
  }
  return { pos, nor, lado };
}

/** Todos os pedaços de parede, ou de vidro, numa malha só. Reescreve apenas os que se mexeram. */
export class Prismas {
  readonly malha: T.Mesh;
  private g = new T.BufferGeometry();
  private vagas = new Map<Peca, Vaga>();
  private fim = 0; private cap = 0; private livres: Vaga[] = []; private quadro = 0; private sujo = false;
  constructor(mat: T.Material, sombra: boolean) { this.malha = new T.Mesh(this.g, mat); this.malha.castShadow = sombra; this.malha.receiveShadow = sombra; this.malha.frustumCulled = false; this.crescer(6000); }
  private crescer(n: number): void {
    for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3), v = this.g.getAttribute(k); if (v) a.set(v.array as Float32Array); const at = new T.BufferAttribute(a, 3); at.setUsage(T.DynamicDrawUsage); this.g.setAttribute(k, at); }
    this.cap = n; this.g.dispose();
  }
  comecar(): void { this.quadro++; }
  por(p: Peca, m: T.Matrix4, mexeu: boolean): void {
    let v = this.vagas.get(p); const novo = !v;
    if (!v) {
      const t = tecer(p), n = t.lado.length, i = this.livres.findIndex((x) => x.n >= n && x.n <= n + 24);
      const lugar = i >= 0 ? this.livres.splice(i, 1)[0] : { ini: this.fim, n };
      if (i < 0) { this.fim += n; if (this.fim > this.cap) this.crescer(this.cap * 2 + n); }
      v = { ini: lugar.ini, n: lugar.n, pos: new Float32Array(t.pos), nor: new Float32Array(t.nor), tisna: -1, usada: 0 };
      this.vagas.set(p, v); (v as Vaga & { lado: boolean[] }).lado = t.lado;
    }
    v.usada = this.quadro;
    if (novo || mexeu) {
      const pos = this.g.getAttribute('position').array as Float32Array, nor = this.g.getAttribute('normal').array as Float32Array, k = v.pos.length / 3; NM.setFromMatrix4(m);
      for (let i = 0; i < v.n; i++) {
        const o = (v.ini + i) * 3; if (i >= k) { pos.fill(0, o, o + 3); continue; }
        P.fromArray(v.pos, i * 3).applyMatrix4(m).toArray(pos, o); P.fromArray(v.nor, i * 3).applyMatrix3(NM).normalize().toArray(nor, o);
      }
      this.sujo = true;
    }
    if (Math.abs(v.tisna - p.tisna) > 0.02) {
      v.tisna = p.tisna; const cor = this.g.getAttribute('color'), lado = (v as Vaga & { lado: boolean[] }).lado, f = 1 - p.tisna * 0.8;
      c1.set(p.cor).multiplyScalar(f); c2.set(p.miolo ?? p.cor).multiplyScalar(f);
      for (let i = 0; i < lado.length; i++) { const c = lado[i] ? c2 : c1; cor.setXYZ(v.ini + i, c.r, c.g, c.b); } cor.needsUpdate = true;
    }
  }
  terminar(): void {
    for (const [p, v] of this.vagas) if (v.usada !== this.quadro) { (this.g.getAttribute('position').array as Float32Array).fill(0, v.ini * 3, (v.ini + v.n) * 3); this.vagas.delete(p); this.livres.push(v); this.sujo = true; }
    if (this.sujo) { this.g.getAttribute('position').needsUpdate = true; this.g.getAttribute('normal').needsUpdate = true; this.sujo = false; }
    this.g.setDrawRange(0, this.fim); this.malha.visible = this.vagas.size > 0;
    if (!this.vagas.size) { this.fim = 0; this.livres = []; }
  }
}
