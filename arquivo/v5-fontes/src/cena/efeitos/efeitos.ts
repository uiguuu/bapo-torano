import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import type { Evento } from '../../sim/tipos.ts';
import type { Planta } from '../../sim/planta.ts';
import { Apoio } from '../apoio.ts';
import { Almas } from './almas.ts';
import { Marcas } from './marcas.ts';
import { type Jato, Particulas } from './particulas.ts';
import { Sangue } from './sangue.ts';

const POEIRA = ['#e9d8b4', '#f7ecd2'], LASCAS = ['#f5f0e2', '#f3b92f', '#d9422f'], CACOS = ['#7a4318', '#a8642c', '#2f7d47', '#d8e8df'], CERVEJA = ['#f7c14a', '#fff6dd'];
const VIDRO = ['#dff6f2', '#bfe6e3', '#ffffff'], FOGO = ['#ffd23f', '#ff8a1f', '#f4511e', '#fff3c4'], FUMACA = ['#5b4a45', '#7d6a62', '#a39086'], GAS = ['#ffffff', '#e4f1f4'], AGUA = ['#cfeeff', '#8fd0f0', '#ffffff'], LATARIA = ['#3f6fc0', '#d8dde2', '#bfe3ea', '#26262c'];
const poeira = (n: number, vel: number): Jato => ({ n, cores: POEIRA, vel, dur: 0.6 });

/** Traduz os acontecimentos da simulação em impacto visual. Nada aqui volta para a simulação. */
export class Efeitos {
  readonly grupo = new T.Group();
  private apoio = new Apoio();
  readonly marcas = new Marcas(this.apoio);
  /** Balanço da câmera, em metros. */
  tremor = 0;
  private particulas = new Particulas();
  readonly sangue = new Sangue(this.particulas, this.apoio);
  private almas = new Almas();
  private tGas = 0;
  private amassar: (id: number, forca: number) => void;

  constructor(amassar: (id: number, forca: number) => void) {
    this.amassar = amassar; this.particulas.chao = this.apoio.altura;
    this.grupo.add(this.particulas.malha, this.marcas.grupo, this.sangue.malha, this.almas.malha);
  }
  situar(p: Planta): void { this.apoio.situar(p); this.sangue.situar(p); }
  limpar(): void { this.particulas.limpar(); this.marcas.limpar(); this.sangue.limpar(); this.almas.limpar(); this.tremor = 0; }
  /** Reconstrói o que fica no chão num instante da rodada, sem repetir os estouros. */
  refazer(m: Mundo, eventos: readonly Evento[]): void {
    this.limpar();
    for (const e of eventos) { if (e.t > m.t + 1e-6) break; this.sangue.receber(e, true); if (e.tipo === 'vidro' && m.t - e.t < 35) this.estilhacar(m, e); }
    for (let i = 0; i < 30; i++) this.particulas.atualizar(1 / 20);
    this.sangue.atualizar(5); this.marcas.limpar(); this.tremor = 0;
  }
  private tremer(f: number): void { this.tremor = Math.max(this.tremor, f); }

  receber(e: Evento, m: Mundo): void {
    const { particulas: p, marcas } = this, forca = e.forca ?? 1, piso = this.apoio.altura(e.x, e.z);
    this.sangue.receber(e);
    switch (e.tipo) {
      case 'golpe': this.amassar(e.b, forca); marcas.estourar(e.x, e.y, e.z, 0.55 + forca * 0.6); p.soltar(e.x, e.y, e.z, { n: 4, cores: ['#fff', '#ffd23f'], vel: 2.6, dur: 0.4, tam: 0.7 }); this.tremer(forca * 0.045); break;
      case 'impacto':
        this.amassar(e.b, 1.2); marcas.estourar(e.x, e.y, e.z, 1.35); this.tremer(0.1);
        if (e.objeto === 'cadeira') p.soltar(e.x, e.y, e.z, { n: 9, cores: LASCAS, vel: 3.2, dur: 9, tam: 0.8, pousa: true }); break;
      case 'bloqueou': this.amassar(e.a, 0.5); marcas.estourar(e.x, e.y, e.z, 0.9); p.soltar(e.x, e.y, e.z, { n: 10, cores: LASCAS, vel: 3, dur: 9, tam: 0.7, pousa: true }); this.tremer(0.06); break;
      case 'bateu': this.amassar(e.a, Math.min(1.3, forca / 3.5)); marcas.estourar(e.x, e.y, e.z, 0.8); p.soltar(e.x, e.y, e.z, poeira(8, 2)); this.tremer(0.07); break;
      case 'trombada': this.amassar(e.b, Math.min(1, forca / 4)); p.soltar(e.x, piso + 0.7, e.z, poeira(5, 1.8)); break;
      case 'jogou': p.soltar(e.x, piso + 0.1, e.z, poeira(8, 1.6)); break;
      case 'aterrissou': p.soltar(e.x, Math.max(piso + 0.05, e.y), e.z, poeira(6, 1.5)); if (e.objeto === 'cadeira') marcas.onda(e.x, e.z, 0.7); break;
      case 'quebrou': p.soltar(e.x, e.y, e.z, { n: 12, cores: CACOS, vel: 2.6, dur: 26, tam: 0.75, pousa: true }); p.soltar(e.x, e.y, e.z, { n: 9, cores: CERVEJA, vel: 2.8, dur: 0.7, tam: 0.75 }); break;
      case 'mesa-virou': marcas.onda(e.x, e.z, 1.5); p.soltar(e.x, piso + 0.3, e.z, poeira(16, 2.6)); this.tremer(0.12); break;
      case 'escorregou': p.soltar(e.x, piso + 0.05, e.z, { n: 10, cores: CERVEJA, vel: 2.4, dur: 0.6, tam: 0.7 }); break;
      case 'tropecou': p.soltar(e.x, piso + 0.05, e.z, poeira(6, 1.6)); break;
      case 'caiu': this.amassar(e.a, 0.6); marcas.onda(e.x, e.z, 0.9); p.soltar(e.x, piso + 0.1, e.z, poeira(7, 1.6)); break;
      case 'desmaiou': marcas.onda(e.x, e.z, 1.3); this.tremer(0.09); break;
      case 'trincou': p.soltar(e.x, e.y, e.z, { n: 7, cores: VIDRO, vel: 1.6, dur: 0.5, tam: 0.6 }); break;
      case 'vidro': this.estilhacar(m, e); break;
      case 'vazou': p.soltar(e.x, piso + 0.6, e.z, { n: 12, cores: GAS, vel: 2.4, dur: 0.6, tam: 1.3 }); break;
      case 'explodiu':
        marcas.estourar(e.x, piso + 0.8, e.z, 5.2, 0.3); marcas.onda(e.x, e.z, forca, 0.5); this.tremer(0.34);
        p.soltar(e.x, piso + 0.6, e.z, { n: 60, cores: FOGO, vel: 6.5, dur: 0.75, tam: 3.4 }); p.soltar(e.x, piso + 0.7, e.z, { n: 46, cores: FUMACA, vel: 3.6, dur: 1.5, tam: 4.2 });
        p.soltar(e.x, piso + 0.5, e.z, { n: 14, cores: ['#3f7fd0', '#2f63c9', '#3a2a24'], vel: 5, dur: 24, tam: 1.3, pousa: true }); break;
      case 'caiu-no-carro': this.amassar(e.a, 1.3); marcas.estourar(e.x, e.y, e.z, 2); p.soltar(e.x, e.y, e.z, { n: 16, cores: LATARIA, vel: 3.2, dur: 20, tam: 1, pousa: true }); this.tremer(0.2); break;
      case 'queda-alta': this.amassar(e.a, 1.3); marcas.onda(e.x, e.z, 1.9); p.soltar(e.x, piso + 0.1, e.z, poeira(20, 2.8)); this.tremer(0.16); break;
      case 'degrau': this.amassar(e.a, 0.45); p.soltar(e.x, e.y, e.z, poeira(4, 1.3)); break;
      case 'rodas-empurrou': p.soltar(e.x, piso + 0.1, e.z, poeira(9, 1.9)); this.tremer(0.05); break;
      case 'rodas-atropelou': this.amassar(e.a, 1); marcas.estourar(e.x, e.y, e.z, 1.1); this.tremer(0.08); break;
      case 'rodas-bateu': case 'rodas-tombou': marcas.estourar(e.x, e.y, e.z, 0.8); p.soltar(e.x, piso + 0.2, e.z, { n: 9, cores: ['#c9d0d6', '#3b4048', '#c8362a'], vel: 2.4, dur: 12, tam: 0.7, pousa: true }); this.tremer(0.07); break;
      case 'tiro': marcas.estourar(e.x, e.y, e.z, 0.9, 0.12); p.soltar(e.x, e.y, e.z, { n: 10, cores: FUMACA, vel: 1.4, dur: 0.7, tam: 1.5 }); this.tremer(0.05); break;
      case 'tiro-parou': p.soltar(e.x, e.y, e.z, poeira(5, 1.6)); break;
      case 'tiro-acertou': this.amassar(e.a, 1.1); marcas.estourar(e.x, e.y, e.z, 1.1); this.tremer(0.07); break;
      case 'incendio': p.soltar(e.x, e.y, e.z, { n: 18, cores: FOGO, vel: 2.8, dur: 0.6, tam: 2 }); break;
      case 'queimou': p.soltar(e.x, e.y, e.z, { n: 5, cores: FOGO, vel: 1.8, dur: 0.45, tam: 1.1 }); break;
      case 'apagou': p.soltar(e.x, e.y, e.z, { n: 14, cores: GAS, vel: 2.4, dur: 1, tam: 2.4 }); break;
      case 'molhou': this.amassar(e.a, 0.25); p.soltar(e.x, e.y, e.z, { n: 8, cores: AGUA, vel: 2.4, dur: 0.5, tam: 1 }); break;
      case 'freou': p.soltar(e.x, piso + 0.1, e.z, poeira(8, 1.8)); break;
      case 'colidiu': marcas.estourar(e.x, e.y, e.z, 1 + forca * 0.25); p.soltar(e.x, e.y, e.z, { n: 10 + Math.round(forca * 4), cores: LATARIA, vel: 3.4, dur: 26, tam: 1.1, pousa: true }); this.tremer(Math.min(0.24, forca * 0.04)); break;
      case 'capotou': p.soltar(e.x, piso + 0.3, e.z, poeira(26, 3.2)); this.tremer(0.18); break;
      case 'atropelou': this.amassar(e.a, 1.3); marcas.estourar(e.x, e.y, e.z, 1.5); this.tremer(0.12); break;
      case 'morreu': this.amassar(e.a, 1.2); marcas.onda(e.x, e.z, 1.7); this.almas.soltar(e.x, piso, e.z); this.tremer(0.13); break;
    }
  }

  /** Cacos por toda a vidraça, mais fartos onde foi a pancada. Ficam no chão um bom tempo. */
  private estilhacar(m: Mundo, e: Evento): void {
    const v = m.planta.vidros[e.obj!], y = v.base ?? 0, n = Math.max(4, Math.round((v.x1 - v.x0 + v.z1 - v.z0) * 4));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; this.particulas.soltar(v.x0 + (v.x1 - v.x0) * u, y + 0.4 + Math.random(), v.z0 + (v.z1 - v.z0) * u, { n: 4, cores: VIDRO, vel: 1.9, dur: 40, tam: 1.05, pousa: true }); }
    this.particulas.soltar(e.x, e.y, e.z, { n: 26, cores: VIDRO, vel: 4.2, dur: 40, tam: 1.2, pousa: true });
    this.marcas.estourar(e.x, e.y, e.z, 1.7); this.tremer(0.1);
  }

  /** Carro batido pega fogo antes de estourar e solta fumaça por um tempo depois. */
  private fumegar(m: Mundo): void {
    for (const c of m.carros) this.fumaca(c);
    for (const c of m.chamas) if (Math.random() < 0.25 + c.forca * 0.5) this.particulas.soltar(c.x, c.y + 0.9, c.z, { n: 1, cores: FUMACA, vel: 2.6, dur: 1.3, tam: 2.6 });
    for (const j of m.brigada?.jatos ?? []) if (j.ligado) { const q = m.pessoas[j.quem], x = q.x + Math.sin(j.dir) * j.alcance, z = q.z + Math.cos(j.dir) * j.alcance; this.particulas.soltar(x, this.apoio.altura(x, z) + 0.1, z, { n: 5, cores: AGUA, vel: 2.6, dur: 0.45, tam: 1.1 }); }
  }
  private fumaca(c: Mundo['carros'][number]): void {
    if (c.estado === 'parado' && c.tEstoura < Infinity) { this.particulas.soltar(c.x, c.y + 1, c.z, { n: 3, cores: FUMACA, vel: 2.6, dur: 0.9, tam: 3 }); this.particulas.soltar(c.x, c.y + 0.9, c.z, { n: 2, cores: FOGO, vel: 2, dur: 0.4, tam: 2.4 }); }
    else if (c.estado === 'queimado' && Math.random() < 0.25) this.particulas.soltar(c.x, c.y + 1, c.z, { n: 1, cores: FUMACA, vel: 1.9, dur: 1.4, tam: 2.6 });
  }

  atualizar(m: Mundo, k: number, dt: number): void {
    this.tGas += dt;
    if (this.tGas > 0.07) { this.tGas = 0; for (const b of m.botijoes) if (b.estado === 'vazando') this.particulas.soltar(b.x, b.y + 0.7, b.z, { n: 3, cores: GAS, vel: 2.2, dur: 0.45, tam: 1.4 }); this.fumegar(m); }
    this.tremor = Math.max(0, this.tremor - dt * 0.35);
    this.particulas.atualizar(dt); this.sangue.atualizar(dt); this.almas.atualizar(dt);
    this.marcas.atualizar(m, k, dt);
  }
}
