import type { Mundo } from '../original/sim/mundo.ts';
import { AJUSTES_PADRAO, CORPO } from '../original/sim/parametros.ts';
import type { Acao, Pessoa } from '../original/sim/tipos.ts';
import { Esqueleto } from './esqueleto.ts';

/**
 * As prévias. Cada uma só preenche o que a simulação preencheria (estado, tempo, velocidade); quem mexe o corpo são as poses do jogo.
 * quadro recebe o tempo dentro do ciclo.
 */
export interface Animacao { id: string; nome: string; ciclo: number; quadro?: (p: Pessoa, t: number, m: Mundo) => void; cadeira?: boolean; /** Precisa de mais espaço em volta. */ longe?: boolean }

const golpe = (p: Pessoa, acao: Acao, t: number, preparo: number, combo = 0) => {
  p.acao = acao; p.combo = combo; p.alvo = 1;
  if (t < 0.35) { p.estado = 'rondando'; p.tEstado = t; } else if (t < 0.35 + preparo) { p.estado = 'preparando'; p.dur = preparo; p.tEstado = t - 0.35; } else if (t < 0.95 + preparo) { p.estado = 'golpeando'; p.dur = 0.6; p.tEstado = t - 0.35 - preparo; } else { p.estado = 'rondando'; p.tEstado = t; }
};
export const ANIMACOES: readonly Animacao[] = [
  { id: 'parado', nome: 'Parado', ciclo: 4 },
  { id: 'andando', nome: 'Andando', ciclo: 4, quadro: (p) => { p.estado = 'andando'; p.vz = 1.2; } },
  { id: 'correndo', nome: 'Correndo', ciclo: 4, quadro: (p) => { p.estado = 'perseguindo'; p.vz = 2.8; } },
  { id: 'conversando', nome: 'Conversando', ciclo: 5, quadro: (p, t) => { p.gesto = t < 3.4 ? 'falar' : 'rir'; } },
  { id: 'sentado', nome: 'Sentado', ciclo: 4, cadeira: true, quadro: (p, t) => { p.estado = 'sentado'; p.sentadoEm = 0; if (t > 2) { p.gesto = 'beber'; p.tGesto = 1.5 - Math.min(1.4, t - 2); } } },
  { id: 'vibrando', nome: 'Vibrando', ciclo: 4, quadro: (p) => { p.estado = 'comemorando'; } },
  { id: 'socando', nome: 'Socando', ciclo: 1.7, quadro: (p, t) => golpe(p, t < 0.95 ? 'soco' : 'gancho', t < 0.95 ? t : t - 0.6, 0.12) },
  { id: 'chutando', nome: 'Chutando', ciclo: 1.5, quadro: (p, t) => golpe(p, 'chute', t, 0.17) },
  { id: 'erguendo', nome: 'Braços ao alto', ciclo: 1.8, longe: true, quadro: (p, t) => golpe(p, 'cadeirada', t, 0.5) },
  { id: 'fugindo', nome: 'Fugindo', ciclo: 4, longe: true, quadro: (p) => { p.estado = 'fugindo'; p.vz = 2.8; } },
  { id: 'apanhando', nome: 'Cambaleando', ciclo: 1.6, quadro: (p, t) => { if (t < 0.9) { p.estado = 'cambaleando'; p.dur = 0.9; p.tEstado = t; } } },
  { id: 'caindo', nome: 'Caindo', ciclo: 3.4, longe: true, quadro: (p, t) => { if (t > 0.5 && t < 2.6) { p.estado = 'caido'; p.dur = 2.1; p.tEstado = t - 0.5; p.queda = Math.PI; } } },
  { id: 'rolando', nome: 'Rolando', ciclo: 1.6, longe: true, quadro: (p, t) => { p.estado = 'caido'; p.dur = 9; p.tEstado = 1; p.queda = 0; p.rola = 0.01 + (t / 1.6) * Math.PI * 4; } },
  { id: 'desmaiado', nome: 'Desmaiado', ciclo: 6, longe: true, quadro: (p, t) => { p.estado = 'desmaiado'; p.dur = 99; p.tEstado = 3 + t; p.queda = Math.PI / 2; } },
];
export const animacaoDe = (id: string): Animacao => ANIMACOES.find((a) => a.id === id) ?? ANIMACOES[0];

const pessoa = (id: number): Pessoa => ({ id, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, dir: 0, pdir: 0, ...calmo() }) as unknown as Pessoa;
const calmo = () => ({ vz: 0, estado: 'parado', tEstado: 1, dur: 1, gesto: 'nada', tGesto: 0, acao: 'soco', combo: 0, alvo: -1, queda: 0, rola: 0, sentadoEm: -1, olhando: -1, item: -1, carregando: -1, papel: 'morador', rodas: { em: -1, empurra: -1 }, carona: { em: -1, lugar: -1, fase: 'fora' } });

/** Um Bapinho sozinho num mundo de mentira, o bastante para as poses do jogo funcionarem. */
export class Ator {
  readonly esqueleto = new Esqueleto(); readonly pessoa: Pessoa; private mundo: Mundo; private t = 0;
  animacao: Animacao = ANIMACOES[0];
  constructor(id = 0) {
    this.pessoa = pessoa(id);
    this.mundo = { t: id * 1.37, briga: true, pessoas: [this.pessoa], ajustes: { ...AJUSTES_PADRAO, preparo: 0.25 }, objetos: [], rodados: [], carros: [], brigada: null, chao: () => 0 };
    this.t = id * 0.61;
  }
  tocar(id: string, doComeco = true): void { this.animacao = animacaoDe(id); if (doComeco) this.t = 0; }
  avancar(dt: number): void {
    this.t = (this.t + dt) % this.animacao.ciclo; this.mundo.t += dt;
    Object.assign(this.pessoa, calmo()); this.animacao.quadro?.(this.pessoa, this.t, this.mundo);
    this.esqueleto.mover(this.mundo, this.pessoa, dt);
  }
  /** Deixa as juntas chegarem à pose sem mostrar o caminho. */
  assentar(segundos = 0.6): void { for (let i = 0; i < segundos * 60; i++) this.avancar(1 / 60); }
}
export const ALTURA_MAOS = CORPO.maos;
