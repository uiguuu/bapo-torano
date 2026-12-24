import * as T from 'three';
import { alturaCorpo } from '../sim/estados.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import { QUANTOS_BOMBEIROS } from '../sim/fogo/bombeiros.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Planta } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { Camera } from './camera.ts';
import { type Cenario, criarBoteco, deUmaVez, type Montagem } from './cenario.ts';
import { Efeitos } from './efeitos/efeitos.ts';
import { Impulso } from './impulso.ts';
import { Luzes } from './luzes.ts';
import { MAT } from './malha.ts';
import { type AcharMao, Moveis, type Vista } from './moveis.ts';
import { criarPatio } from './patio.ts';
import { criarQuarteirao } from './quarteirao/quarteirao.ts';
import { montarLadeira } from './ladeira/ladeira.ts';
import { montarVila } from './vila/vila.ts';
import { MODELO_PADRAO, type NomeModelo } from './modelos/catalogo.ts';
import { type Grossura, Pixel } from './pixel/pixel.ts';
import { Personagens } from './personagens.ts';
import { Sombra } from './sombra.ts';

/** Distância máxima, em pixels, entre o clique e o morador. */
const RAIO_CLIQUE = 46;
/** Abaixo destes pixels por metro, a borda arredondada de um móvel tem menos de um pixel. */
const DE_LONGE = 60;
/** Abaixo destes pixels do desenho por metro, o Bapinho simples ocupa os mesmos pixels que o inteiro. Só volta ao inteiro um pouco depois, para não ficar trocando na beirada. */
const PEQUENO = 14, VOLTA = 1.1;
/** O que se alivia num computador fraco, um nível somado ao outro: a sombra de quem se mexe em quadros alternados, a folha de sombra pela metade, e o Bapinho simples também de meia distância. */
const ALIVIOS = [{ cada: 1, folha: 1, pequeno: PEQUENO }, { cada: 2, folha: 1, pequeno: PEQUENO }, { cada: 2, folha: 0.5, pequeno: PEQUENO }, { cada: 2, folha: 0.5, pequeno: PEQUENO * 1.9 }];
export const ULTIMO_ALIVIO = ALIVIOS.length - 1;
const PEQUENOS = { boteco: criarBoteco, patio: criarPatio, quarteirao: criarQuarteirao }, GRANDES: Partial<Record<Planta['nome'], (p: Planta) => Montagem>> = { ladeira: montarLadeira, vila: montarVila };
const erguer = (p: Planta): Cenario => { const partes = GRANDES[p.nome]; return partes ? deUmaVez(partes(p)) : PEQUENOS[p.nome as keyof typeof PEQUENOS](p); };

/**
 * Tudo que aparece em 3D. Recebe um Mundo e desenha; nunca o altera.
 * O jogo e as medições de desempenho usam este mesmo palco.
 */
export class Palco {
  readonly render: T.WebGLRenderer;
  readonly camera: Camera;
  /** A sombra do que está parado fica guardada. */
  readonly sombra: Sombra;
  /** O que um impacto raro faz com a câmera. A intensidade é escolha de quem assiste. */
  readonly impulso = new Impulso();
  private cena = new T.Scene();
  private luzes = new Luzes();
  private efeitos = new Efeitos((id, f, golpe) => this.gente?.amassar(id, f, golpe));
  private planta: Planta | null = null;
  private cenario: Cenario | null = null;
  private gente: Personagens | null = null;
  private moveis: Moveis | null = null;
  private pixel: Pixel | null = null;
  /** Pixel aceita desenhos nítidos por cima da cena. O jogo não usa; o laboratório de física, que copia aquele arquivo, usa. */
  private porCima = new T.Group();
  private _modelo: NomeModelo = MODELO_PADRAO;
  /** Não desenhar o que está fora do quadro e simplificar os móveis de longe. Desligar serve para comparar. */
  economia = true;
  /** Bonecos em 12 quadros por segundo. Câmera, carros e o que voa continuam lisos, e a simulação nem fica sabendo. */
  poucosQuadros = true;
  /** Pixels do desenho por metro abaixo dos quais vai o Bapinho simples. 0 desliga. */
  pequeno = PEQUENO;
  private vista: Vista = { ve: (x, y, z) => !this.economia || this.camera.ve(x, y, z), longe: false, mudou: (id) => this.gente!.mudou(id) };
  private acharMao: AcharMao = (id, pos, giro) => this.gente!.maoDireita(id, pos, giro);

  constructor(canvas: HTMLCanvasElement, planta: Planta) {
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.camera = new Camera(planta); this.efeitos.impacto = (f, x, y, z) => { if (this.camera.ve(x, y, z, 0)) this.impulso.pedir(f); };
    this.cena.add(this.luzes.grupo, this.efeitos.grupo); this.sombra = new Sombra(this.render, this.cena, this.luzes);
  }

  /** Prepara a cena para uma rodada nova. Só refaz o cenário se a planta mudou, e só o que mudou se o mapa é o mesmo. */
  montar(m: Mundo): void {
    if (this.planta !== m.planta && this.planta?.nome === m.planta.nome && this.cenario?.trocar) { this.cenario.trocar(m.planta, (g, menos) => this.tirar(g, menos)); this.planta = m.planta; }
    if (this.planta !== m.planta) this.mudar(m.planta, erguer(m.planta));
    if (this.moveis) { this.cena.remove(this.moveis.grupo); this.moveis.descartar(); }
    this.moveis = new Moveis(m.objetos); this.cena.add(this.moveis.grupo);
    this.vestir(m); this.efeitos.limpar(); this.impulso.limpar(); this.efeitos.situar(m.planta);
  }
  private mudar(planta: Planta, cenario: Cenario): void {
    if (this.cenario) this.tirar(this.cenario.grupo);
    this.cenario = cenario; this.cena.add(cenario.grupo);
    this.luzes.enquadrar(planta.limite); this.camera.trocarPlanta(planta); this.planta = planta;
  }
  /** Só na abertura: ergue um mapa grande em pedaços, com uma folga entre eles. O montar encontra o cenário pronto. */
  async adiantar(planta: Planta, folga: () => Promise<void>): Promise<void> {
    const partes = GRANDES[planta.nome]?.(planta); if (!partes) return;
    for (;;) { const p = partes.next(); if (p.done) { this.mudar(planta, p.value); return; } await folga(); }
  }
  /** Só na abertura: manda a cena para a placa aos poucos, sem mostrar nada, para o primeiro quadro de verdade não travar a página. */
  async aquecer(folga: () => Promise<void>): Promise<void> {
    if (!this.pixel) return;
    await this.pixel.compilar(this.render, this.cena, this.camera.cam); await folga();
    // As lâmpadas do cenário ficam sempre acesas: com uma luz a menos, a placa prepararia sombreadores que o jogo nunca usa.
    const comLuz = new Set<T.Object3D>(); this.cena.traverse((o) => { if (o instanceof T.Light) { comLuz.add(o); o.traverseAncestors((p) => comLuz.add(p)); } });
    // Um grupo que só junta outros grupos, como o dos lugares da vila, também vai pedaço por pedaço.
    const soJunta = (o: T.Object3D) => o.children.length > 1 && o.children.every((f) => f instanceof T.Group), abrir = (o: T.Object3D): T.Object3D[] => (o === this.cenario!.grupo || comLuz.has(o) || soJunta(o) ? o.children.flatMap(abrir) : [o]), partes = abrir(this.cena).filter((o) => o.visible);
    for (const p of partes) p.visible = false;
    for (const p of partes) { p.visible = true; this.pixel.ensaiar(this.render, this.cena, this.camera.cam); p.visible = false; await folga(); }
    for (const p of partes) p.visible = true;
  }

  get modelo(): NomeModelo { return this._modelo; }
  /** Troca a aparência de todos no meio da rodada. A simulação nem fica sabendo. */
  trocarModelo(nome: NomeModelo, m: Mundo): void {
    if (nome === this._modelo) return;
    this._modelo = nome; this.vestir(m);
    for (let i = 0; i < 40; i++) this.gente!.atualizar(m, 1, 1 / 60); // quem está no chão já aparece deitado
  }
  private vestir(m: Mundo): void {
    if (this.gente) { this.cena.remove(this.gente.grupo); this.gente.descartar(); }
    this.gente = new Personagens(m.pessoas.length + (m.planta.relevo ? QUANTOS_BOMBEIROS : 0), this._modelo); this.cena.add(this.gente.grupo);
    this.gente.novaRodada(m);
  }

  /** 0 é o visual completo. Quem decide é o Folego, pelo ritmo dos quadros. */
  aliviar(nivel: number): void { const a = ALIVIOS[nivel]; this.sombra.cada = a.cada; this.luzes.nitidez(a.folha); this.pequeno = a.pequeno; }

  tamanho(w: number, h: number, proporcao: number): void {
    this.render.setPixelRatio(proporcao); this.render.setSize(w, h, false); this.camera.tamanho(w, h);
  }

  receber(e: Evento, m: Mundo): void { this.efeitos.receber(e, m); }
  /** Depois de pular no tempo: chão refeito e todo mundo já na posição, sem deslizar até ela. */
  assentar(m: Mundo, eventos: readonly Evento[]): void {
    this.impulso.limpar(); this.efeitos.refazer(m, eventos); this.gente!.novaRodada(m);
    for (let i = 0; i < 40; i++) this.gente!.atualizar(m, 1, 1 / 60);
    this.moveis!.atualizar(m, 1, 1, this.acharMao, this.vista);
  }
  /** Para o som acompanhar o capotamento que se vê. */
  set aoBater(f: Efeitos['aoBater']) { this.efeitos.aoBater = f; }
  /** Só aparência: liga e desliga na hora, sem tocar na rodada. */
  get sangue(): boolean { return this.efeitos.sangue.ligado; }
  set sangue(v: boolean) { this.efeitos.sangue.ligado = v; }
  get marcasDeSangue(): number { return this.efeitos.sangue.quantas; }
  selecionar(id: number): void { this.efeitos.marcas.selecionado = id; }

  /** Atualiza a representação. k é a fração entre o passo anterior e o atual; dt, o tempo de cena que passou. */
  atualizar(m: Mundo, k: number, dt: number): void {
    this.vista.longe = this.economia && this.camera.pixelsPorMetro < DE_LONGE;
    const ppm = this.pixelsDoDesenho; this.vista.pequenos = this.economia && ppm < this.pequeno * (this.vista.pequenos ? VOLTA : 1);
    this.gente!.poucosQuadros = this.poucosQuadros && !!this.pixel; this.gente!.atualizar(m, k, dt, this.vista); this.moveis!.atualizar(m, k, dt, this.acharMao, this.vista);
    this.efeitos.atualizar(m, k, dt, this.gente!);
    this.cenario!.atualizar(m, this.efeitos.marcas.selecionado, k);
  }
  /** Pixels do desenho por metro. No pixel art, um pixel do desenho são vários da tela. */
  private get pixelsDoDesenho(): number { const r = this.render; return (this.camera.pixelsPorMetro * r.getPixelRatio()) / (this.pixel?.escala(r.domElement.height) ?? 1); }
  /** Pixel art ou o desenho original. Só troca quem desenha o próximo quadro: rodada, câmera e cena continuam as mesmas. */
  set grossura(g: Grossura | null) { if (!g) { this.pixel?.descartar(); this.pixel = null; } else { this.pixel ??= new Pixel(); this.pixel.grossura = g; } }
  get grossura(): Grossura | null { return this.pixel?.grossura ?? null; }

  /** dt em tempo real, para a câmera responder mesmo com o jogo pausado. */
  desenhar(dt: number): void {
    this.camera.quadro(dt, this.impulso.quadro(dt)); this.luzes.acompanhar(this.camera.cam);
    if (this.pixel) this.pixel.desenhar(this.render, this.cena, this.camera.cam, this.porCima); else this.render.render(this.cena, this.camera.cam);
  }

  /** Quem está sob um ponto da tela, em pixels da página. -1 se ninguém. */
  quemEsta(m: Mundo, x: number, y: number): number {
    const v = new T.Vector3(), w = innerWidth, h = innerHeight;
    let melhor = -1, menor = RAIO_CLIQUE;
    for (const p of m.pessoas) {
      if (dandoAVolta(m, p)) continue;
      v.set(p.x, p.y + (alturaCorpo(p) - p.y) * 0.6, p.z).project(this.camera.cam);
      const d = Math.hypot(((v.x + 1) / 2) * w - x, ((1 - v.y) / 2) * h - y);
      if (d < menor) { menor = d; melhor = p.id; }
    }
    return melhor;
  }

  private tirar(g: T.Group, menos: ReadonlySet<T.Material> = new Set()): void {
    g.removeFromParent();
    g.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      for (const mat of [o.material].flat() as (T.Material & { map?: T.Texture | null })[]) if (mat !== MAT && !menos.has(mat)) { mat.map?.dispose(); mat.dispose(); }
    });
  }
  descartar(): void {
    if (this.cenario) this.tirar(this.cenario.grupo);
    this.gente?.descartar(); this.moveis?.descartar();
    this.pixel?.descartar(); this.sombra.descartar(); this.render.dispose(); this.render.forceContextLoss();
  }
}
