import { type Ajustes, AJUSTES_PADRAO, DT } from './parametros.ts';
import { ELENCO } from './elenco.ts';
import { povoarBairro } from './bairro/povoar.ts';
import { montarMoveis, montarPessoas } from './montagem.ts';
import { BOTECO, type Limite, type Planta, type Salao } from './planta.ts';
import { Grade } from './rota.ts';
import { Rng } from './rng.ts';
import { type Ensaio, ensaiar, prepararEnsaio } from './ensaio.ts';
import { Vizinhanca } from './fisica/vizinhanca.ts';
import { acompanharMesas, moverObjetos, subirDegraus } from './fisica/objetos.ts';
import { moverPessoas } from './fisica/pessoas.ts';
import { type Botijao, cuidarDosBotijoes } from './ambiente/botijoes.ts';
import { bloqueioDe, type Carro, carroPerigoso, cuidarDosCarros, novosCarros } from './ambiente/carro.ts';
import type { Vidro } from './ambiente/vidros.ts';
import type { Porta } from './bairro/tipos.ts';
import { Celulas } from './celulas.ts';
import { assinar } from './assinatura.ts';
import { cruza } from './geometria.ts';
import { ALCANCE_VERTICAL } from './relevo.ts';
import { agir } from './regras/comportamento.ts';
import { type Direcao, dirigir, novaDirecao } from './regras/incidentes.ts';
import { type Brigada, cuidarDosBombeiros } from './fogo/bombeiros.ts';
import { bloqueioDaChama, type Chama, cuidarDoFogo } from './fogo/chama.ts';
import { bloqueioDoRodado, moverRodados, rodadoPerigoso } from './rodas/movimento.ts';
import { criarRodados, type Rodado } from './rodas/rodado.ts';
import { ocuparCarros } from './volante/inicio.ts';
import { deixarOBanco } from './volante/saida.ts';
import { armar, moverTiros, type Tiro } from './tiroteio/tiro.ts';
import type { Causa, Entrada, Estado, Evento, Fase, Morte, Objeto, Pessoa, Poca, TipoEvento } from './tipos.ts';
import { angulo, hyp } from './util.ts';

export interface OpcoesMundo {
  /** Desavença liberada? Antes de "Iniciar" o boteco só vive a rotina. */
  incidentes?: boolean;
  ajustes?: Ajustes;
  planta?: Planta;
  habitantes?: number;
  rotas?: Rotas;
  /** Demonstração provocada, só na ladeira. */
  ensaio?: Ensaio | null;
}

/** natural: quem foge escolhe só pela própria pele. novas: entre rotas quase iguais, prefere regiões tranquilas. Só vale no quarteirão. */
export type Rotas = 'natural' | 'novas';

/** Boteco cheio e o resto do quarteirão com gente bastante para nenhum lugar ficar vazio. */
export const HABITANTES_DO_BAIRRO = 120;
const PERTO_DO_VIDRO = 1.2; // folga do índice: o maior corpo e o quanto um vidro empurra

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
  /** A briga e a propagação da versão 6. Só existem onde há relevo; nos mapas antigos nunca ligam. */
  readonly briga: boolean; readonly espalha: boolean;
  /** Moradores ao volante, da versão 7. */
  readonly motoristas: boolean;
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
  /** Qual demonstração está sendo provocada. null em toda rodada de verdade. */
  readonly ensaio: Ensaio | null;
  /** Os carros que se revezam na rua. No quarteirão é um só; vazio sem trânsito. */
  carros: Carro[] = [];
  /** Cadeiras de rodas e carrinhos. */
  rodados: Rodado[] = [];
  /** Fogo aceso agora, e os bombeiros que vieram por causa dele. */
  chamas: Chama[] = [];
  brigada: Brigada | null = null;
  tiros: Tiro[] = [];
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
  contagem = { golpes: 0, errados: 0, arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, garrafas: 0, apagoes: 0, mortes: 0, fugas: 0, escaparam: 0, desistencias: 0, separacoes: 0, escorregoes: 0, tropecos: 0, emCadeia: 0, pancadas: 0, agarroes: 0, jogados: 0, bloqueios: 0, vidros: 0, explosoes: 0, atropelamentos: 0, capotagens: 0, despencaram: 0, rolaram: 0, noCarro: 0, quedasAltas: 0, rodadas: 0, empurradas: 0, chamas: 0, molhados: 0, tiros: 0, baleados: 0, esquivas: 0, voadoras: 0, cadeiradas: 0, socorros: 0, embarques: 0, desembarques: 0, fugasDeCarro: 0, cuspidos: 0 };
  /** Por região: última violência e quantos estrearam na briga ali. */
  violenciaEm: number[];
  envolvidosEm: number[];
  private eventos: Evento[] = [];
  /** Saídas novas por região e vidraças ainda inteiras. Derivados de vidros. */
  private aberturas: Porta[][] = [];
  private vidrosInteiros: Planta['vidros'] = [];
  private vidrosTodos: Celulas<Limite & { i: number }>;
  private vidrosPerto!: Celulas<Planta['vidros'][number]>;

  constructor(semente: number, opcoes: OpcoesMundo = {}) {
    this.semente = semente >>> 0;
    this.incidentes = opcoes.incidentes ?? true;
    this.ajustes = { ...AJUSTES_PADRAO, ...opcoes.ajustes };
    this.planta = opcoes.planta ?? BOTECO;
    this.rotas = opcoes.rotas ?? 'natural';
    this.briga = !!this.planta.relevo && this.ajustes.briga >= 0.5; this.espalha = !!this.planta.relevo && this.ajustes.espalha >= 0.5; this.motoristas = !!this.planta.relevo && this.ajustes.transito >= 0.5 && this.ajustes.motoristas >= 0.5;
    const regioes = this.planta.bairro?.regioes ?? this.planta.saloes;
    this.violenciaEm = regioes.map(() => -99); this.envolvidosEm = regioes.map(() => 0);
    this.vidrosTodos = new Celulas(this.planta.vidros.map((v, i) => ({ i, x0: v.x0 - PERTO_DO_VIDRO, x1: v.x1 + PERTO_DO_VIDRO, z0: v.z0 - PERTO_DO_VIDRO, z1: v.z1 + PERTO_DO_VIDRO })), this.planta.limite, 2);
    this.vidros = this.planta.vidros.map(() => ({ quebrado: false, trinca: 0, t: -1, autor: -1 })); this.recontarVidros();
    this.botijoes = this.ajustes.perigos >= 0.5 ? this.planta.botijoes.map((b) => ({ ...b, y: this.chao(b.x, b.z), estado: 'inteiro', autor: -1, tEstoura: Infinity })) : [];
    this.rng = new Rng(this.semente);
    this.objetos = montarMoveis(this.planta);
    this.quantosMoveis = this.objetos.findIndex((o) => o.tipo === 'garrafa');
    this.gentePerto = new Vizinhanca(this.planta.limite); this.moveisPerto = new Vizinhanca(this.planta.limite);
    const { bairro } = this.planta;
    this.pessoas = bairro ? povoarBairro(this, bairro, opcoes.habitantes ?? HABITANTES_DO_BAIRRO) : montarPessoas(this, opcoes.habitantes ?? ELENCO.length);
    if (this.planta.rodados.length) this.rodados = criarRodados(this, this.planta.rodados);
    this.grade = new Grade(this.planta);
    this.atualizarGrade();
    this.direcoes = this.planta.origens.map((i) => novaDirecao(this, i));
    if (this.planta.bairro && this.ajustes.transito >= 0.5) this.carros = novosCarros(this);
    if (this.motoristas) ocuparCarros(this);
    this.ensaio = this.planta.relevo ? opcoes.ensaio ?? null : null;
    if (this.ensaio) prepararEnsaio(this, this.ensaio);
    if (this.planta.relevo && this.ajustes.tiroteio >= 0.5) armar(this);
  }

  get carro(): Carro | null { return this.carros[0] ?? null; }
  get direcao(): Direcao { return this.direcoes[0]; }
  /** A desavença ligada a esta pessoa. No quarteirão há uma só para todo mundo. */
  direcaoDe(p: Pessoa): Direcao { return this.direcoes[this.planta.bairro ? 0 : p.salao]; }
  salao(p: Pessoa): Salao { return this.planta.saloes[p.salao]; }
  /** O salão em que a pessoa está pisando, ou null na rua e nos outros comércios. */
  salaoAtual(p: Pessoa): Salao | null { return this.planta.saloes[p.regiao] ?? null; }
  /** Segundos desde a última violência por perto. No quarteirão, a briga do bar não para a padaria. */
  semViolenciaHa(p: Pessoa): number { return this.t - (this.planta.bairro ? this.violenciaEm[p.regiao] : this.tViolencia); }
  anotarViolencia(x: number, z: number): void { const { bairro } = this.planta; if (bairro) this.violenciaEm[bairro.regiaoEm(x, z)] = this.t; }

  /** Altura do chão neste ponto. */
  chao(x: number, z: number): number { return this.planta.relevo ? this.planta.relevo.altura(x, z) : 0; }
  /** Dá para um corpo passar em linha reta, sem parede nem vidro inteiro no meio? Não olha a altura. */
  passa(x0: number, z0: number, x1: number, z1: number): boolean { return this.planta.semParede(x0, z0, x1, z1) && !this.vidrosPerto.algum(x0, z0, x1, z1, cruza); }
  /** Dá para um braço ou um corpo chegar lá em linha reta? Vidro inteiro deixa ver, mas não deixa passar. Entre dois andares, ninguém alcança ninguém. */
  alcanca(x0: number, z0: number, x1: number, z1: number): boolean { return (!this.planta.relevo || Math.abs(this.chao(x0, z0) - this.chao(x1, z1)) < ALCANCE_VERTICAL) && this.passa(x0, z0, x1, z1); }
  vidrosEm(x: number, z: number): readonly { i: number }[] { return this.vidrosTodos.em(x, z); }
  caminhada(de: { x: number; z: number }, ate: { x: number; z: number }): { d: number; por: { x: number; z: number } } { return this.planta.bairro!.caminhada(de, ate, this.aberturas); }
  /** Uma vidraça quebrou: vira passagem para quem anda e para quem foge. */
  abrirVidro(_i: number): void { this.recontarVidros(); this.atualizarGrade(); }
  recontarVidros(): void {
    this.vidrosInteiros = this.planta.vidros.filter((_, i) => !this.vidros[i].quebrado);
    this.vidrosPerto = new Celulas(this.vidrosInteiros, this.planta.limite, 4);
    this.aberturas = (this.planta.bairro?.regioes ?? []).map((_, r) => this.planta.vidros.filter((v, i) => this.vidros[i].quebrado && v.liga.includes(r)).map((v) => ({ x: (v.x0 + v.x1) / 2, z: (v.z0 + v.z1) / 2, largura: Math.max(v.x1 - v.x0, v.z1 - v.z0) })));
  }
  private atualizarGrade(): void { this.grade.atualizar(this.objetos, this.vidrosInteiros, this.botijoes, [...this.carros.flatMap(bloqueioDe), ...this.rodados.flatMap(bloqueioDoRodado), ...this.chamas.map(bloqueioDaChama)]); }
  /** Algo ainda vai acontecer sozinho. A rodada não acaba antes disso. */
  get perigoAtivo(): boolean { return this.botijoes.some((b) => b.estado === 'vazando') || this.carros.some(carroPerigoso) || this.rodados.some(rodadoPerigoso) || this.chamas.length > 0 || this.tiros.length > 0; }

  /** Avança exatamente 1/60 s. */
  passo(): void {
    this.t += DT; this.tick++;
    const { bairro } = this.planta;
    for (const p of this.pessoas) { p.mx += (p.x - p.px - p.mx) * 0.06; p.mz += (p.z - p.pz - p.mz) * 0.06; p.px = p.x; p.py = p.y; p.pz = p.z; p.pdir = p.dir; if (bairro) p.regiao = bairro.regiaoEm(p.x, p.z); }
    for (const o of this.objetos) { o.px = o.x; o.py = o.y; o.pz = o.z; o.prot = o.rot; o.ptomb = o.tomb; }
    this.gentePerto.anotar(this.pessoas); this.moveisPerto.anotar(this.objetos, this.quantosMoveis);
    if (this.tick % 20 === 0) this.atualizarGrade();
    if (this.ensaio) ensaiar(this);
    dirigir(this);
    for (const p of this.pessoas) agir(this, p);
    if (this.chamas.length || this.brigada) { cuidarDosBombeiros(this); cuidarDoFogo(this); }
    moverPessoas(this);
    moverObjetos(this);
    if (this.rodados.length) moverRodados(this);
    if (this.tiros.length) moverTiros(this);
    cuidarDosBotijoes(this); cuidarDosCarros(this); if (this.planta.assenta) subirDegraus(this); if (bairro) acompanharMesas(this);
    if (this.tick % 30 === 0) this.pocas = this.pocas.filter((q) => this.t - q.t < 45);
  }

  evento(tipo: TipoEvento, a: number, b = -1, resto: Partial<Evento> = {}): void {
    const p = a >= 0 ? this.pessoas[a] : null, x = resto.x ?? p?.x ?? 0, z = resto.z ?? p?.z ?? 0, { bairro } = this.planta;
    this.eventos.push({ tipo, t: this.t, a, b, c: -1, y: 1 + this.chao(x, z), regiao: bairro ? bairro.regiaoEm(x, z) : p?.regiao ?? 0, ...resto, x, z });
  }
  drenar(): Evento[] { const e = this.eventos; this.eventos = []; return e; }

  estado(p: Pessoa, e: Estado, dur = 0): void { if (p.carona.quer >= 0 || p.carona.em >= 0) deixarOBanco(this, p, e); p.estado = e; p.tEstado = 0; p.dur = dur; }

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
  assinatura(): string { return assinar(this.tick, this.pessoas, this.objetos); }
}
