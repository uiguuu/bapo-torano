import type { Camera } from '../cena/camera.ts';
import { DT } from '../sim/parametros.ts';
import { type Momento, momentos } from './cronica.ts';
import type { Jogada } from './cadeia.ts';
import type { Partida } from './partida.ts';

/** Quanto antes do acontecimento a revisão pousa, para dar tempo de ver a preparação. */
const ANTES = 0.8;
const LANCE = { antes: 2.4, depois: 1.8, velocidade: 0.5, altura: 8 } as const;
const JOGADA = { antes: 3, depois: 2.5, velocidade: 1, altura: 11 } as const;

/** Voltar, avançar, pular entre acontecimentos e repetir um lance. Só mexe no relógio e na câmera, nunca nas regras. */
export class Revisao {
  private partida: Partida;
  private camera: Camera;
  private lance: { volta: number; fim: number; velocidade: number; pausada: boolean; enquadrar: () => void; jogada: Jogada | null } | null = null;
  private lista: Momento[] = [];
  private contados = -1;
  private acoes: { pausar: (p: boolean) => void; velocidade: (v: number) => void };

  constructor(partida: Partida, camera: Camera, acoes: Revisao['acoes']) { this.partida = partida; this.camera = camera; this.acoes = acoes; }

  limpar(): void { this.lance = null; this.contados = -1; this.lista = []; }
  get repetindo(): boolean { return this.lance !== null; }
  get momentos(): readonly Momento[] {
    const { eventos } = this.partida.cronica;
    if (eventos.length !== this.contados) { this.contados = eventos.length; this.lista = momentos(eventos); }
    return this.lista;
  }
  get agora(): number { return this.partida.mundo.t; }
  get fim(): number { return Math.max(this.agora, this.partida.cronica.topo * DT); }

  irPara(t: number): void { this.sair(); this.partida.irPara(Math.round(t / DT)); }
  pular(s: number): void { this.irPara(Math.max(0, Math.min(this.fim, this.agora + s))); }
  /** Um passo da simulação, com a rodada pausada. */
  passo(n: 1 | -1): void { this.sair(); this.acoes.pausar(true); this.partida.irPara(this.partida.mundo.tick + n); }

  /** O último acontecimento que já passou, ou null. */
  get ultimo(): Momento | null { return this.momentos.findLast((m) => m.t <= this.agora + 0.02 && m.peso > 1) ?? null; }
  vizinho(lado: 1 | -1): Momento | null {
    const pouso = (m: Momento) => m.t - ANTES, t = this.agora;
    return (lado > 0 ? this.momentos.find((m) => pouso(m) > t + 0.05) : this.momentos.findLast((m) => pouso(m) < t - 0.6)) ?? null;
  }
  saltar(lado: 1 | -1): void { const m = this.vizinho(lado); if (m) this.visitar(m); }
  visitar(m: Momento): void {
    this.irPara(Math.max(0, m.t - ANTES));
    if (!this.camera.aberta && m.e.tipo !== 'fim') this.camera.focar(m.e.x, m.e.z); // com tudo na tela, não precisa andar
  }

  /** Repete em câmera lenta e de perto, depois volta para onde estava, do jeito que estava. */
  repetirLance(m = this.ultimo): void {
    if (!m || this.lance) return;
    const { partida, camera } = this;
    this.lance = { volta: partida.mundo.tick, fim: m.t + LANCE.depois, velocidade: partida.velocidade, pausada: partida.pausada, enquadrar: camera.guardar(), jogada: null };
    this.acoes.velocidade(LANCE.velocidade); this.acoes.pausar(false);
    camera.focar(m.e.x, m.e.z, LANCE.altura);
    partida.irPara(Math.round(Math.max(0, m.t - LANCE.antes) / DT));
  }
  /** Mostra uma jogada inteira, com um respiro antes e depois. A câmera acompanha passo a passo e volta para onde estava. */
  repetirJogada(j: Jogada): void {
    const { partida, camera } = this, l = this.lance;
    this.lance = { volta: l?.volta ?? partida.mundo.tick, fim: j.fim + JOGADA.depois, velocidade: l?.velocidade ?? partida.velocidade, pausada: l?.pausada ?? partida.pausada, enquadrar: l?.enquadrar ?? camera.guardar(), jogada: j };
    this.acoes.velocidade(JOGADA.velocidade); this.acoes.pausar(false);
    camera.focar(j.passos[0].x, j.passos[0].z, JOGADA.altura, j.passos[0].y - 1);
    partida.irPara(Math.round(Math.max(0, j.inicio - JOGADA.antes) / DT));
  }
  /** O passo da vez, ou quem estiver despencando agora. */
  private acompanhar(j: Jogada): void {
    const m = this.partida.mundo, p = j.passos.findLast((e) => e.t - 0.35 <= m.t) ?? j.passos[0], cai = [p.a, p.b].map((i) => m.pessoas[i]).find((q) => q?.estado === 'voando' && q.lancado);
    if (cai) this.camera.focar(cai.x, cai.z, JOGADA.altura, cai.y); else this.camera.focar(p.x, p.z, JOGADA.altura, p.y - 1);
  }
  /** Interrompe a repetição e fica onde está. */
  sair(): void { if (!this.lance) return; const l = this.lance; this.lance = null; this.acoes.velocidade(l.velocidade); }
  quadro(): void {
    const l = this.lance;
    if (!l || this.partida.procurando) return;
    if (l.jogada) this.acompanhar(l.jogada);
    if (this.agora < (l.jogada ? l.fim : Math.min(l.fim, l.volta * DT + LANCE.depois))) return;
    this.lance = null; this.acoes.velocidade(l.velocidade); l.enquadrar();
    this.partida.irPara(l.volta); this.acoes.pausar(l.pausada);
  }
}
