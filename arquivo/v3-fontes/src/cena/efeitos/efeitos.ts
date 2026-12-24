import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import type { Evento } from '../../sim/tipos.ts';
import { Almas } from './almas.ts';
import { Marcas } from './marcas.ts';
import { type Jato, Particulas } from './particulas.ts';
import { Sangue } from './sangue.ts';

const POEIRA = ['#e9d8b4', '#f7ecd2'], LASCAS = ['#f5f0e2', '#f3b92f', '#d9422f'], CACOS = ['#7a4318', '#a8642c', '#2f7d47', '#d8e8df'], CERVEJA = ['#f7c14a', '#fff6dd'];
const poeira = (n: number, vel: number): Jato => ({ n, cores: POEIRA, vel, dur: 0.6 });

/** Traduz os acontecimentos da simulação em impacto visual. Nada aqui volta para a simulação. */
export class Efeitos {
  readonly grupo = new T.Group();
  readonly marcas = new Marcas();
  /** Balanço da câmera, em metros. */
  tremor = 0;
  private particulas = new Particulas();
  readonly sangue = new Sangue(this.particulas);
  private almas = new Almas();
  private amassar: (id: number, forca: number) => void;

  constructor(amassar: (id: number, forca: number) => void) {
    this.amassar = amassar;
    this.grupo.add(this.particulas.malha, this.marcas.grupo, this.sangue.malha, this.almas.malha);
  }
  limpar(): void { this.particulas.limpar(); this.marcas.limpar(); this.sangue.limpar(); this.almas.limpar(); this.tremor = 0; }
  private tremer(f: number): void { this.tremor = Math.max(this.tremor, f); }

  receber(e: Evento): void {
    const { particulas: p, marcas } = this, forca = e.forca ?? 1;
    this.sangue.receber(e);
    switch (e.tipo) {
      case 'golpe': this.amassar(e.b, forca); marcas.estourar(e.x, e.y, e.z, 0.55 + forca * 0.6); p.soltar(e.x, e.y, e.z, { n: 4, cores: ['#fff', '#ffd23f'], vel: 2.6, dur: 0.4, tam: 0.7 }); this.tremer(forca * 0.045); break;
      case 'impacto':
        this.amassar(e.b, 1.2); marcas.estourar(e.x, e.y, e.z, 1.35); this.tremer(0.1);
        if (e.objeto === 'cadeira') p.soltar(e.x, e.y, e.z, { n: 9, cores: LASCAS, vel: 3.2, dur: 9, tam: 0.8, pousa: true }); break;
      case 'bloqueou': this.amassar(e.a, 0.5); marcas.estourar(e.x, e.y, e.z, 0.9); p.soltar(e.x, e.y, e.z, { n: 10, cores: LASCAS, vel: 3, dur: 9, tam: 0.7, pousa: true }); this.tremer(0.06); break;
      case 'bateu': this.amassar(e.a, Math.min(1.3, forca / 3.5)); marcas.estourar(e.x, e.y, e.z, 0.8); p.soltar(e.x, e.y, e.z, poeira(8, 2)); this.tremer(0.07); break;
      case 'trombada': this.amassar(e.b, Math.min(1, forca / 4)); p.soltar(e.x, 0.7, e.z, poeira(5, 1.8)); break;
      case 'jogou': p.soltar(e.x, 0.1, e.z, poeira(8, 1.6)); break;
      case 'aterrissou': p.soltar(e.x, Math.max(0.05, e.y), e.z, poeira(6, 1.5)); if (e.objeto === 'cadeira') marcas.onda(e.x, e.z, 0.7); break;
      case 'quebrou': p.soltar(e.x, e.y, e.z, { n: 12, cores: CACOS, vel: 2.6, dur: 26, tam: 0.75, pousa: true }); p.soltar(e.x, e.y, e.z, { n: 9, cores: CERVEJA, vel: 2.8, dur: 0.7, tam: 0.75 }); break;
      case 'mesa-virou': marcas.onda(e.x, e.z, 1.5); p.soltar(e.x, 0.3, e.z, poeira(16, 2.6)); this.tremer(0.12); break;
      case 'escorregou': p.soltar(e.x, 0.05, e.z, { n: 10, cores: CERVEJA, vel: 2.4, dur: 0.6, tam: 0.7 }); break;
      case 'tropecou': p.soltar(e.x, 0.05, e.z, poeira(6, 1.6)); break;
      case 'caiu': this.amassar(e.a, 0.6); marcas.onda(e.x, e.z, 0.9); p.soltar(e.x, 0.1, e.z, poeira(7, 1.6)); break;
      case 'desmaiou': marcas.onda(e.x, e.z, 1.3); this.tremer(0.09); break;
      case 'morreu': this.amassar(e.a, 1.2); marcas.onda(e.x, e.z, 1.7); this.almas.soltar(e.x, e.z); this.tremer(0.13); break;
    }
  }

  atualizar(m: Mundo, k: number, dt: number): void {
    this.tremor = Math.max(0, this.tremor - dt * 0.35);
    this.particulas.atualizar(dt); this.sangue.atualizar(dt); this.almas.atualizar(dt);
    this.marcas.atualizar(m, k, dt);
  }
}
