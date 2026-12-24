import * as T from 'three';
import { PEDESTRE } from '../modelo/limites.ts';
import type { Passo } from '../analise/trajeto.ts';
import { malha, Molde } from './molde.ts';

/** Bapinho low poly para testar os caminhos. Mesmas proporções e cores do boneco do jogo, com menos detalhe. */
const COR = { pelucia: '#ee52a2', bochecha: '#c01560', bordado: '#14151b' }, ESCALA = PEDESTRE.altura / 1.55;
const CAB = { x: 0.452, y: 0.406, z: 0.385, curva: 2.25 }, pot = (v: number, e: number) => Math.abs(v) ** e;
const frente = (x: number, y: number) => CAB.z * Math.max(0, 1 - pot(x / CAB.x, CAB.curva) - pot(y / CAB.y, CAB.curva)) ** (1 / CAB.curva);

let pecas: { corpo: T.BufferGeometry; braco: T.BufferGeometry; perna: T.BufferGeometry } | null = null;
function criarPecas() {
  const cab = new T.IcosahedronGeometry(1, 2), p = cab.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], s = (pot(x, CAB.curva) + pot(y, CAB.curva) + pot(z, CAB.curva)) ** (-1 / CAB.curva); p.setXYZ(i, x * s * CAB.x, y * s * CAB.y, z * s * CAB.z); }
  cab.computeVertexNormals();
  const m = new Molde().por(cab, COR.pelucia, 0, 1.144, 0).tubo(COR.pelucia, 0.2, 0.235, 0.5, 0, 0.55, 0, 0, 0, 0, 8);
  for (const l of [-1, 1]) m.macia(COR.bordado, 0.112, 0.264, 0.05, 0.02, l * 0.178, 1.151, frente(0.178, 0)).macia(COR.bochecha, 0.15, 0.1, 0.04, 0.02, l * 0.25, 1.0, frente(0.25, -0.144) - 0.005, 0, l * 0.5);
  m.macia(COR.bordado, 0.2, 0.07, 0.04, 0.02, 0, 0.944, frente(0, -0.2));
  return {
    corpo: m.geometria(),
    braco: new Molde().tubo(COR.pelucia, 0.06, 0.105, 0.4, 0, -0.2, 0, 0, 0, 0, 7).bola(COR.pelucia, 0.115, 0, -0.38, 0, 1, 1, 0.7).geometria(),
    perna: new Molde().tubo(COR.pelucia, 0.08, 0.09, 0.26, 0, -0.12, 0, 0, 0, 0, 7).macia(COR.pelucia, 0.22, 0.13, 0.32, 0.05, 0, -0.27, 0.05).geometria(),
  };
}

export class Bapinho {
  readonly grupo = new T.Group();
  private membros: T.Mesh[] = [];
  private pontos: readonly Passo[] = []; private acumulado: number[] = [];
  constructor() {
    pecas ??= criarPecas();
    const g = new T.Group(); g.scale.setScalar(ESCALA); g.add(malha(pecas.corpo));
    for (const [geo, x, y] of [[pecas.braco, 0.235, 0.735], [pecas.braco, -0.235, 0.735], [pecas.perna, 0.107, 0.335], [pecas.perna, -0.107, 0.335]] as const) { const m = malha(geo); m.position.set(x, y, 0); m.rotation.z = geo === pecas.braco ? Math.sign(x) * 0.3 : 0; this.membros.push(m); g.add(m); }
    this.grupo.add(g);
  }
  seguir(pontos: readonly Passo[]): void { this.pontos = pontos; let s = 0; this.acumulado = pontos.map((p, i) => (s += i ? Math.hypot(p.x - pontos[i - 1].x, p.z - pontos[i - 1].z, (p.y ?? 0) - (pontos[i - 1].y ?? 0)) : 0)); }
  /** Põe o boneco onde ele estaria depois de t segundos. Chegando, espera um pouco e recomeça. */
  quadro(t: number, chao: (x: number, z: number) => number): void {
    const total = this.acumulado.at(-1) ?? 0; this.grupo.visible = this.pontos.length > 0; if (!this.pontos.length) return;
    const ciclo = total / PEDESTRE.passo + 1.5, d = Math.min(total, (t % ciclo) * PEDESTRE.passo), anda = d > 0 && d < total;
    let i = 1; while (i < this.acumulado.length - 1 && this.acumulado[i] < d) i++;
    const a = this.pontos[i - 1], b = this.pontos[i] ?? a, trecho = (this.acumulado[i] ?? 0) - this.acumulado[i - 1], k = trecho > 0 ? (d - this.acumulado[i - 1]) / trecho : 0;
    const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, passo = anda ? Math.sin(d * 5.2) * 0.65 : 0;
    this.grupo.position.set(x, (a.y !== undefined && b.y !== undefined ? a.y + (b.y - a.y) * k : chao(x, z)) + (anda ? Math.abs(Math.cos(d * 5.2)) * 0.03 : 0), z);
    if (trecho > 0 && Math.hypot(b.x - a.x, b.z - a.z) > 0.02) this.grupo.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    this.membros.forEach((m, n) => { m.rotation.x = passo * (n === 0 || n === 3 ? 1 : -1); });
  }
}
