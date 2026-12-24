import { MAXIMO, MINIMO } from '../sim/bairro/povoar.ts';
import { QUARTEIRAO } from '../sim/bairro/quarteirao.ts';
import { ELENCO } from '../sim/elenco.ts';
import type { Ensaio } from '../sim/ensaio.ts';
import { LADEIRA } from '../sim/ladeira/ladeira.ts';
import { HABITANTES_DO_BAIRRO, Mundo, type Rotas } from '../sim/mundo.ts';
import { type Ajustes, AJUSTES_PADRAO, DT } from '../sim/parametros.ts';
import { DA_VILA, doPerfil, LADEIRA_V7 } from '../sim/perfis.ts';
import { type Planta, patio } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { vilaDe } from '../sim/vila/vila.ts';
import { Cronica } from './cronica.ts';
import { Fita } from './fita.ts';

export type Mapa = 'ladeira' | 'vila' | 'quarteirao' | 'boteco' | 'patio';
/** Os mapas com vizinhança: regiões, portas, trânsito e população variável. A vila é outra a cada semente; os demais são sempre iguais. */
const BAIRROS: Partial<Record<Mapa, (semente: number) => Planta>> = { ladeira: () => LADEIRA, quarteirao: () => QUARTEIRAO, vila: vilaDe };
export const ehBairro = (mapa: Mapa) => !!BAIRROS[mapa];
export interface Rodada {
  mapa: Mapa;
  semente: number;
  ajustes: Ajustes;
  /** No boteco são sempre os 26 do elenco. */
  moradores: number;
  /** Só vale nos mapas de bairro. */
  rotas: Rotas;
  /** Demonstração provocada da ladeira. Rodada de verdade não tem isto. */
  ensaio?: Ensaio | null;
}

/** Quanta gente cada lugar aceita e quanta recebe se ninguém disser nada. O pátio é só teste de carga. */
export const LOTACAO: Readonly<Record<Mapa, { min: number; max: number; padrao: number }>> = {
  ladeira: { min: MINIMO, max: MAXIMO, padrao: HABITANTES_DO_BAIRRO },
  quarteirao: { min: MINIMO, max: MAXIMO, padrao: HABITANTES_DO_BAIRRO },
  vila: { min: MINIMO, max: 1000, padrao: 1000 },
  boteco: { min: ELENCO.length, max: ELENCO.length, padrao: ELENCO.length },
  patio: { min: 1, max: 1000, padrao: 250 },
};
/** Como o jogo abre. A ladeira abre no caos intenso com tiros, escolha do Igor depois de jogar a versão 5; o quarteirão e o boteco continuam como eram. */
export const rodadaPadrao = (mapa: Mapa, semente: number): Rodada => ({ mapa, semente, moradores: LOTACAO[mapa].padrao, rotas: 'natural', ajustes: mapa === 'ladeira' ? { ...LADEIRA_V7 } : mapa === 'vila' ? { ...DA_VILA } : ehBairro(mapa) ? doPerfil('rapido') : { ...AJUSTES_PADRAO }, ensaio: null });

/** 26 por salão. O pátio repete o salão quantas vezes precisar. */
export const mundoDeCarga = (semente: number, habitantes: number, ajustes: Ajustes = AJUSTES_PADRAO) =>
  new Mundo(semente, { planta: patio(Math.ceil(habitantes / 26)), habitantes, ajustes });

/** Deixa o bairro da rodada pronto antes de criar o mundo. Na abertura são dois trabalhos demorados, e a página responde entre eles. */
export const plantar = (r: Rodada): void => { BAIRROS[r.mapa]?.(r.semente); };
/** O começo de uma rodada. Mesmo pedido, mesmo mundo. */
export function criarMundo(r: Rodada, incidentes = true): Mundo {
  const planta = BAIRROS[r.mapa]?.(r.semente);
  if (planta) return new Mundo(r.semente, { planta, habitantes: r.moradores, rotas: r.rotas, ajustes: r.ajustes, incidentes, ensaio: r.ensaio });
  return r.mapa === 'boteco' ? new Mundo(r.semente, { incidentes, ajustes: r.ajustes }) : mundoDeCarga(r.semente, r.moradores, r.ajustes);
}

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

  /** Vai para um passo da rodada, antes ou depois do atual, calado e sem repetir pontos. Volta pela foto mais próxima e refaz o resto. */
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
