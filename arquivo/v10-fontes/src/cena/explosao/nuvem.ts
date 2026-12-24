import * as T from 'three';
import { Lote } from '../lote.ts';
import { Molde } from '../malha.ts';
import { marcarDono } from '../pixel/pixel.ts';
import { type Receita, TEMPO, TETO } from './receitas.ts';

interface Bolota { t: number; dur: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; longe: number; r: number; sobe: number; giro: number; rampa: readonly T.Color[]; /** Quanto da rampa já passou ao nascer. A borda nasce mais fria que o miolo. */ frio: number }

const abrir = (u: number) => 1 - (1 - Math.min(1, u)) ** 3, DONO = 40000;
const COR = new T.Color();

/** Bola de poucas faces, clara em cima e na cor baixo por baixo. Dá volume a quem não recebe luz, como o fogo. */
function bola(baixo: readonly [number, number, number]): T.BufferGeometry {
  const g = new Molde().por(new T.IcosahedronGeometry(1, 1), '#ffffff').geometria(), p = g.getAttribute('position'), c = g.getAttribute('color') as T.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, v = Math.min(1, Math.max(0, y * 0.75 + 0.6)), [r, gg, b] = baixo.map((x) => x + (1 - x) * v); for (let j = i; j < i + 3; j++) c.setXYZ(j, r, gg, b); }
  return g;
}

/** O corpo da explosão: bolotas de fogo que abrem juntas e esfriam até virar carvão, e rolos de fumaça que sobem, incham e se desmancham. Nada é transparente, então o estouro tem contorno e volume nos dois estilos. */
export class Nuvem {
  readonly grupo = new T.Group();
  private fogo = new Lote(bola([1, 0.6, 0.3]), new T.MeshBasicMaterial({ vertexColors: true }), TETO.bolotas, { cores: true, recebe: true });
  private fumo = new Lote(bola([0.74, 0.74, 0.8]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), TETO.rolos, { cores: true, recebe: true });
  private bolotas: Bolota[] = []; private rolos: Bolota[] = [];
  private o = new T.Object3D();

  constructor() { marcarDono(this.fogo.malha, DONO, 1e6); marcarDono(this.fumo.malha, DONO + 1, 1e6); this.grupo.add(this.fogo.malha, this.fumo.malha); }
  limpar(): void { this.bolotas = []; this.rolos = []; }
  get quantas(): number { return this.bolotas.length + this.rolos.length; }

  estourar(x: number, y: number, z: number, r: Receita): void {
    const rampa = r.rampa.map((c) => new T.Color(c)), fuligem = r.fuligem.map((c) => new T.Color(c)), sorte = Math.random;
    // Miolo branco, maior que tudo no primeiro instante e o primeiro a sumir.
    this.bolotas.push({ t: 0, dur: TEMPO.miolo, x, y: y + r.meio, z, dx: 0, dy: 0, dz: 0, longe: 0, r: r.raio * 0.72, sobe: 0, giro: sorte() * 6, rampa: [rampa[0], rampa[0], rampa[1]], frio: 0 });
    for (let i = 0; i < r.fogo; i++) {
      const a = i * 2.4 + sorte() * 0.5, alto = (i + 0.5) / r.fogo, fora = Math.sqrt(1 - alto * alto);
      this.bolotas.push({ t: -sorte() * 0.03, dur: r.duraFogo * (0.65 + sorte() * 0.5), x, y: y + r.meio * 0.5, z, dx: Math.cos(a) * fora, dy: alto, dz: Math.sin(a) * fora, longe: r.raio * (0.5 + sorte() * 0.24), r: r.raio * (0.24 + sorte() * 0.17), sobe: 0.5 + sorte() * 0.7, giro: sorte() * 6, rampa, frio: 0.08 + (i % 3) * 0.13 + fora * 0.08 });
    }
    for (let i = 0; i < r.fumaca; i++) {
      const a = i * 2.4 + sorte(), topo = i % 3 !== 0, fora = topo ? 0.2 + sorte() * 0.55 : 0.75 + sorte() * 0.35; // dois terços fazem a coluna, o resto o rodapé
      this.rolos.push({ t: -TEMPO.fumacaEntra - sorte() * 0.16, dur: r.duraFumaca * (0.6 + sorte() * 0.45), x, y: y + (topo ? r.meio : 0.3), z, dx: Math.cos(a), dy: 0, dz: Math.sin(a), longe: r.raio * fora, r: r.raio * (topo ? 0.26 + sorte() * 0.2 : 0.17 + sorte() * 0.1), sobe: topo ? r.sobe * (0.45 + sorte() * 0.6) : 0.5, giro: sorte() * 6, rampa: fuligem, frio: 0 });
    }
    if (this.bolotas.length > TETO.bolotas) this.bolotas.splice(0, this.bolotas.length - TETO.bolotas); if (this.rolos.length > TETO.rolos) this.rolos.splice(0, this.rolos.length - TETO.rolos);
  }

  atualizar(dt: number): void {
    this.fogo.limpar(); this.fumo.limpar(); const vive = (b: Bolota) => (b.t += dt) < b.dur;
    this.bolotas = this.bolotas.filter(vive); this.rolos = this.rolos.filter(vive);
    for (const b of this.bolotas) if (b.t >= 0) { const u = b.t / b.dur; this.por(this.fogo, b, abrir(b.t / TEMPO.abre), b.sobe * b.t, (0.35 + 0.65 * abrir(b.t / TEMPO.abre)) * encolher(u, 0.42)); }
    for (const b of this.rolos) if (b.t >= 0) { const u = b.t / b.dur; this.por(this.fumo, b, 0.45 + 0.55 * abrir(b.t / 0.5), b.sobe * abrir(u * 0.85), (0.3 + 0.7 * abrir(b.t / 0.35)) * encolher(u, 0.5)); }
    this.fogo.fechar(); this.fumo.fechar();
  }
  private por(l: Lote, b: Bolota, abre: number, sobe: number, s: number): void {
    const f = Math.min(0.999, b.frio + (b.t / b.dur) * (1 - b.frio)) * (b.rampa.length - 1), i = Math.min(b.rampa.length - 2, Math.floor(f));
    this.o.position.set(b.x + b.dx * b.longe * abre, b.y + b.dy * b.longe * abre + sobe, b.z + b.dz * b.longe * abre); this.o.rotation.set(b.giro, b.giro * 1.7 + b.t * 1.2, 0); this.o.scale.setScalar(b.r * s); this.o.updateMatrix();
    l.por(this.o.matrix, COR.copy(b.rampa[i]).lerp(b.rampa[i + 1], f - i));
  }
}
/** Fica inteiro até a fração de e depois murcha até sumir. */
const encolher = (u: number, de: number) => (u < de ? 1 : Math.max(0, 1 - ((u - de) / (1 - de)) ** 1.6));
