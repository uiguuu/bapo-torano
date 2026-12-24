import type { Camera } from '../cena/camera.ts';
import { focos } from '../sim/focos.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Evento, TipoEvento } from '../sim/tipos.ts';

/** Quanto cada acontecimento chama atenção. */
const CALOR: Partial<Record<TipoEvento, number>> = { incidente: 6, golpe: 1, impacto: 1.4, jogou: 2.5, 'mesa-virou': 2, vidro: 4, vazou: 5, explodiu: 9, colidiu: 4, capotou: 8, atropelou: 6, desmaiou: 1.5, morreu: 3, entrou: 0.6 };
/** Entrar numa região onde ainda não tinha briga vale bem mais: é a confusão se espalhando. */
const LUGAR_NOVO = 5, URGENTE = 5;
/** Segundos que um quadro dura no mínimo, e quanto outro lugar precisa valer a mais para roubar a cena. */
const PERMANENCIA = 4.5, PERMANENCIA_URGENTE = 1.8, VANTAGEM = 1.5;
/** Meia-vida do interesse, em segundos, e até onde dois pontos são a mesma cena. */
const ESFRIA = 2.2, CENA = 5;

interface Quente { x: number; z: number; calor: number }
export interface Plano { x: number; z: number; altura: number; valor: number }

/** Segue quem está carregando a confusão. Só lê a rodada e só mexe na câmera; quem arrasta assume na hora. */
export class CameraAutomatica {
  private camera: Camera;
  private quentes: Quente[] = [];
  private vistos = new Set<number>();
  private atual: Plano | null = null;
  private desde = -99;
  private t = 0;
  private _ligada = false;
  constructor(camera: Camera) { this.camera = camera; }

  get ligada(): boolean { return this._ligada; }
  set ligada(v: boolean) { this._ligada = v; this.camera.ritmo = v ? 2.4 : 9; this.atual = null; this.desde = -99; }
  /** Rodada nova ou pulo no tempo: o que estava quente não vale mais. */
  limpar(m: Mundo): void { this.quentes = []; this.atual = null; this.desde = -99; this.t = m.t; this.vistos = new Set(m.registro.map((r) => r.regiao)); }

  receber(e: Evento): void {
    let calor = CALOR[e.tipo] ?? 0;
    if (e.tipo === 'entrou' && !this.vistos.has(e.regiao)) { calor = this.vistos.size ? LUGAR_NOVO : 1; this.vistos.add(e.regiao); }
    if (calor) this.quentes.push({ x: e.x, z: e.z, calor });
  }

  quadro(m: Mundo): void {
    const dt = Math.max(0, m.t - this.t); this.t = m.t;
    const k = 0.5 ** (dt / ESFRIA); for (const q of this.quentes) q.calor *= k;
    this.quentes = this.quentes.filter((q) => q.calor > 0.15);
    if (!this._ligada) return;
    const melhor = this.escolher(m), { atual } = this, faz = m.t - this.desde;
    if (!melhor) { if (atual && faz > PERMANENCIA) { this.atual = null; this.desde = m.t; } if (!this.atual) this.camera.enquadrar(); return; }
    // A cena de agora continua valendo enquanto houver algo perto dela; ela anda junto com a briga.
    const mesma = atual && Math.hypot(melhor.x - atual.x, melhor.z - atual.z) < CENA, aqui = atual ? this.valor(m, atual) : 0;
    if (!atual || mesma) { if (!atual) this.desde = m.t; this.atual = atual ? { ...melhor, altura: atual.altura + (melhor.altura - atual.altura) * Math.min(1, dt * 0.8) } : melhor; }
    else if (faz > PERMANENCIA ? melhor.valor > aqui * VANTAGEM : faz > PERMANENCIA_URGENTE && melhor.valor - aqui > URGENTE) { this.atual = melhor; this.desde = m.t; }
    const c = this.atual!; this.camera.focar(c.x, c.z, c.altura);
  }

  private valor(m: Mundo, p: { x: number; z: number }): number {
    let v = 0; for (const q of this.quentes) if (Math.hypot(q.x - p.x, q.z - p.z) < CENA) v += q.calor;
    for (const g of this.grupos(m)) if (Math.hypot(g.x - p.x, g.z - p.z) < CENA) v += g.n * 0.5;
    return v;
  }
  private grupos(m: Mundo): { x: number; z: number; n: number }[] {
    if (this.lido !== m.tick) { this.lido = m.tick; this.guardados = focos(m).map((g) => ({ x: g.reduce((s, i) => s + m.pessoas[i].x, 0) / g.length, z: g.reduce((s, i) => s + m.pessoas[i].z, 0) / g.length, n: g.length })); }
    return this.guardados;
  }
  private lido = -1; private guardados: { x: number; z: number; n: number }[] = [];

  private escolher(m: Mundo): Plano | null {
    let melhor: Plano | null = null;
    for (const c of [...this.quentes, ...this.grupos(m)]) { const valor = this.valor(m, c); if (valor > 1 && (!melhor || valor > melhor.valor)) melhor = { x: c.x, z: c.z, altura: 9, valor }; }
    if (!melhor) return null;
    // Enquadra o miolo do que está acontecendo, com espaço em volta.
    let x = 0, z = 0, peso = 0, longe = 0; const perto = [...this.quentes, ...this.grupos(m).map((g) => ({ ...g, calor: g.n * 0.5 }))].filter((q) => Math.hypot(q.x - melhor!.x, q.z - melhor!.z) < CENA);
    for (const q of perto) { x += q.x * q.calor; z += q.z * q.calor; peso += q.calor; }
    x /= peso; z /= peso; for (const q of perto) longe = Math.max(longe, Math.hypot(q.x - x, q.z - z));
    return { x, z, altura: 8.5 + longe * 1.4, valor: melhor.valor };
  }
}
