import * as T from 'three';
import type { Evento } from '../../sim/tipos.ts';
import type { Apoio } from '../apoio.ts';
import type { Particulas } from '../efeitos/particulas.ts';
import { Chao } from './chao.ts';
import { Nuvem } from './nuvem.ts';
import { Pedacos } from './pedacos.ts';
import { receita, TEMPO } from './receitas.ts';

const POEIRA = ['#e9d8b4', '#f7ecd2', '#cbb692'];

/** Junta as partes de um estouro. Uma explosão se lê em três tempos: o miolo branco e o anel, a bola de fogo que abre e esfria, e a fumaça que sobe e se desmancha. */
export class Explosao {
  readonly grupo = new T.Group();
  readonly nuvem = new Nuvem(); readonly pedacos: Pedacos; readonly chao: Chao;
  /** Luz quente só em volta do estouro. Existe sempre, apagada, para a placa não recompilar os materiais na hora do susto. */
  private luz = new T.PointLight('#ffb057', 0, 9, 1.4); private brilho = 0; private tLuz = Infinity;
  private apoio: Apoio; private particulas: Particulas;

  constructor(apoio: Apoio, particulas: Particulas) {
    this.apoio = apoio; this.particulas = particulas; this.pedacos = new Pedacos(apoio); this.chao = new Chao(apoio);
    this.grupo.add(this.chao.grupo, this.nuvem.grupo, this.pedacos.grupo, this.luz);
  }
  limpar(): void { this.nuvem.limpar(); this.pedacos.limpar(); this.chao.limpar(); this.brilho = 0; this.tLuz = Infinity; this.luz.intensity = 0; }

  /** calado: só a marca no chão, para quando se volta a um instante depois do estouro. */
  receber(e: Evento, calado = false): void {
    const r = receita(!!e.carro), piso = this.apoio.altura(e.x, e.z); this.chao.manchar(e.x, e.z, r); if (calado) return;
    this.nuvem.estourar(e.x, piso, e.z, r); this.pedacos.lancar(e.x, piso, e.z, r); this.chao.onda(e.x, e.z, e.forca ?? 3.6);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); this.particulas.soltar(e.x + c * 0.9, piso + 0.12, e.z + s * 0.9, { n: 3, cores: POEIRA, vel: 1.1, dur: TEMPO.poeira, tam: 3.6, dx: c * r.raio * 2.6, dz: s * r.raio * 2.6 }); }
    this.luz.position.set(e.x, piso + r.meio + 0.9, e.z); this.luz.distance = r.raio * 3.4; this.brilho = r.luz; this.tLuz = 0;
  }
  atualizar(dt: number): void {
    this.nuvem.atualizar(dt); this.pedacos.atualizar(dt); this.chao.atualizar(dt);
    this.tLuz += dt; const u = this.tLuz / TEMPO.luz; this.luz.intensity = u < 1 ? this.brilho * (1 - u) ** 1.6 : 0;
  }
}
