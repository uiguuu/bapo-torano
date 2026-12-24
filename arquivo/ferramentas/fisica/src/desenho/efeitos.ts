import * as T from 'three';
import { Lote } from '../do-jogo/cena/lote.ts';
import type { Mundo } from '../fisica/mundo.ts';
import type { Evento } from '../fisica/tipos.ts';

interface Grao { tipo: 'pedra' | 'nuvem' | 'faisca' | 'fogo'; p: T.Vector3; v: T.Vector3; t: number; dura: number; r: number; cor: T.Color; gira: number; cai: number; ate?: T.Color }
const M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), E = new T.Euler(), COR = new T.Color(), CIMA = new T.Vector3(0, 1, 0), VENTO = new T.Vector3();
/** Aparência não precisa de sorteio com semente: nada daqui volta para a simulação. */
const s = () => Math.random() * 2 - 1;
const TETO = 700;
/** Uma chama: clara no pé, vermelha na ponta. As cores vão nos vértices, então cada uma é uma cópia só. */
function labareda(): T.BufferGeometry {
  const g = new T.LatheGeometry([[0.01, 0], [0.34, 0.1], [0.5, 0.3], [0.3, 0.62], [0.001, 1]].map(([x, y]) => new T.Vector2(x, y)), 5).toNonIndexed(), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), t = [new T.Color('#fff2b0'), new T.Color('#ffc23d'), new T.Color('#ff7d22'), new T.Color('#e2411a')];
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = y < 0.12 ? 0 : y < 0.3 ? 1 : y < 0.55 ? 2 : 3; for (let j = 0; j < 3; j++) t[k].toArray(c, (i + j) * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}

/** Poeira, faíscas, fogo e fumaça de papel. Tudo em quatro lotes e com teto de quantidade. */
export class Efeitos {
  readonly grupo = new T.Group();
  private graos: Grao[] = [];
  private ondas: { m: T.Mesh; t: number }[] = [];
  private nuvem = new Lote(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ flatShading: true, emissive: '#4a443e' }), TETO, { cores: true });
  private pedra = new Lote(new T.TetrahedronGeometry(1), new T.MeshLambertMaterial({ flatShading: true }), TETO, { cores: true });
  private luz = new Lote(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial(), TETO, { cores: true });
  private bola = new Lote(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), TETO, { cores: true });
  private chama = new Lote(labareda(), new T.MeshBasicMaterial({ vertexColors: true }), 420);
  private cinza = new Lote(new T.CylinderGeometry(1, 1, 0.012, 9), new T.MeshLambertMaterial({ color: '#4d4340' }), 160, { recebe: true });
  private montes: T.Vector4[] = [];
  private relogio = 0;
  constructor() { for (const l of [this.nuvem, this.pedra, this.luz, this.bola, this.chama, this.cinza]) this.grupo.add(l.malha); }
  get quantos(): number { return this.graos.length; }
  limpar(): void { this.graos = []; this.montes = []; for (const o of this.ondas) this.grupo.remove(o.m); this.ondas = []; }
  private por(g: Omit<Grao, 't' | 'gira'>): void { if (this.graos.length < TETO) this.graos.push({ ...g, t: 0, gira: s() * 9 }); }

  receber(e: Evento): void {
    const p = new T.Vector3(e.p.x, e.p.y, e.p.z), f = e.forca;
    if (e.tipo === 'batida') for (let i = 0; i < Math.min(9, 2 + f); i++) this.por({ tipo: 'faisca', p: p.clone(), v: new T.Vector3(s(), s() * 0.6 + 0.6, s()).multiplyScalar(1 + f * 0.28), dura: 0.28 + Math.random() * 0.2, r: 0.05 + f * 0.006, cor: new T.Color(i % 2 ? '#ffe28a' : '#ffffff'), cai: 4 });
    else if (e.tipo === 'poeira' || e.tipo === 'cinza') {
      const cor = new T.Color(e.tipo === 'cinza' ? '#4a4340' : e.cor ?? '#d9c7a6'), n = Math.min(9, 3 + f);
      for (let i = 0; i < n; i++) this.por({ tipo: 'nuvem', p: p.clone().add(new T.Vector3(s(), s(), s()).multiplyScalar(0.22)), v: new T.Vector3(s(), 0.5 + Math.random() * 0.6, s()).multiplyScalar(0.7), dura: 0.6 + Math.random() * 0.6, r: 0.05 + Math.random() * 0.08, cor: cor.clone().lerp(new T.Color('#fff4dc'), 0.35 * Math.random() + 0.5), cai: -0.3 });
      if (e.tipo === 'cinza' && this.montes.length < 160) this.montes.push(new T.Vector4(p.x, 0.012 + Math.random() * 0.008, p.z, 0.16 + f * 0.1));
      if (e.tipo === 'poeira') for (let i = 0; i < n; i++) this.por({ tipo: 'pedra', p: p.clone(), v: new T.Vector3(s(), 0.6 + Math.random(), s()).multiplyScalar(1 + f * 0.22), dura: 0.5 + Math.random() * 0.5, r: 0.03 + Math.random() * 0.035, cor, cai: 9 });
    } else if (e.tipo === 'cacos') for (let i = 0; i < 26; i++) this.por({ tipo: 'pedra', p: p.clone().add(new T.Vector3(s(), s(), s()).multiplyScalar(0.3)), v: new T.Vector3(s(), 0.3 + Math.random(), s()).multiplyScalar(1.4 + f * 0.3), dura: 0.5 + Math.random() * 0.6, r: 0.025 + Math.random() * 0.03, cor: new T.Color(i % 3 ? '#dff4f7' : '#ffffff'), cai: 9 });
    else {
      for (let i = 0; i < 46; i++) { const d = new T.Vector3(s(), s() * 0.7 + 0.35, s()).normalize(); this.por({ tipo: 'fogo', p: p.clone().addScaledVector(d, 0.2), v: d.multiplyScalar(2 + Math.random() * 5.5), dura: 0.35 + Math.random() * 0.45, r: 0.28 + Math.random() * 0.42, cor: new T.Color(i % 3 ? '#fff3c0' : '#ffd45e'), ate: new T.Color('#e2491f'), cai: -1 }); }
      for (let i = 0; i < 16; i++) this.por({ tipo: 'nuvem', p: p.clone().add(new T.Vector3(s(), Math.random(), s()).multiplyScalar(1.1)), v: new T.Vector3(s() * 1.1, 1 + Math.random() * 1.6, s() * 1.1), dura: 0.9 + Math.random() * 1.2, r: 0.14 + Math.random() * 0.26, cor: new T.Color(i % 2 ? '#b9ada2' : '#d3c8bb'), cai: -0.4 });
      const o = new T.Mesh(new T.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff3d0', transparent: true, depthWrite: false })); o.position.copy(p).setY(p.y + 0.05); this.grupo.add(o); this.ondas.push({ m: o, t: 0 });
    }
  }
  /** dt é tempo de cena: pausa e câmera lenta valem aqui também. */
  atualizar(m: Mundo, dt: number): void {
    this.relogio += dt; const t = this.relogio, lotes = [this.nuvem, this.pedra, this.luz, this.bola, this.chama, this.cinza]; for (const l of lotes) l.limpar();
    VENTO.set(m.fogo.vento.x, 0, m.fogo.vento.z);
    for (const c of this.montes) this.cinza.por(M.compose(P.set(c.x, c.y, c.z), Q.identity(), S.set(c.w, 1, c.w)));
    let i = 0; const acesos = m.fogo.acesos, ritmo = Math.min(3, 26 / (acesos || 1));
    for (const b of m.fogo.brasas) {
      if (!b.ardendo) continue; i++;
      const p = m.fogo.chama(b), nasce = Math.min(1, (m.passo - b.acendeu) / 45), morre = Math.min(1, (1 - b.gasto) * 3.2), forca = nasce * morre * (b.material === 'gas' ? 0.6 : 1), n = 2 + Math.round(b.tamanho * 5);
      for (let k = 0; k < n; k++) {
        const a = k * 2.4 + i * 1.7, r = b.tamanho * 0.85 * Math.sqrt((k + 0.3) / n), pulo = 0.72 + 0.28 * Math.sin(t * (11 + k) + i * 3 + k * 5), alto = (0.42 + b.tamanho * 0.95) * pulo * forca * (1.1 - 0.5 * (k / n));
        P.set(p.x + Math.cos(a) * r, p.y - b.tamanho * 0.35, p.z + Math.sin(a) * r); E.set(Math.sin(t * 7 + k) * 0.12 + VENTO.z * 0.45, 0, Math.cos(t * 6 + k) * 0.12 - VENTO.x * 0.45);
        this.chama.por(M.compose(P, Q.setFromEuler(E), S.set(alto * 0.62, alto, alto * 0.62)));
      }
      if (Math.random() < dt * ritmo * forca) this.por({ tipo: 'nuvem', p: new T.Vector3(p.x + s() * b.tamanho * 0.5, p.y + 0.5 + b.tamanho, p.z + s() * b.tamanho * 0.5), v: new T.Vector3(VENTO.x * 0.9 + s() * 0.12, 0.9 + Math.random() * 0.5, VENTO.z * 0.9 + s() * 0.12), dura: 1.3 + Math.random() * 0.9, r: 0.09 + Math.random() * 0.12, cor: new T.Color(Math.random() < 0.5 ? '#a0948b' : '#bfb3a8'), cai: -0.15 });
      if (Math.random() < dt * ritmo * forca) this.por({ tipo: 'faisca', p: new T.Vector3(p.x, p.y + 0.4, p.z), v: new T.Vector3(s() * 0.5 + VENTO.x, 1.6 + Math.random(), s() * 0.5 + VENTO.z), dura: 0.7 + Math.random() * 0.5, r: 0.022, cor: new T.Color('#ffc23d'), cai: -0.5 });
    }
    this.graos = this.graos.filter((g) => (g.t += dt) < g.dura);
    for (const g of this.graos) {
      g.v.y -= g.cai * dt; g.v.multiplyScalar(Math.exp(-(g.tipo === 'fogo' ? 4.5 : g.tipo === 'nuvem' ? 0.9 : 0.4) * dt)); g.p.addScaledVector(g.v, dt); const k = g.t / g.dura;
      if (g.tipo === 'pedra' && g.p.y < 0.03 && g.v.y < 0) { g.p.y = 0.03; g.v.multiplyScalar(0.4); g.v.y = Math.abs(g.v.y); }
      const r = g.r * (g.tipo === 'nuvem' ? Math.min(1, k * 6) * (1 + k * 1.1) * Math.min(1, (1 - k) * 2.6) : g.tipo === 'fogo' ? Math.min(1, k * 9 + 0.3) * (1 - k) ** 0.6 : 1 - k * k);
      COR.copy(g.cor); if (g.ate) COR.lerp(g.ate, Math.min(1, k * 1.3));
      M.compose(g.p, Q.setFromAxisAngle(CIMA, g.gira * g.t + g.gira), S.setScalar(Math.max(0.001, r)));
      (g.tipo === 'nuvem' ? this.nuvem : g.tipo === 'pedra' ? this.pedra : g.tipo === 'fogo' ? this.bola : this.luz).por(M, COR);
    }
    for (const l of lotes) l.fechar();
    this.ondas = this.ondas.filter((o) => { o.t += dt; const k = o.t / 0.45; o.m.scale.setScalar(0.5 + 4 * Math.sqrt(Math.min(1, k))); (o.m.material as T.MeshBasicMaterial).opacity = Math.max(0, 0.75 * (1 - k)); if (k < 1) return true; this.grupo.remove(o.m); o.m.geometry.dispose(); (o.m.material as T.Material).dispose(); return false; });
  }
}
