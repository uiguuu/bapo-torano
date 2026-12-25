import { MAXIMO, MINIMO } from '../sim/bairro/povoar.ts';
import type { Ensaio } from '../sim/ensaio.ts';
import { LADEIRA } from '../sim/ladeira/ladeira.ts';
import { HABITANTES_DO_BAIRRO, Mundo } from '../sim/mundo.ts';
import { type Ajustes, DT } from '../sim/parametros.ts';
import { DA_LADEIRA, DA_VILA } from '../sim/perfis.ts';
import type { Planta } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { vilaDe } from '../sim/vila/vila.ts';
import { Cronica } from './cronica.ts';
import { Fita } from './fita.ts';

export type Mapa = 'ladeira' | 'vila';
/** O bairro de cada mapa. A vila é outra a cada semente; a ladeira é sempre a mesma. */
const BAIRROS: Record<Mapa, (semente: number) => Planta> = { ladeira: () => LADEIRA, vila: vilaDe };
export interface Rodada {
  mapa: Mapa;
  semente: number;
  ajustes: Ajustes;
  moradores: number;
  /** Demonstração provocada da ladeira. Rodada de verdade não tem isto. */
  ensaio?: Ensaio | null;
}

/** Quanta gente cada lugar aceita e quanta recebe se ninguém disser nada. */
export const LOTACAO: Readonly<Record<Mapa, { min: number; max: number; padrao: number }>> = {
  ladeira: { min: MINIMO, max: MAXIMO, padrao: HABITANTES_DO_BAIRRO },
  vila: { min: MINIMO, max: 1000, padrao: 1000 },
};
const AJUSTES: Readonly<Record<Mapa, Readonly<Ajustes>>> = { ladeira: DA_LADEIRA, vila: DA_VILA };
/** Como o jogo abre. */
export const rodadaPadrao = (mapa: Mapa, semente: number): Rodada => (
  { mapa, semente, moradores: LOTACAO[mapa].padrao, ajustes: { ...AJUSTES[mapa] }, ensaio: null }
);

/** Deixa o bairro da rodada pronto antes de criar o mundo. Na abertura são dois trabalhos demorados, e a página responde entre eles. */
export const plantar = (r: Rodada): void => { BAIRROS[r.mapa](r.semente); };
/** O começo de uma rodada. Mesmo pedido, mesmo mundo. */
export const criarMundo = (r: Rodada, incidentes = true): Mundo => (
  new Mundo(r.semente, { planta: BAIRROS[r.mapa](r.semente), habitantes: r.moradores, ajustes: r.ajustes, incidentes, ensaio: r.ensaio })
);

/** Milissegundos de simulação por quadro enquanto procura um instante. A tela continua respondendo. */
const FOLEGO_DA_BUSCA = 30;
/** Depois do resultado o lugar continua vivo, mas só estes segundos entram na linha do tempo. */
const SOBRA_DEPOIS_DO_FIM = 6;

export interface OuvintesDaPartida {
  /** Um acontecimento ao vivo ou revisto. Durante uma busca, nada é avisado. */
  acontecer: (e: Evento, m: Mundo) => void;
  /** A busca chegou ao instante pedido. */
  chegar: (m: Mundo) => void;
}

/**
 * A rodada em andamento: tempo, pausa, velocidade, reinício e revisão. Não conhece a tela.
 * Transforma o tempo irregular dos quadros em passos fixos, então o monitor não muda o resultado.
 */
export class Partida {
  mundo!: Mundo;
  rodada: Rodada = rodadaPadrao('ladeira', 1);
  readonly cronica = new Cronica();
  readonly fita = new Fita();
  /** Antes de "Iniciar" o lugar vive a rotina, sem desavença. */
  valendo = false;
  pausada = false;
  velocidade = 1;
  private acumulado = 0;
  private destino = -1;
  private ouvintes: OuvintesDaPartida;

  constructor(ouvintes: OuvintesDaPartida) { this.ouvintes = ouvintes; }

  comecar(rodada: Rodada, valendo: boolean): void {
    this.rodada = { ...rodada, ajustes: { ...rodada.ajustes } }; this.valendo = valendo;
    this.mundo = criarMundo(this.rodada, valendo);
    this.cronica.limpar(); this.fita.limpar(this.mundo);
    this.acumulado = 0; this.pausada = false; this.destino = -1;
  }

  /** Fração do passo em que o quadro caiu, para o desenho interpolar. */
  get fracao(): number { return this.acumulado / DT; }
  get procurando(): boolean { return this.destino >= 0; }
  /** De 0 a 1, quanto falta da busca já foi andado. */
  get andamento(): number { return this.destino > 0 ? Math.min(1, this.mundo.tick / this.destino) : 1; }

  /** Avança o tempo real que passou e devolve o tempo de cena. */
  quadro(dtReal: number): number {
    if (this.procurando) { this.procurar(FOLEGO_DA_BUSCA); return 0; }
    const dt = this.pausada ? 0 : dtReal * this.velocidade;
    this.acumulado += dt;
    const n = Math.floor(this.acumulado / DT + 1e-6);
    this.acumulado = Math.max(0, this.acumulado - n * DT);
    for (let i = 0; i < n; i++) this.passo();
    return dt;
  }

  passo(): void { for (const e of this.andar()) this.ouvintes.acontecer(e, this.mundo); }
  private andar(): Evento[] {
    this.mundo.passo();
    const e = this.mundo.drenar();
    const { t, tFim, fase } = this.mundo;
    if (this.valendo && !(fase === 'fim' && t - tFim > SOBRA_DEPOIS_DO_FIM)) { this.cronica.anotar(this.mundo.tick, e); this.fita.gravar(this.mundo); }
    return e;
  }

  /** Vai para um passo da rodada, antes ou depois do atual, calado e sem contar nada duas vezes. Volta pela foto mais próxima e refaz o resto. */
  irPara(tick: number): void {
    this.destino = Math.max(0, Math.round(tick)); this.acumulado = 0;
    this.fita.aproximar(this.mundo, this.destino);
  }
  /** Anda na busca por um tempo e devolve true quando chega. */
  procurar(ms = Infinity): boolean {
    const ate = performance.now() + ms;
    while (this.mundo.tick < this.destino) { this.andar(); if (performance.now() > ate) break; }
    if (this.mundo.tick < this.destino) return false;
    this.destino = -1; this.ouvintes.chegar(this.mundo);
    return true;
  }
}
