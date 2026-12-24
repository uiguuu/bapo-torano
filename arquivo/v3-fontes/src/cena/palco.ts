import * as T from 'three';
import { alturaCorpo } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Planta } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { Ajudas } from './ajudas/ajudas.ts';
import { Camera } from './camera.ts';
import { type Cenario, criarBoteco } from './cenario.ts';
import { Efeitos } from './efeitos/efeitos.ts';
import { Luzes } from './luzes.ts';
import { type AcharMao, Moveis } from './moveis.ts';
import { criarPatio } from './patio.ts';
import { MODELO_PADRAO, type NomeModelo } from './modelos/catalogo.ts';
import { Personagens } from './personagens.ts';

/** Distância máxima, em pixels, entre o clique e o morador. */
const RAIO_CLIQUE = 46;

/**
 * Tudo que aparece em 3D. Recebe um Mundo e desenha; nunca o altera.
 * O jogo e as medições de desempenho usam este mesmo palco.
 */
export class Palco {
  readonly render: T.WebGLRenderer;
  readonly camera: Camera;
  readonly ajudas = new Ajudas();
  private cena = new T.Scene();
  private luzes = new Luzes();
  private efeitos = new Efeitos((id, f) => this.gente?.amassar(id, f));
  private planta: Planta | null = null;
  private cenario: Cenario | null = null;
  private gente: Personagens | null = null;
  private moveis: Moveis | null = null;
  private _modelo: NomeModelo = MODELO_PADRAO;
  private acharMao: AcharMao = (id, pos, giro) => this.gente!.maoDireita(id, pos, giro);

  constructor(canvas: HTMLCanvasElement, planta: Planta) {
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.camera = new Camera(planta);
    this.cena.add(this.luzes.grupo, this.efeitos.grupo, this.ajudas.grupo);
  }

  /** Prepara a cena para uma rodada nova. Só refaz o cenário se a planta mudou. */
  montar(m: Mundo): void {
    if (this.planta !== m.planta) {
      if (this.cenario) this.tirar(this.cenario.grupo);
      this.cenario = m.planta.nome === 'boteco' ? criarBoteco() : criarPatio(m.planta);
      this.cena.add(this.cenario.grupo);
      this.luzes.enquadrar(m.planta.limite); this.camera.trocarPlanta(m.planta);
      this.planta = m.planta;
    }
    if (this.moveis) { this.cena.remove(this.moveis.grupo); this.moveis.descartar(); }
    this.moveis = new Moveis(m.objetos); this.cena.add(this.moveis.grupo);
    this.vestir(m); this.efeitos.limpar(); this.efeitos.sangue.limite = m.planta.limite; this.ajudas.limpar();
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
    this.gente = new Personagens(m.pessoas.length, this._modelo); this.cena.add(this.gente.grupo);
    this.gente.novaRodada(m);
  }

  tamanho(w: number, h: number, proporcao: number): void {
    this.render.setPixelRatio(proporcao); this.render.setSize(w, h, false); this.camera.tamanho(w, h);
  }

  receber(e: Evento, m: Mundo): void { this.efeitos.receber(e); this.ajudas.receber(e, m); }
  /** Só aparência: liga e desliga na hora, sem tocar na rodada. */
  get sangue(): boolean { return this.efeitos.sangue.ligado; }
  set sangue(v: boolean) { this.efeitos.sangue.ligado = v; }
  get marcasDeSangue(): number { return this.efeitos.sangue.quantas; }
  selecionar(id: number): void { this.efeitos.marcas.selecionado = id; }

  /** Atualiza a representação. k é a fração entre o passo anterior e o atual; dt, o tempo de cena que passou. */
  atualizar(m: Mundo, k: number, dt: number): void {
    this.gente!.atualizar(m, k, dt); this.moveis!.atualizar(m, k, dt, this.acharMao);
    this.efeitos.atualizar(m, k, dt); this.ajudas.atualizar(m, k, dt);
    this.cenario!.atualizar(m);
  }
  /** dt em tempo real, para a câmera responder mesmo com o jogo pausado. */
  desenhar(m: Mundo, dt: number, tremer = true): void {
    this.camera.quadro(dt, tremer ? this.efeitos.tremor : 0, m.t);
    this.render.render(this.cena, this.camera.cam);
  }

  /** Quem está sob um ponto da tela, em pixels da página. -1 se ninguém. */
  quemEsta(m: Mundo, x: number, y: number): number {
    const v = new T.Vector3(), w = innerWidth, h = innerHeight;
    let melhor = -1, menor = RAIO_CLIQUE;
    for (const p of m.pessoas) {
      v.set(p.x, alturaCorpo(p) * 0.6, p.z).project(this.camera.cam);
      const d = Math.hypot(((v.x + 1) / 2) * w - x, ((1 - v.y) / 2) * h - y);
      if (d < menor) { menor = d; melhor = p.id; }
    }
    return melhor;
  }

  private tirar(g: T.Group): void {
    this.cena.remove(g);
    g.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
  }
  descartar(): void {
    if (this.cenario) this.tirar(this.cenario.grupo);
    this.gente?.descartar(); this.moveis?.descartar();
    this.render.dispose(); this.render.forceContextLoss();
  }
}
