import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import type { Acao, Evento } from '../../sim/tipos.ts';
import type { Planta } from '../../sim/planta.ts';
import { Apoio } from '../apoio.ts';
import { DESENHOS } from '../objetos.ts';
import { Explosao } from '../explosao/explosao.ts';
import { Almas } from './almas.ts';
import { type Lugares, Marcas } from './marcas.ts';
import { type Jato, Particulas } from './particulas.ts';
import { pancada } from './pancada.ts';
import { Sangue } from './sangue.ts';

const POEIRA = ['#e9d8b4', '#f7ecd2'], LASCAS = ['#f5f0e2', '#f3b92f', '#d9422f'], CACOS = ['#7a4318', '#a8642c', '#2f7d47', '#d8e8df'],
  CERVEJA = ['#f7c14a', '#fff6dd'];
const VIDRO = ['#dff6f2', '#bfe6e3', '#ffffff'], FOGO = ['#ffd23f', '#ff8a1f', '#f4511e', '#fff3c4'], FUMACA = ['#5b4a45', '#7d6a62', '#a39086'],
  GAS = ['#ffffff', '#e4f1f4'], AGUA = ['#cfeeff', '#8fd0f0', '#ffffff'], LATARIA = ['#3f6fc0', '#d8dde2', '#bfe3ea', '#26262c'];
const poeira = (n: number, vel: number): Jato => ({ n, cores: POEIRA, vel, dur: 0.6 });

/** Traduz os acontecimentos da simulação em impacto visual. Nada aqui volta para a simulação. */
export class Efeitos {
  readonly grupo = new T.Group();
  private apoio = new Apoio();
  readonly marcas = new Marcas(this.apoio);
  /** Acontecimento raro e grande, de 0 a 1. Quem recebe decide se a câmera sente. Golpe, tiro e queda não avisam: a reação deles é no próprio corpo. */
  impacto: (forca: number, x: number, y: number, z: number) => void = () => {};
  private particulas = new Particulas();
  readonly sangue = new Sangue(this.particulas, this.apoio);
  readonly explosao = new Explosao(this.apoio, this.particulas);
  private almas = new Almas();
  private tGas = 0;
  private amassar: (id: number, forca: number, golpe?: Acao) => void;

  constructor(amassar: (id: number, forca: number, golpe?: Acao) => void) {
    this.amassar = amassar; this.particulas.chao = this.apoio.altura;
    this.grupo.add(this.particulas.malha, this.marcas.grupo, this.sangue.malha, this.almas.malha, this.explosao.grupo);
  }
  situar(p: Planta): void { this.apoio.situar(p); this.sangue.situar(p); }
  limpar(): void { this.particulas.limpar(); this.marcas.limpar(); this.sangue.limpar(); this.almas.limpar(); this.explosao.limpar(); this.lados = []; }
  /** Reconstrói o que fica no chão num instante da rodada, sem repetir os estouros. */
  refazer(m: Mundo, eventos: readonly Evento[]): void {
    this.limpar();
    for (const e of eventos) {
      if (e.t > m.t + 1e-6) break; this.sangue.receber(e, true); if (e.tipo === 'vidro' && m.t - e.t < 35) this.estilhacar(m, e);
      if (e.tipo === 'explodiu') this.explosao.receber(e, true);
    }
    for (let i = 0; i < 30; i++) this.particulas.atualizar(1 / 20);
    this.sangue.atualizar(5); this.marcas.limpar();
  }
  /** Avisa o som, com a força, quando um lado do carro que capota bate no chão. */
  aoBater: (x: number, z: number, forca: number) => void = () => {};
  private lados: number[] = [];
  /** Cada quarto de volta é uma pancada de tonelada: poeira para os dois lados, lataria e, na primeira, um tranco leve na câmera. A última é a maior. */
  private capotar(m: Mundo): void {
    m.carros.forEach((c, i) => {
      const lado = Math.round(c.tomb / (Math.PI / 2)), antes = this.lados[i] ?? lado; this.lados[i] = lado;
      if (lado === antes || c.vtomb === 0 || c.estado === 'fora') return;
      const f = Math.min(1, 0.45 + Math.hypot(c.vx, c.vz) * 0.12), y = c.y, nx = Math.cos(c.dir), nz = -Math.sin(c.dir);
      for (const s of [-1, 1]) {
        const jato = { n: 12, cores: POEIRA, vel: 2.2, dur: 0.85, tam: 3.4, dx: nx * s * 2.4, dz: nz * s * 2.4 };
        this.particulas.soltar(c.x + nx * s * 0.9, y + 0.08, c.z + nz * s * 0.9, jato);
      }
      this.particulas.soltar(c.x, y + 0.4, c.z, { n: 7, cores: LATARIA, vel: 3, dur: 14, tam: 1.1, pousa: true }); this.marcas.onda(c.x, c.z, 2.6 * f, 0.34);
      this.impacto(0.4 + f * 0.25, c.x, c.y, c.z); this.aoBater(c.x, c.z, f);
    });
  }

  receber(e: Evento, m: Mundo): void {
    const { particulas: p, marcas } = this, forca = e.forca ?? 1, piso = this.apoio.altura(e.x, e.z);
    this.sangue.receber(e);
    switch (e.tipo) {
      case 'golpe': if (e.golpe) { pancada(e, forca, piso, this.amassar, marcas, p); break; }
        this.amassar(e.b, forca); marcas.estourar(e.x, e.y, e.z, 0.55 + forca * 0.6);
        p.soltar(e.x, e.y, e.z, { n: 4, cores: ['#fff', '#ffd23f'], vel: 2.6, dur: 0.4, tam: 0.7 }); break;
      case 'impacto':
        this.amassar(e.b, 1.2); marcas.estourar(e.x, e.y, e.z, 1.35);
        if (e.objeto && DESENHOS[e.objeto].lascas) p.soltar(e.x, e.y, e.z, { n: 9, cores: LASCAS, vel: 3.2, dur: 9, tam: 0.8, pousa: true }); break;
      case 'bloqueou': this.amassar(e.a, 0.5); marcas.estourar(e.x, e.y, e.z, 0.9);
        p.soltar(e.x, e.y, e.z, { n: 10, cores: LASCAS, vel: 3, dur: 9, tam: 0.7, pousa: true }); break;
      case 'bateu': this.amassar(e.a, Math.min(1.3, forca / 3.5)); marcas.estourar(e.x, e.y, e.z, 0.8); p.soltar(e.x, e.y, e.z, poeira(8, 2)); break;
      case 'trombada': this.amassar(e.b, Math.min(1, forca / 4)); p.soltar(e.x, piso + 0.7, e.z, poeira(5, 1.8)); break;
      case 'jogou': p.soltar(e.x, piso + 0.1, e.z, poeira(8, 1.6)); break;
      case 'aterrissou': {
        const onda = e.objeto ? DESENHOS[e.objeto].onda : 0;
        p.soltar(e.x, Math.max(piso + 0.05, e.y), e.z, poeira(6, 1.5)); if (onda) marcas.onda(e.x, e.z, onda); break; }
      case 'quebrou': p.soltar(e.x, e.y, e.z, { n: 12, cores: CACOS, vel: 2.6, dur: 26, tam: 0.75, pousa: true });
        p.soltar(e.x, e.y, e.z, { n: 9, cores: CERVEJA, vel: 2.8, dur: 0.7, tam: 0.75 }); break;
      case 'mesa-virou': marcas.onda(e.x, e.z, 1.5); p.soltar(e.x, piso + 0.3, e.z, poeira(16, 2.6)); break;
      case 'escorregou': p.soltar(e.x, piso + 0.05, e.z, { n: 10, cores: CERVEJA, vel: 2.4, dur: 0.6, tam: 0.7 }); break;
      case 'tropecou': p.soltar(e.x, piso + 0.05, e.z, poeira(6, 1.6)); break;
      case 'caiu': this.amassar(e.a, 0.6); marcas.onda(e.x, e.z, 0.9); p.soltar(e.x, piso + 0.1, e.z, poeira(7, 1.6)); break;
      case 'desmaiou': marcas.onda(e.x, e.z, 1.3); break;
      case 'trincou': p.soltar(e.x, e.y, e.z, { n: 7, cores: VIDRO, vel: 1.6, dur: 0.5, tam: 0.6 }); break;
      case 'vidro': this.estilhacar(m, e); break;
      case 'vazou': p.soltar(e.x, piso + 0.6, e.z, { n: 12, cores: GAS, vel: 2.4, dur: 0.6, tam: 1.3 }); break;
      case 'explodiu': this.explosao.receber(e); marcas.estourar(e.x, piso + 0.9, e.z, e.carro ? 8.5 : 6.2, 0.13);
        this.impacto(e.carro ? 1 : 0.8, e.x, piso, e.z); break;
      case 'cuspido': this.amassar(e.a, 0.8); p.soltar(e.x, e.y, e.z, { n: 6, cores: LATARIA, vel: 2.4, dur: 10, tam: 0.8, pousa: true }); break;
      case 'caiu-no-carro': this.amassar(e.a, 1.3); marcas.estourar(e.x, e.y, e.z, 2);
        p.soltar(e.x, e.y, e.z, { n: 16, cores: LATARIA, vel: 3.2, dur: 20, tam: 1, pousa: true }); this.impacto(0.55, e.x, e.y, e.z);
        break;
      case 'queda-alta': this.amassar(e.a, 1.3); marcas.onda(e.x, e.z, 1.9); p.soltar(e.x, piso + 0.1, e.z, poeira(20, 2.8)); break;
      case 'degrau': this.amassar(e.a, 0.75); marcas.estourar(e.x, e.y + 0.1, e.z, 0.55, 0.12); p.soltar(e.x, e.y, e.z, poeira(9, 1.9)); break;
      case 'rolou': marcas.onda(e.x, e.z, 0.9); p.soltar(e.x, piso + 0.1, e.z, poeira(8, 1.8)); break;
      case 'rodas-empurrou': p.soltar(e.x, piso + 0.1, e.z, poeira(9, 1.9)); break;
      case 'rodas-atropelou': this.amassar(e.a, 1); marcas.estourar(e.x, e.y, e.z, 1.1); break;
      case 'rodas-bateu': case 'rodas-tombou': marcas.estourar(e.x, e.y, e.z, 0.8);
        p.soltar(e.x, piso + 0.2, e.z, { n: 9, cores: ['#c9d0d6', '#3b4048', '#c8362a'], vel: 2.4, dur: 12, tam: 0.7, pousa: true });
        break;
      case 'esquivou': p.soltar(e.x, piso + 0.05, e.z, poeira(6, 1.7)); break;
      case 'tiro': marcas.estourar(e.x, e.y, e.z, 1.5, 0.15); p.soltar(e.x, e.y, e.z, { n: 10, cores: FUMACA, vel: 1.4, dur: 0.7, tam: 1.9 }); break;
      case 'tiro-parou': marcas.estourar(e.x, e.y, e.z, 0.85, 0.14);
        p.soltar(e.x, e.y, e.z, { n: 9, cores: ['#fff3c4', '#ff8a1f', '#e9d8b4'], vel: 2.8, dur: 0.45, tam: 1.1 }); break;
      case 'tiro-acertou': this.amassar(e.a, 1.1); marcas.estourar(e.x, e.y, e.z, 1.6, 0.2);
        p.soltar(e.x, e.y, e.z, { n: 8, cores: ['#fff3c4', '#ff8a1f'], vel: 3, dur: 0.4, tam: 1.1 }); break;
      case 'incendio': p.soltar(e.x, e.y, e.z, { n: 18, cores: FOGO, vel: 2.8, dur: 0.6, tam: 2 }); break;
      case 'queimou': p.soltar(e.x, e.y, e.z, { n: 5, cores: FOGO, vel: 1.8, dur: 0.45, tam: 1.1 }); break;
      case 'apagou': p.soltar(e.x, e.y, e.z, { n: 14, cores: GAS, vel: 2.4, dur: 1, tam: 2.4 }); break;
      case 'molhou': this.amassar(e.a, 0.25); p.soltar(e.x, e.y, e.z, { n: 8, cores: AGUA, vel: 2.4, dur: 0.5, tam: 1 }); break;
      case 'freou': p.soltar(e.x, piso + 0.1, e.z, poeira(8, 1.8)); break;
      case 'colidiu': marcas.estourar(e.x, e.y, e.z, 1 + forca * 0.25);
        p.soltar(e.x, e.y, e.z, { n: 10 + Math.round(forca * 4), cores: LATARIA, vel: 3.4, dur: 26, tam: 1.1, pousa: true });
        if (forca >= 5) this.impacto(0.5, e.x, e.y, e.z); break;
      case 'capotou': p.soltar(e.x, piso + 0.3, e.z, poeira(26, 3.2)); break;
      case 'atropelou': this.amassar(e.a, 1.3); marcas.estourar(e.x, e.y, e.z, 1.5); break;
      case 'morreu': this.amassar(e.a, 1.2); marcas.onda(e.x, e.z, 1.7); this.almas.soltar(e.x, piso, e.z); break;
    }
  }

  /** Cacos por toda a vidraça, mais fartos onde foi a pancada. Ficam no chão um bom tempo. */
  private estilhacar(m: Mundo, e: Evento): void {
    const v = m.planta.vidros[e.obj!], y = v.base ?? 0, n = Math.max(4, Math.round((v.x1 - v.x0 + v.z1 - v.z0) * 4));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      this.particulas.soltar(
        v.x0 + (v.x1 - v.x0) * u, y + 0.4 + Math.random(), v.z0 + (v.z1 - v.z0) * u, { n: 4, cores: VIDRO, vel: 1.9, dur: 40, tam: 1.05, pousa: true }
      );
    }
    this.particulas.soltar(e.x, e.y, e.z, { n: 26, cores: VIDRO, vel: 4.2, dur: 40, tam: 1.2, pousa: true });
    this.marcas.estourar(e.x, e.y, e.z, 1.7);
  }

  /** Carro batido pega fogo antes de estourar e solta fumaça por um tempo depois. */
  private fumegar(m: Mundo): void {
    for (const c of m.carros) this.fumaca(c);
    for (const c of m.chamas)
      if (Math.random() < 0.25 + c.forca * 0.5) this.particulas.soltar(c.x, c.y + 0.9, c.z, { n: 1, cores: FUMACA, vel: 2.6, dur: 1.3, tam: 2.6 });
    for (const j of m.brigada?.jatos ?? []) if (j.ligado) {
      const q = m.pessoas[j.quem], x = q.x + Math.sin(j.dir) * j.alcance, z = q.z + Math.cos(j.dir) * j.alcance;
      this.particulas.soltar(x, this.apoio.altura(x, z) + 0.1, z, { n: 5, cores: AGUA, vel: 2.6, dur: 0.45, tam: 1.1 });
    }
  }
  private fumaca(c: Mundo['carros'][number]): void {
    if (c.estado === 'parado' && c.tEstoura < Infinity) {
      this.particulas.soltar(c.x, c.y + 1, c.z, { n: 3, cores: FUMACA, vel: 2.6, dur: 0.9, tam: 3 });
      this.particulas.soltar(c.x, c.y + 0.9, c.z, { n: 2, cores: FOGO, vel: 2, dur: 0.4, tam: 2.4 });
    }
    else if (c.estado === 'queimado' && Math.random() < 0.25) this.particulas.soltar(c.x, c.y + 1, c.z, { n: 1, cores: FUMACA, vel: 1.9, dur: 1.4, tam: 2.6 });
  }

  atualizar(m: Mundo, k: number, dt: number, gente: Lugares): void {
    this.tGas += dt; if (dt > 0) this.capotar(m);
    if (this.tGas > 0.07) {
      this.tGas = 0;
      for (const b of m.botijoes) if (b.estado === 'vazando') this.particulas.soltar(b.x, b.y + 0.7, b.z, { n: 3, cores: GAS, vel: 2.2, dur: 0.45, tam: 1.4 });
      this.fumegar(m);
    }
    this.particulas.atualizar(dt); this.sangue.atualizar(dt); this.almas.atualizar(dt); this.explosao.atualizar(dt);
    this.marcas.atualizar(m, dt, gente);
  }
}
