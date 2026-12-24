import { Mundo } from '../sim/mundo.ts';
import { type Ajustes, AJUSTES_PADRAO, DT } from '../sim/parametros.ts';
import { patio } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';

export interface Rodada {
  semente: number;
  ajustes: Ajustes;
  /** Mais gente que o boteco comporta, só para o teste de carga. null é a partida normal. */
  carga: number | null;
}

/** 26 por salão. O pátio repete o salão quantas vezes precisar. */
export const mundoDeCarga = (semente: number, habitantes: number, ajustes: Ajustes = AJUSTES_PADRAO) =>
  new Mundo(semente, { planta: patio(Math.ceil(habitantes / 26)), habitantes, ajustes });

/**
 * A rodada em andamento: tempo, pausa, velocidade e reinício. Não conhece a tela.
 * Transforma o tempo irregular dos quadros em passos fixos, então o monitor não muda o resultado.
 */
export class Partida {
  mundo!: Mundo;
  rodada: Rodada = { semente: 1, ajustes: { ...AJUSTES_PADRAO }, carga: null };
  /** Antes de "Iniciar" o boteco vive a rotina, sem desavença. */
  valendo = false;
  pausada = false;
  velocidade = 1;
  private acumulado = 0;
  private aoAcontecer: (e: Evento, m: Mundo) => void;

  constructor(aoAcontecer: (e: Evento, m: Mundo) => void) { this.aoAcontecer = aoAcontecer; }

  comecar(rodada: Rodada, valendo: boolean): void {
    this.rodada = { ...rodada, ajustes: { ...rodada.ajustes } }; this.valendo = valendo;
    this.mundo = rodada.carga === null ? new Mundo(rodada.semente, { incidentes: valendo, ajustes: rodada.ajustes }) : mundoDeCarga(rodada.semente, rodada.carga, rodada.ajustes);
    this.acumulado = 0; this.pausada = false;
  }

  /** Fração do passo em que o quadro caiu, para o desenho interpolar. */
  get fracao(): number { return this.acumulado / DT; }

  /** Avança o tempo real que passou e devolve o tempo de cena. */
  quadro(dtReal: number): number {
    const dt = this.pausada ? 0 : dtReal * this.velocidade;
    this.acumulado += dt;
    const n = Math.floor(this.acumulado / DT + 1e-6);
    this.acumulado = Math.max(0, this.acumulado - n * DT);
    for (let i = 0; i < n; i++) this.passo();
    return dt;
  }

  passo(): void {
    this.mundo.passo();
    for (const e of this.mundo.drenar()) this.aoAcontecer(e, this.mundo);
  }
}
