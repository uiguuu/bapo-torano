import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Lote } from '../do-jogo/cena/lote.ts';
import { MAT } from '../do-jogo/cena/malha.ts';
import { marcarDono, Pixel } from '../do-jogo/cena/pixel/pixel.ts';
import type { Carro } from '../fisica/carro.ts';
import type { Mundo } from '../fisica/mundo.ts';
import type { Corpo, Peca } from '../fisica/tipos.ts';
import { Camera } from './camera.ts';
import { Efeitos } from './efeitos.ts';
import { forma, lataria } from './formas.ts';
import { Prismas } from './prismas.ts';

const M = new T.Matrix4(), MP = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), QA = new T.Quaternion(), S = new T.Vector3(), COR = new T.Color(), CARVAO = new T.Color('#2b2320');

/** Desenha um Mundo sem nunca mexer nele. */
export class Palco {
  readonly render: T.WebGLRenderer;
  readonly camera = new Camera();
  readonly efeitos = new Efeitos();
  private cena = new T.Scene();
  private sol = new T.DirectionalLight('#ffedcf', 2.5);
  private lotes = new Map<string, { l: Lote; cap: number; n: number }>();
  private paredes = new Prismas(MAT, true);
  private vidros = new Prismas(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }), false);
  private chao: T.Mesh | null = null;
  private carros = new Map<Carro, { m: T.Mesh; feitos: number; base: Float32Array }>();
  private pixel: Pixel | null = null;
  private porCima = new T.Group();
  private linhas = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#7dffb2', depthTest: false, transparent: true, opacity: 0.8 }));
  colisores = false;
  private corpoDaBase: Corpo | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    const c = this.sol.shadow.camera; Object.assign(c, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.025; this.sol.shadow.radius = 3; this.sol.position.set(9, 17, 10);
    this.linhas.frustumCulled = false; this.porCima.add(this.linhas);
    this.cena.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target, this.paredes.malha, this.vidros.malha, this.efeitos.grupo, this.porCima);
  }
  tamanho(w: number, h: number, proporcao: number): void { this.render.setPixelRatio(proporcao); this.render.setSize(w, h, false); this.camera.tamanho(w, h); }
  set sombras(v: boolean) { this.sol.castShadow = v; }
  set emPixel(v: boolean) { if (v) this.pixel ??= new Pixel(); else { this.pixel?.descartar(); this.pixel = null; } }
  get emPixel(): boolean { return !!this.pixel; }

  /** Cena nova: o que é parado vira uma malha só. */
  montar(m: Mundo): void {
    if (this.chao) { this.cena.remove(this.chao); this.chao.geometry.dispose(); }
    for (const c of this.carros.values()) { this.cena.remove(c.m); c.m.geometry.dispose(); } this.carros.clear();
    const partes = m.base.pecas.map((p) => {
      const g = forma(p.modelo).geo.clone().applyMatrix4(M.compose(P.copy(p.p as T.Vector3), Q.copy(p.q as T.Quaternion), S.copy(p.esc as T.Vector3))), a = g.getAttribute('color'); COR.set(p.cor);
      for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * COR.r, a.getY(i) * COR.g, a.getZ(i) * COR.b);
      return g;
    });
    this.chao = new T.Mesh(mergeGeometries(partes)!, MAT); this.chao.castShadow = this.chao.receiveShadow = true; this.cena.add(this.chao); this.corpoDaBase = m.base;
    this.efeitos.limpar();
  }
  private lote(modelo: string, faltam: number): { l: Lote; cap: number; n: number } {
    let e = this.lotes.get(modelo);
    if (!e || e.n + faltam > e.cap) {
      const f = forma(modelo), cap = Math.max(16, (e?.cap ?? 8) * 2), antigo = e; e = { l: new Lote(f.geo, f.mat, cap, { sombra: f.sombra, recebe: f.sombra, cores: true }), cap, n: 0 };
      if (f.dono) marcarDono(e.l.malha, 1, f.dono);
      if (antigo) { this.cena.remove(antigo.l.malha); for (let i = 0; i < antigo.n; i++) { antigo.l.malha.getMatrixAt(i, MP); antigo.l.malha.getColorAt(i, COR); e.l.por(MP, COR); e.n++; } antigo.l.descartar(); }
      this.lotes.set(modelo, e); this.cena.add(e.l.malha);
    }
    return e;
  }
  /** k é a fração entre o passo anterior e o atual. dt é o tempo de cena que passou. */
  atualizar(m: Mundo, k: number, dt: number): void {
    for (const e of m.eventos) this.efeitos.receber(e); m.eventos.length = 0;
    for (const e of this.lotes.values()) { e.l.limpar(); e.n = 0; }
    this.paredes.comecar(); this.vidros.comecar();
    for (const c of m.corpos) {
      if (c === this.corpoDaBase || c.boneco?.fora) continue;
      const mexeu = !c.rb.isFixed() && (!c.dorme || c.some < 1 || c.pa.x !== c.p.x || c.pa.y !== c.p.y);
      P.lerpVectors(c.pa as T.Vector3, c.p as T.Vector3, k); QA.copy(c.qa as T.Quaternion); Q.copy(c.q as T.Quaternion); QA.slerp(Q, k); S.setScalar(Math.max(0.001, c.some));
      MP.compose(P, QA, S);
      for (const p of c.pecas) this.peca(p, c, mexeu);
    }
    for (const e of this.lotes.values()) e.l.fechar();
    this.paredes.terminar(); this.vidros.terminar(); this.efeitos.atualizar(m, dt);
    this.linhas.visible = this.colisores;
    if (this.colisores) { const b = m.w.debugRender(); this.linhas.geometry.dispose(); this.linhas.geometry = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(b.vertices, 3)); }
  }
  private peca(p: Peca, c: Corpo, mexeu: boolean): void {
    if (!p.visivel) return;
    if (p.modelo === 'carro-corpo') { this.carro(c.carro!, p); return; }
    M.compose(P.copy(p.p as T.Vector3), Q.copy(p.q as T.Quaternion), p.poligono ? S.setScalar(1) : S.copy(p.esc as T.Vector3)).premultiply(MP);
    if (p.poligono) { (p.vidro ? this.vidros : this.paredes).por(p, M, mexeu); return; }
    COR.set(p.cor); if (p.tisna) COR.lerp(CARVAO, p.tisna * 0.85);
    const e = this.lote(p.modelo, 1); e.l.por(M, COR); e.n++;
  }
  private carro(x: Carro, p: Peca): void {
    let e = this.carros.get(x);
    if (!e) { const g = lataria(p.cor), m = new T.Mesh(g, MAT); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; e = { m, feitos: 0, base: (g.getAttribute('position').array as Float32Array).slice() }; this.carros.set(x, e); this.cena.add(m); }
    e.m.matrix.copy(MP); e.m.matrixWorldNeedsUpdate = true;
    if (e.feitos === x.amassos.length) return;
    const a = e.m.geometry.getAttribute('position'), v = new T.Vector3();
    for (; e.feitos < x.amassos.length; e.feitos++) {
      const { p: o, d, k } = x.amassos[e.feitos], raio = 0.55 + k * 1.6;
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i); const t = Math.hypot(v.x - o.x, (v.y - o.y) * 0.6, v.z - o.z); if (t > raio) continue;
        // Sulco irregular, mas igual para vértices no mesmo lugar, senão a lataria abre.
        const f = k * (1 - t / raio) * (0.75 + 0.5 * Math.abs(Math.sin(v.x * 9.1 + v.y * 13.7 + v.z * 7.3))); v.x += d.x * f; v.y += d.y * f * 0.5 + f * 0.12; v.z += d.z * f;
        // Limite: a frente encolhe, mas não vira do avesso.
        const b = e.base, dx = v.x - b[i * 3], dy = v.y - b[i * 3 + 1], dz = v.z - b[i * 3 + 2], s = Math.hypot(dx, dy, dz), z = s > 0.5 ? 0.5 / s : 1; a.setXYZ(i, b[i * 3] + dx * z, b[i * 3 + 1] + dy * z, b[i * 3 + 2] + dz * z);
      }
    }
    a.needsUpdate = true; e.m.geometry.computeVertexNormals();
  }
  desenhar(dt: number): void {
    this.camera.quadro(dt);
    if (this.pixel) this.pixel.desenhar(this.render, this.cena, this.camera.cam, this.porCima); else this.render.render(this.cena, this.camera.cam);
  }
}
