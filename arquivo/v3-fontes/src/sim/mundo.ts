import type { Ajustes } from './parametros.ts';
import { AJUSTES_PADRAO, DT } from './parametros.ts';
import { ELENCO } from './elenco.ts';
import { montarMoveis, montarPessoas } from './montagem.ts';
import { BOTECO, type Planta, type Salao } from './planta.ts';
import { Grade } from './rota.ts';
import { Rng } from './rng.ts';
import { Vizinhanca } from './fisica/vizinhanca.ts';
import { moverObjetos } from './fisica/objetos.ts';
import { moverPessoas } from './fisica/pessoas.ts';
import { agir } from './regras/comportamento.ts';
import { type Direcao, dirigir, novaDirecao } from './regras/incidentes.ts';
import type { Causa, Entrada, Estado, Evento, Fase, Morte, Objeto, Pessoa, Poca, TipoEvento } from './tipos.ts';
import { angulo, hyp } from './util.ts';

export interface OpcoesMundo {
  /** Desavença liberada? Antes de "Iniciar" o boteco só vive a rotina. */
  incidentes?: boolean;
  ajustes?: Ajustes;
  planta?: Planta;
  habitantes?: number;
}

/**
 * Estado completo de uma rodada. Não conhece a tela.
 * As regras vivem em regras/ e a física em fisica/; aqui ficam os dados, a ordem do passo e as anotações.
 */
export class Mundo {
  readonly semente: number;
  readonly ajustes: Readonly<Ajustes>;
  readonly planta: Planta;
  readonly incidentes: boolean;
  readonly rng: Rng;
  readonly grade: Grade;
  /** Índices de pessoas e de mesas e cadeiras por região. Refeitos a cada passo. */
  readonly gentePerto: Vizinhanca;
  readonly moveisPerto: Vizinhanca;
  /** Mesas e cadeiras vêm antes das garrafas na lista de objetos. */
  readonly quantosMoveis: number;
  t = 0;
  tick = 0;
  pessoas: Pessoa[] = [];
  objetos: Objeto[] = [];
  pocas: Poca[] = [];
  registro: Entrada[] = [];
  mortes: Morte[] = [];
  fase: Fase = 'rotina';
  /** Uma desavença por salão. O boteco tem um salão só. */
  direcoes: Direcao[];
  tViolencia = -99;
  tPrimeiroGolpe = -1;
  tFim = -1;
  tGol = -99;
  /** Tem móvel fora do lugar esperando alguém arrumar. */
  sujou = false;
  contagem = { golpes: 0, errados: 0, arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, garrafas: 0, apagoes: 0, mortes: 0, fugas: 0, escaparam: 0, desistencias: 0, separacoes: 0, escorregoes: 0, tropecos: 0, emCadeia: 0, pancadas: 0, agarroes: 0, jogados: 0, bloqueios: 0 };
  private eventos: Evento[] = [];

  constructor(semente: number, opcoes: OpcoesMundo = {}) {
    this.semente = semente >>> 0;
    this.incidentes = opcoes.incidentes ?? true;
    this.ajustes = { ...AJUSTES_PADRAO, ...opcoes.ajustes };
    this.planta = opcoes.planta ?? BOTECO;
    this.rng = new Rng(this.semente);
    this.objetos = montarMoveis(this.planta);
    this.quantosMoveis = this.objetos.findIndex((o) => o.tipo === 'garrafa');
    this.gentePerto = new Vizinhanca(this.planta.limite); this.moveisPerto = new Vizinhanca(this.planta.limite);
    this.pessoas = montarPessoas(this, opcoes.habitantes ?? ELENCO.length);
    this.grade = new Grade(this.planta);
    this.grade.atualizar(this.objetos);
    this.direcoes = this.planta.saloes.map((_, i) => novaDirecao(this, i));
  }

  get direcao(): Direcao { return this.direcoes[0]; }
  salao(p: Pessoa): Salao { return this.planta.saloes[p.salao]; }

  /** Avança exatamente 1/60 s. */
  passo(): void {
    this.t += DT; this.tick++;
    for (const p of this.pessoas) { p.px = p.x; p.py = p.y; p.pz = p.z; p.pdir = p.dir; }
    for (const o of this.objetos) { o.px = o.x; o.py = o.y; o.pz = o.z; o.prot = o.rot; o.ptomb = o.tomb; }
    this.gentePerto.anotar(this.pessoas); this.moveisPerto.anotar(this.objetos, this.quantosMoveis);
    if (this.tick % 20 === 0) this.grade.atualizar(this.objetos);
    dirigir(this);
    for (const p of this.pessoas) agir(this, p);
    moverPessoas(this);
    moverObjetos(this);
    if (this.tick % 30 === 0) this.pocas = this.pocas.filter((q) => this.t - q.t < 45);
  }

  // ------------------------------------------------------------------ anotações

  evento(tipo: TipoEvento, a: number, b = -1, resto: Partial<Evento> = {}): void {
    const p = a >= 0 ? this.pessoas[a] : null;
    this.eventos.push({ tipo, t: this.t, a, b, c: -1, x: p?.x ?? 0, y: 1, z: p?.z ?? 0, ...resto });
  }
  drenar(): Evento[] { const e = this.eventos; this.eventos = []; return e; }

  estado(p: Pessoa, e: Estado, dur = 0): void { p.estado = e; p.tEstado = 0; p.dur = dur; }

  olhar(p: Pessoa, x: number, z: number): void {
    if (hyp(x - p.x, z - p.z) > 0.05) p.dirAlvo = angulo(x - p.x, z - p.z);
  }

  /** Registra participação direta: deu ou recebeu golpe ou impacto de objeto. */
  envolver(quem: number, papel: 'deu' | 'recebeu', outro: number, causa: Causa): void {
    const p = this.pessoas[quem];
    if (this.tPrimeiroGolpe < 0) this.tPrimeiroGolpe = this.t;
    if (p.envolvido) return;
    p.envolvido = true;
    const base = papel === 'deu' && p.causadoPor >= 0 ? p.causadoPor : papel === 'recebeu' ? outro : -1;
    const g = base >= 0 ? this.pessoas[base].geracao + 1 : 0;
    p.geracao = this.registro.length < 2 ? 0 : g;
    const motivo = papel === 'deu' ? p.causa : causa;
    this.registro.push({ t: this.t, quem, papel, outro, causa: motivo, porCausaDe: base, geracao: p.geracao });
    this.evento('entrou', quem, outro, { causa: motivo });
  }

  /** Impressão digital do estado, para comparar rodadas com a mesma semente. */
  assinatura(): string {
    let h = 2166136261;
    const mix = (v: number) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619); };
    for (const p of this.pessoas) { mix(p.x); mix(p.y); mix(p.z); mix(p.vida); mix(p.trauma); mix(p.alvo); mix(p.estado.length); }
    for (const o of this.objetos) { mix(o.x); mix(o.y); mix(o.z); }
    return `${this.tick}:${(h >>> 0).toString(16)}`;
  }
}
