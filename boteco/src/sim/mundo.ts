import { type Ajustes, AJUSTES_PADRAO, DT } from './parametros.ts';
import { povoarBairro } from './bairro/povoar.ts';
import { montarMoveis } from './montagem.ts';
import { quantosMoveis, quantosViram } from './objetos/lista.ts';
import type { Limite, Planta, Salao } from './planta.ts';
import { Grade } from './rota.ts';
import { Rng } from './rng.ts';
import { type Ensaio, ensaiar, prepararEnsaio } from './ensaio.ts';
import { anotarVizinhos, Vizinhanca } from './fisica/vizinhanca.ts';
import { acompanharMesas, moverObjetos, subirDegraus } from './fisica/objetos.ts';
import { moverPessoas } from './fisica/pessoas.ts';
import { type Botijao, cuidarDosBotijoes } from './ambiente/botijoes.ts';
import { bloqueioDe, type Carro, carroPerigoso, cuidarDosCarros, novosCarros } from './ambiente/carro.ts';
import type { Vidro } from './ambiente/vidros.ts';
import type { Porta } from './bairro/tipos.ts';
import { Celulas } from './celulas.ts';
import { anotarEntrada, novaContagem } from './anotacoes.ts';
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
  planta: Planta;
  /** Desavença liberada? Antes de "Iniciar" o lugar só vive a rotina. */
  incidentes?: boolean;
  ajustes?: Ajustes;
  habitantes?: number;
  /** Demonstração provocada. Só a ladeira tem os lugares dela. */
  ensaio?: Ensaio | null;
}

/** Bar cheio e o resto do bairro com gente bastante para nenhum lugar ficar vazio. */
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
  readonly rng: Rng;
  readonly grade: Grade;
  /** Índices por região: pessoas, móveis e o que fica em cima dos móveis. Refeitos no começo de cada passo. */
  readonly gentePerto: Vizinhanca; readonly moveisPerto: Vizinhanca; readonly miudosPerto: Vizinhanca;
  /** Os que viram são os primeiros da lista de objetos, depois vêm os outros móveis. Ver objetos/lista.ts. */
  readonly quantosViram: number;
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
  /** Os carros que se revezam na rua. Vazio sem trânsito. */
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
  /** A desavença que move a rodada. */
  direcao: Direcao;
  tViolencia = -99;
  tPrimeiroGolpe = -1;
  tFim = -1;
  tGol = -99;
  /** Tem móvel fora do lugar esperando alguém arrumar. */
  sujou = false;
  contagem = novaContagem();
  /** Por região: última violência e quantos estrearam na briga ali. */
  violenciaEm: number[];
  envolvidosEm: number[];
  private eventos: Evento[] = [];
  /** Saídas novas por região e vidraças ainda inteiras. Derivados de vidros. */
  private aberturas: Porta[][] = [];
  private vidrosInteiros: Planta['vidros'] = [];
  private vidrosTodos: Celulas<Limite & { i: number }>;
  private vidrosPerto!: Celulas<Planta['vidros'][number]>;

  constructor(semente: number, opcoes: OpcoesMundo) {
    this.semente = semente >>> 0;
    this.incidentes = opcoes.incidentes ?? true;
    this.ajustes = { ...AJUSTES_PADRAO, ...opcoes.ajustes };
    this.planta = opcoes.planta;
    const { bairro } = this.planta, { regioes } = bairro;
    this.violenciaEm = regioes.map(() => -99); this.envolvidosEm = regioes.map(() => 0);
    this.vidrosTodos = new Celulas(
      this.planta.vidros.map((v, i) => ({
        i, x0: v.x0 - PERTO_DO_VIDRO, x1: v.x1 + PERTO_DO_VIDRO, z0: v.z0 - PERTO_DO_VIDRO, z1: v.z1 + PERTO_DO_VIDRO
      })),
      this.planta.limite, 2
    );
    this.vidros = this.planta.vidros.map(() => ({ quebrado: false, trinca: 0, t: -1, autor: -1 })); this.recontarVidros();
    this.botijoes = this.ajustes.perigos >= 0.5
      ? this.planta.botijoes.map((b) => ({ ...b, y: this.chao(b.x, b.z), estado: 'inteiro', autor: -1, tEstoura: Infinity }))
      : [];
    this.rng = new Rng(this.semente);
    this.objetos = montarMoveis(this.planta);
    this.quantosViram = quantosViram(this.objetos); this.quantosMoveis = quantosMoveis(this.objetos);
    this.gentePerto = new Vizinhanca(this.planta.limite); this.moveisPerto = new Vizinhanca(this.planta.limite);
    this.miudosPerto = new Vizinhanca(this.planta.limite);
    this.pessoas = povoarBairro(this, bairro, opcoes.habitantes ?? HABITANTES_DO_BAIRRO);
    if (this.planta.rodados.length) this.rodados = criarRodados(this, this.planta.rodados);
    this.grade = new Grade(this.planta); this.atualizarGrade();
    this.direcao = novaDirecao(this, 0);
    if (this.ajustes.transito >= 0.5) { this.carros = novosCarros(this); ocuparCarros(this); }
    this.ensaio = opcoes.ensaio ?? null;
    if (this.ensaio) prepararEnsaio(this, this.ensaio);
    if (this.ajustes.tiroteio >= 0.5) armar(this);
  }

  salao(p: Pessoa): Salao { return this.planta.saloes[p.salao]; }
  /** O salão em que a pessoa está pisando, ou null na rua e nos outros comércios. */
  salaoAtual(p: Pessoa): Salao | null { return this.planta.saloes[p.regiao] ?? null; }
  /** Segundos desde a última violência por perto. A briga do bar não para a padaria. */
  semViolenciaHa(p: Pessoa): number { return this.t - this.violenciaEm[p.regiao]; }
  anotarViolencia(x: number, z: number): void { this.violenciaEm[this.planta.bairro.regiaoEm(x, z)] = this.t; }

  /** Altura do chão neste ponto. */
  chao(x: number, z: number): number { return this.planta.relevo.altura(x, z); }
  /** Dá para um corpo passar em linha reta, sem parede nem vidro inteiro no meio? Não olha a altura. */
  passa(x0: number, z0: number, x1: number, z1: number): boolean {
    return this.planta.semParede(x0, z0, x1, z1) && !this.vidrosPerto.algum(x0, z0, x1, z1, cruza);
  }
  /** Dá para um braço ou um corpo chegar lá em linha reta? Vidro inteiro deixa ver, mas não passar. Entre dois andares, ninguém alcança. */
  alcanca(x0: number, z0: number, x1: number, z1: number): boolean {
    return Math.abs(this.chao(x0, z0) - this.chao(x1, z1)) < ALCANCE_VERTICAL && this.passa(x0, z0, x1, z1);
  }
  vidrosEm(x: number, z: number): readonly { i: number }[] { return this.vidrosTodos.em(x, z); }
  caminhada(de: { x: number; z: number }, ate: { x: number; z: number }): { d: number; por: { x: number; z: number } } {
    return this.planta.bairro.caminhada(de, ate, this.aberturas);
  }
  /** Uma vidraça quebrou: vira passagem para quem anda e para quem foge. */
  abrirVidro(_i: number): void { this.recontarVidros(); this.atualizarGrade(); }
  recontarVidros(): void {
    this.vidrosInteiros = this.planta.vidros.filter((_, i) => !this.vidros[i].quebrado);
    this.vidrosPerto = new Celulas(this.vidrosInteiros, this.planta.limite, 4);
    this.aberturas = this.planta.bairro.regioes.map(
      (_, r) => this.planta.vidros.filter((v, i) => this.vidros[i].quebrado && v.liga.includes(r)).map((v) => ({
        x: (v.x0 + v.x1) / 2, z: (v.z0 + v.z1) / 2, largura: Math.max(v.x1 - v.x0, v.z1 - v.z0)
      }))
    );
  }
  private atualizarGrade(): void {
    this.grade.atualizar(
      this.objetos, this.vidrosInteiros, this.botijoes,
      [...this.carros.flatMap(bloqueioDe), ...this.rodados.flatMap(bloqueioDoRodado), ...this.chamas.map(bloqueioDaChama)]
    );
  }
  /** Algo ainda vai acontecer sozinho. A rodada não acaba antes disso. */
  get perigoAtivo(): boolean {
    return this.botijoes.some((b) => b.estado === 'vazando')
      || this.carros.some(carroPerigoso) || this.rodados.some(rodadoPerigoso) || this.chamas.length > 0
      || this.tiros.length > 0;
  }

  /** Avança exatamente 1/60 s. */
  passo(): void {
    this.t += DT; this.tick++;
    const { bairro } = this.planta;
    for (const p of this.pessoas) {
      p.mx += (p.x - p.px - p.mx) * 0.06; p.mz += (p.z - p.pz - p.mz) * 0.06; p.px = p.x; p.py = p.y; p.pz = p.z;
      p.pdir = p.dir; p.regiao = bairro.regiaoEm(p.x, p.z);
    }
    for (const o of this.objetos) { o.px = o.x; o.py = o.y; o.pz = o.z; o.prot = o.rot; o.ptomb = o.tomb; }
    anotarVizinhos(this);
    if (this.tick % 20 === 0) this.atualizarGrade();
    if (this.ensaio) ensaiar(this);
    dirigir(this);
    for (const p of this.pessoas) agir(this, p);
    if (this.chamas.length || this.brigada) { cuidarDosBombeiros(this); cuidarDoFogo(this); }
    moverPessoas(this);
    moverObjetos(this);
    if (this.rodados.length) moverRodados(this);
    if (this.tiros.length) moverTiros(this);
    cuidarDosBotijoes(this); cuidarDosCarros(this); subirDegraus(this); acompanharMesas(this);
    if (this.tick % 30 === 0) this.pocas = this.pocas.filter((q) => this.t - q.t < 45);
  }

  evento(tipo: TipoEvento, a: number, b = -1, resto: Partial<Evento> = {}): void {
    const p = a >= 0 ? this.pessoas[a] : null, x = resto.x ?? p?.x ?? 0, z = resto.z ?? p?.z ?? 0, { bairro } = this.planta;
    this.eventos.push({ tipo, t: this.t, a, b, c: -1, y: 1 + this.chao(x, z), regiao: bairro.regiaoEm(x, z), ...resto, x, z });
  }
  drenar(): Evento[] { const e = this.eventos; this.eventos = []; return e; }

  estado(p: Pessoa, e: Estado, dur = 0): void {
    if (p.carona.quer >= 0 || p.carona.em >= 0) deixarOBanco(this, p, e); p.estado = e; p.tEstado = 0; p.dur = dur;
  }
  olhar(p: Pessoa, x: number, z: number): void { if (hyp(x - p.x, z - p.z) > 0.05) p.dirAlvo = angulo(x - p.x, z - p.z); }

  /** Registra participação direta: deu ou recebeu golpe ou impacto de objeto. */
  envolver(quem: number, papel: 'deu' | 'recebeu', outro: number, causa: Causa): void { anotarEntrada(this, quem, papel, outro, causa); }

  /** Impressão digital do estado, para comparar rodadas com a mesma semente. */
  assinatura(): string { return assinar(this.tick, this.pessoas, this.objetos); }
}
