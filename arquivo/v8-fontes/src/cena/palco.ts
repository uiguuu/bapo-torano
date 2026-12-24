import * as T from 'three';
import { alturaCorpo } from '../sim/estados.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import { QUANTOS_BOMBEIROS } from '../sim/fogo/bombeiros.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Planta } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { Ajudas } from './ajudas/ajudas.ts';
import { Camera } from './camera.ts';
import { type Cenario, criarBoteco } from './cenario.ts';
import { Efeitos } from './efeitos/efeitos.ts';
import { Impulso } from './impulso.ts';
import { Luzes } from './luzes.ts';
import { MAT } from './malha.ts';
import { type AcharMao, Moveis, type Vista } from './moveis.ts';
import { criarPatio } from './patio.ts';
import { criarQuarteirao } from './quarteirao/quarteirao.ts';
import { criarLadeira } from './ladeira/ladeira.ts';
import { MODELO_PADRAO, type NomeModelo } from './modelos/catalogo.ts';
import { type Grossura, Pixel } from './pixel/pixel.ts';
import { Personagens } from './personagens.ts';

/** Distância máxima, em pixels, entre o clique e o morador. */
const RAIO_CLIQUE = 46;
/** Movimento em poucos quadros, só no pixel art: a cena muda tantas vezes por segundo. A câmera e a simulação continuam no ritmo de sempre. */
const POUCOS = 12;
/** Abaixo destes pixels por metro, a borda arredondada de um móvel tem menos de um pixel. */
const DE_LONGE = 60;

/**
 * Tudo que aparece em 3D. Recebe um Mundo e desenha; nunca o altera.
 * O jogo e as medições de desempenho usam este mesmo palco.
 */
export class Palco {
  readonly render: T.WebGLRenderer;
  readonly camera: Camera;
  readonly ajudas = new Ajudas();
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
  private _modelo: NomeModelo = MODELO_PADRAO;
  /** Não desenhar o que está fora do quadro e simplificar os móveis de longe. Desligar serve para comparar. */
  economia = true;
  poucosQuadros = false;
  /** Tempo de cena que ainda não foi desenhado. */
  private guardado = 0;
  private vista: Vista = { ve: (x, y, z) => !this.economia || this.camera.ve(x, y, z), longe: false };
  private acharMao: AcharMao = (id, pos, giro) => this.gente!.maoDireita(id, pos, giro);

  constructor(canvas: HTMLCanvasElement, planta: Planta) {
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.camera = new Camera(planta); this.efeitos.impacto = (f, x, y, z) => { if (this.camera.ve(x, y, z, 0)) this.impulso.pedir(f); };
    this.cena.add(this.luzes.grupo, this.efeitos.grupo, this.ajudas.grupo);
  }

  /** Prepara a cena para uma rodada nova. Só refaz o cenário se a planta mudou. */
  montar(m: Mundo): void {
    if (this.planta !== m.planta) {
      if (this.cenario) this.tirar(this.cenario.grupo);
      this.cenario = { boteco: criarBoteco, patio: criarPatio, quarteirao: criarQuarteirao, ladeira: criarLadeira }[m.planta.nome](m.planta);
      this.cena.add(this.cenario.grupo);
      this.luzes.enquadrar(m.planta.limite); this.camera.trocarPlanta(m.planta);
      this.planta = m.planta;
    }
    if (this.moveis) { this.cena.remove(this.moveis.grupo); this.moveis.descartar(); }
    this.moveis = new Moveis(m.objetos); this.cena.add(this.moveis.grupo);
    this.vestir(m); this.efeitos.limpar(); this.impulso.limpar(); this.efeitos.situar(m.planta); this.ajudas.limpar();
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

  tamanho(w: number, h: number, proporcao: number): void {
    this.render.setPixelRatio(proporcao); this.render.setSize(w, h, false); this.camera.tamanho(w, h);
  }

  receber(e: Evento, m: Mundo): void { this.efeitos.receber(e, m); this.ajudas.receber(e, m); }
  /** Depois de pular no tempo: chão refeito e todo mundo já na posição, sem deslizar até ela. */
  assentar(m: Mundo, eventos: readonly Evento[]): void {
    this.impulso.limpar(); this.efeitos.refazer(m, eventos); this.ajudas.limpar(); this.gente!.novaRodada(m);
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
    if (this.poucosQuadros && this.pixel && dt > 0) { this.guardado += dt; if (this.guardado < 1 / POUCOS - 1e-6) return; dt = this.guardado; }
    this.guardado = 0;
    this.vista.longe = this.economia && this.camera.pixelsPorMetro < DE_LONGE;
    this.gente!.atualizar(m, k, dt, this.vista); this.moveis!.atualizar(m, k, dt, this.acharMao, this.vista);
    this.efeitos.atualizar(m, k, dt); this.ajudas.atualizar(m, k, dt);
    this.cenario!.atualizar(m, this.efeitos.marcas.selecionado, k);
  }
  /** Pixel art ou o desenho original. Só troca quem desenha o próximo quadro: rodada, câmera e cena continuam as mesmas. */
  set grossura(g: Grossura | null) { if (!g) { this.pixel?.descartar(); this.pixel = null; } else { this.pixel ??= new Pixel(); this.pixel.grossura = g; } }
  get grossura(): Grossura | null { return this.pixel?.grossura ?? null; }

  /** dt em tempo real, para a câmera responder mesmo com o jogo pausado. */
  desenhar(dt: number): void {
    this.camera.quadro(dt, this.impulso.quadro(dt));
    if (this.pixel) this.pixel.desenhar(this.render, this.cena, this.camera.cam, this.ajudas.grupo); else this.render.render(this.cena, this.camera.cam);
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

  private tirar(g: T.Group): void {
    this.cena.remove(g);
    g.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      for (const mat of [o.material].flat() as (T.Material & { map?: T.Texture | null })[]) if (mat !== MAT) { mat.map?.dispose(); mat.dispose(); }
    });
  }
  descartar(): void {
    if (this.cenario) this.tirar(this.cenario.grupo);
    this.gente?.descartar(); this.moveis?.descartar();
    this.pixel?.descartar(); this.render.dispose(); this.render.forceContextLoss();
  }
}
