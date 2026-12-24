import * as T from 'three';
import type { Limite, Planta } from '../../sim/planta.ts';
import type { Evento } from '../../sim/tipos.ts';
import { Rng } from '../../sim/rng.ts';
import { Lote } from '../lote.ts';
import type { Particulas } from './particulas.ts';
import type { Apoio } from '../apoio.ts';

/** Quantas marcas ficam no chão. Passou disso, a mais velha dá lugar à nova, então o custo não cresce com a rodada. */
export const MAX_MARCAS = 220;
/** Dano a partir do qual uma pancada tira sangue. Soco comum e tranco não tiram. */
const DANO_MINIMO = 17;
const CORES = ['#d81b3a', '#b80f2e', '#ef3b52'], CHAO = ['#c5162f', '#ad1029', '#d42a40'].map((c) => new T.Color(c));

interface Marca { x: number; z: number; r: number; giro: number; achata: number; cor: T.Color; t: number; demora: number }

/**
 * Sangue de desenho animado: gotas facetadas no ar e manchas chapadas no chão.
 * Só lê os acontecimentos da rodada e tem sorteio próprio. Desligar esconde tudo; ligar de novo mostra as marcas que já existiam.
 */
export class Sangue {
  private _ligado = true;
  private marcas: Marca[] = [];
  private proxima = 0;
  private parado = false;
  private r = new Rng(0);
  private lote = new Lote(geoMancha(), new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAX_MARCAS, { cores: true, recebe: true });
  private o = new T.Object3D();
  private gotas: Particulas;
  readonly malha = this.lote.malha;
  /** Área onde pode haver marca, para nada aparecer do outro lado da parede. */
  private limite: Limite = { x0: -99, x1: 99, z0: -99, z1: 99 };
  private planta: Planta | null = null;
  situar(p: Planta): void { this.planta = p; this.limite = p.limite; }

  private apoio: Apoio;
  constructor(gotas: Particulas, apoio: Apoio) { this.gotas = gotas; this.apoio = apoio; }
  get ligado(): boolean { return this._ligado; }
  set ligado(v: boolean) { this._ligado = v; this.malha.visible = v; }
  get quantas(): number { return this.marcas.length; }
  limpar(): void { this.marcas = []; this.proxima = 0; this.parado = false; }

  /** Mesma pancada, mesma mancha: rever um trecho desenha o chão igual. calado não solta gotas no ar. */
  receber(e: Evento, calado = false): void {
    if (e.tipo !== 'ferido' && e.tipo !== 'morreu') return;
    this.r = new Rng(Math.round(e.t * 60) * 1009 + e.a);
    if (e.tipo === 'ferido' && e.forca! >= DANO_MINIMO) {
      const f = Math.min(1.5, e.forca! / 24);
      if (!calado) this.espirrar(e, 1.05, Math.round(5 + f * 5), 2.2 + f); this.respingar(e.x, e.z, 1 + Math.round(f * 2), 0.09 * f, 0.55);
    } else if (e.tipo === 'morreu') {
      if (!calado) this.espirrar(e, 0.8, 22, 3.6); this.respingar(e.x, e.z, 7, 0.12, 1.05);
      this.marcar(e.x, e.z, 0.5, 1.6); // a poça cresce devagar embaixo do corpo
    }
  }
  private espirrar(e: Evento, y: number, n: number, vel: number): void { if (this._ligado) this.gotas.soltar(e.x, this.apoio.altura(e.x, e.z) + y, e.z, { n, cores: CORES, vel, dur: 0.75, tam: 0.95 }); }
  private respingar(x: number, z: number, n: number, r: number, longe: number): void {
    for (let i = 0; i < n; i++) { const a = this.r.n() * 6.283, d = longe * (0.25 + this.r.n() * 0.75), mx = x + Math.cos(a) * d, mz = z + Math.sin(a) * d; if (!this.planta || this.planta.enxerga(x, z, mx, mz)) this.marcar(mx, mz, r * (0.6 + this.r.n() * 0.9), 0.12); }
  }
  private marcar(x: number, z: number, r: number, demora: number): void {
    const l = this.limite, folga = Math.min(r, 0.3), preso = (v: number, a: number, b: number) => Math.min(b - folga, Math.max(a + folga, v));
    const n = { x: preso(x, l.x0, l.x1), z: preso(z, l.z0, l.z1), r, giro: this.r.n() * 6.283, achata: 0.7 + this.r.n() * 0.3, cor: CHAO[Math.floor(this.r.n() * CHAO.length)], t: 0, demora };
    if (this.marcas.length < MAX_MARCAS) this.marcas.push(n); else { this.marcas[this.proxima] = n; this.proxima = (this.proxima + 1) % MAX_MARCAS; }
    this.parado = false;
  }

  atualizar(dt: number): void {
    if (this.parado || !this._ligado) { if (!this._ligado) for (const q of this.marcas) q.t += dt; return; }
    this.lote.limpar(); this.parado = true; // com todas do tamanho final, não há o que reenviar
    this.marcas.forEach((q, i) => {
      q.t += dt; const u = Math.min(1, q.t / q.demora);
      if (u < 1) this.parado = false;
      const r = q.r * (0.25 + 0.75 * (1 - (1 - u) ** 2));
      this.apoio.deitar(this.o, q.x, q.z, 0.009 + (i % 9) * 0.0008, q.giro); this.o.scale.set(r, 1, r * q.achata); this.o.updateMatrix();
      this.lote.por(this.o.matrix, q.cor);
    });
    this.lote.fechar();
  }
}

/** Mancha de contorno irregular, em leque. */
function geoMancha(): T.BufferGeometry {
  const raios = [1, 0.82, 1.06, 0.76, 0.95, 1.12, 0.8, 1.02, 0.86], n = raios.length, v = [0, 0, 0], idx: number[] = [];
  raios.forEach((r, i) => { const a = (i / n) * Math.PI * 2; v.push(Math.sin(a) * r, 0, Math.cos(a) * r); idx.push(0, 1 + i, 1 + ((i + 1) % n)); });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
