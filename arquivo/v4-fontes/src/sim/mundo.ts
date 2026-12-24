import type { Ajustes } from './parametros.ts';
import { AJUSTES_PADRAO, DT } from './parametros.ts';
import { ELENCO } from './elenco.ts';
import { povoarBairro } from './bairro/povoar.ts';
import { montarMoveis, montarPessoas } from './montagem.ts';
import { BOTECO, type Planta, type Salao } from './planta.ts';
import { Grade } from './rota.ts';
import { Rng } from './rng.ts';
import { Vizinhanca } from './fisica/vizinhanca.ts';
import { acompanharMesas, moverObjetos } from './fisica/objetos.ts';
import { moverPessoas } from './fisica/pessoas.ts';
import { type Botijao, cuidarDosBotijoes } from './ambiente/botijoes.ts';
import { bloqueioDe, type Carro, carroPerigoso, cuidarDoCarro, novoCarro } from './ambiente/carro.ts';
import type { Vidro } from './ambiente/vidros.ts';
import type { Porta } from './bairro/tipos.ts';
import { algumCruza } from './geometria.ts';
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
  rotas?: Rotas;
}

/** natural: quem foge escolhe só pela própria pele. novas: entre rotas quase iguais, prefere regiões tranquilas. Só vale no quarteirão. */
export type Rotas = 'natural' | 'novas';

/** Boteco cheio e o resto do quarteirão com gente bastante para nenhum lugar ficar vazio. */
export const HABITANTES_DO_BAIRRO = 120;

/**
 * Estado completo de uma rodada. Não conhece a tela.
 * As regras vivem em regras/ e a física em fisica/; aqui ficam os dados, a ordem do passo e as anotações.
 */
export class Mundo {
  readonly semente: number;
  readonly ajustes: Readonly<Ajustes>;
  readonly planta: Planta;
  readonly incidentes: boolean;
  readonly rotas: Rotas;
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
  /** Estado de cada vidraça e de cada botijão da planta, na mesma ordem. */
  vidros: Vidro[];
  botijoes: Botijao[];
  /** O carro da vez. null sem trânsito. */
  carro: Carro | null;
  registro: Entrada[] = [];
  mortes: Morte[] = [];
  fase: Fase = 'rotina';
  /** Uma desavença por salão de origem. O boteco e o quarteirão têm uma só. */
  direcoes: Direcao[];
  tViolencia = -99;
  tPrimeiroGolpe = -1;
  tFim = -1;
  tGol = -99;
  /** Tem móvel fora do lugar esperando alguém arrumar. */
  sujou = false;
  contagem = { golpes: 0, errados: 0, arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, garrafas: 0, apagoes: 0, mortes: 0, fugas: 0, escaparam: 0, desistencias: 0, separacoes: 0, escorregoes: 0, tropecos: 0, emCadeia: 0, pancadas: 0, agarroes: 0, jogados: 0, bloqueios: 0, vidros: 0, explosoes: 0, atropelamentos: 0, capotagens: 0 };
  /** Por região: última violência e quantos estrearam na briga ali. */
  violenciaEm: number[];
  envolvidosEm: number[];
  private eventos: Evento[] = [];
  /** Saídas novas por região e vidraças ainda inteiras. Derivados de vidros. */
  private aberturas: Porta[][] = [];
  private vidrosInteiros: Planta['vidros'] = [];

  constructor(semente: number, opcoes: OpcoesMundo = {}) {
    this.semente = semente >>> 0;
    this.incidentes = opcoes.incidentes ?? true;
    this.ajustes = { ...AJUSTES_PADRAO, ...opcoes.ajustes };
    this.planta = opcoes.planta ?? BOTECO;
    this.rotas = opcoes.rotas ?? 'natural';
    const regioes = this.planta.bairro?.regioes ?? this.planta.saloes;
    this.violenciaEm = regioes.map(() => -99); this.envolvidosEm = regioes.map(() => 0);
    this.vidros = this.planta.vidros.map(() => ({ quebrado: false, trinca: 0, t: -1, autor: -1 })); this.recontarVidros();
    this.botijoes = this.ajustes.perigos >= 0.5 ? this.planta.botijoes.map((b) => ({ ...b, estado: 'inteiro', autor: -1, tEstoura: Infinity })) : [];
    this.rng = new Rng(this.semente); this.carro = null;
    this.objetos = montarMoveis(this.planta);
    this.quantosMoveis = this.objetos.findIndex((o) => o.tipo === 'garrafa');
    this.gentePerto = new Vizinhanca(this.planta.limite); this.moveisPerto = new Vizinhanca(this.planta.limite);
    const { bairro } = this.planta;
    this.pessoas = bairro ? povoarBairro(this, bairro, opcoes.habitantes ?? HABITANTES_DO_BAIRRO) : montarPessoas(this, opcoes.habitantes ?? ELENCO.length);
    this.grade = new Grade(this.planta);
    this.atualizarGrade();
    this.direcoes = this.planta.origens.map((i) => novaDirecao(this, i));
    if (this.planta.bairro && this.ajustes.transito >= 0.5) this.carro = novoCarro(this);
  }

  get direcao(): Direcao { return this.direcoes[0]; }
  /** A desavença ligada a esta pessoa. No quarteirão há uma só para todo mundo. */
  direcaoDe(p: Pessoa): Direcao { return this.direcoes[this.planta.bairro ? 0 : p.salao]; }
  salao(p: Pessoa): Salao { return this.planta.saloes[p.salao]; }
  /** O salão em que a pessoa está pisando, ou null na rua e nos outros comércios. */
  salaoAtual(p: Pessoa): Salao | null { return this.planta.saloes[p.regiao] ?? null; }
  /** Segundos desde a última violência por perto. No quarteirão, a briga do bar não para a padaria. */
  semViolenciaHa(p: Pessoa): number { return this.t - (this.planta.bairro ? this.violenciaEm[p.regiao] : this.tViolencia); }
  anotarViolencia(x: number, z: number): void { const { bairro } = this.planta; if (bairro) this.violenciaEm[bairro.regiaoEm(x, z)] = this.t; }

  /** Dá para um braço ou um corpo chegar lá em linha reta? Vidro inteiro deixa ver, mas não deixa passar. */
  alcanca(x0: number, z0: number, x1: number, z1: number): boolean { return this.planta.enxerga(x0, z0, x1, z1) && !algumCruza(this.vidrosInteiros, x0, z0, x1, z1); }
  caminhada(de: { x: number; z: number }, ate: { x: number; z: number }): { d: number; por: { x: number; z: number } } { return this.planta.bairro!.caminhada(de, ate, this.aberturas); }
  /** Uma vidraça quebrou: vira passagem para quem anda e para quem foge. */
  abrirVidro(_i: number): void { this.recontarVidros(); this.atualizarGrade(); }
  recontarVidros(): void {
    this.vidrosInteiros = this.planta.vidros.filter((_, i) => !this.vidros[i].quebrado);
    this.aberturas = (this.planta.bairro?.regioes ?? []).map((_, r) => this.planta.vidros.filter((v, i) => this.vidros[i].quebrado && v.liga.includes(r)).map((v) => ({ x: (v.x0 + v.x1) / 2, z: (v.z0 + v.z1) / 2, largura: Math.max(v.x1 - v.x0, v.z1 - v.z0) })));
  }
  private atualizarGrade(): void { this.grade.atualizar(this.objetos, this.vidrosInteiros, this.botijoes, bloqueioDe(this.carro)); }
  /** Algo ainda vai acontecer sozinho. A rodada não acaba antes disso. */
  get perigoAtivo(): boolean { return this.botijoes.some((b) => b.estado === 'vazando') || carroPerigoso(this.carro); }

  /** Avança exatamente 1/60 s. */
  passo(): void {
    this.t += DT; this.tick++;
    const { bairro } = this.planta;
    for (const p of this.pessoas) { p.px = p.x; p.py = p.y; p.pz = p.z; p.pdir = p.dir; if (bairro) p.regiao = bairro.regiaoEm(p.x, p.z); }
    for (const o of this.objetos) { o.px = o.x; o.py = o.y; o.pz = o.z; o.prot = o.rot; o.ptomb = o.tomb; }
    this.gentePerto.anotar(this.pessoas); this.moveisPerto.anotar(this.objetos, this.quantosMoveis);
    if (this.tick % 20 === 0) this.atualizarGrade();
    dirigir(this);
    for (const p of this.pessoas) agir(this, p);
    moverPessoas(this);
    moverObjetos(this);
    cuidarDosBotijoes(this); cuidarDoCarro(this); if (bairro) acompanharMesas(this);
    if (this.tick % 30 === 0) this.pocas = this.pocas.filter((q) => this.t - q.t < 45);
  }

  // ------------------------------------------------------------------ anotações

  evento(tipo: TipoEvento, a: number, b = -1, resto: Partial<Evento> = {}): void {
    const p = a >= 0 ? this.pessoas[a] : null, x = resto.x ?? p?.x ?? 0, z = resto.z ?? p?.z ?? 0, { bairro } = this.planta;
    this.eventos.push({ tipo, t: this.t, a, b, c: -1, y: 1, regiao: bairro ? bairro.regiaoEm(x, z) : p?.regiao ?? 0, ...resto, x, z });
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
    this.registro.push({ t: this.t, quem, papel, outro, causa: motivo, porCausaDe: base, geracao: p.geracao, regiao: p.regiao });
    this.envolvidosEm[p.regiao]++;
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
