import type { Camera } from '../cena/camera.ts';
import { focos } from '../sim/focos.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Evento, TipoEvento } from '../sim/tipos.ts';
import { Queda } from './queda.ts';

/** Quanto cada acontecimento chama atenção. */
const CALOR: Partial<Record<TipoEvento, number>> = { incidente: 6, golpe: 1, impacto: 1.4, jogou: 2.5, 'mesa-virou': 2, vidro: 4, vazou: 5, explodiu: 9, colidiu: 4, capotou: 8, cuspido: 6, atropelou: 6, 'caiu-no-carro': 9, 'rodas-empurrou': 6, incendio: 4, sacou: 3, tiro: 3, 'tiro-acertou': 2, bombeiros: 5, molhou: 0.5, 'mangueira-solta': 4, 'rodas-atropelou': 4, 'rodas-tombou': 3, 'rodas-soltou': 2, 'queda-alta': 4, rolou: 3, despencou: 2.5, desmaiou: 1.5, morreu: 3, entrou: 0.6 };
/** Entrar numa região onde ainda não tinha briga vale bem mais: é a confusão se espalhando. */
const LUGAR_NOVO = 5, URGENTE = 5;
/** Segundos que um quadro dura no mínimo, e quanto outro lugar precisa valer a mais para roubar a cena. */
const PERMANENCIA = 4.5, PERMANENCIA_URGENTE = 1.8, VANTAGEM = 1.5;
/** Meia-vida do interesse, em segundos, e até onde dois pontos são a mesma cena. */
const ESFRIA = 2.2, CENA = 5;
/** No meio da multidão, uma queda só interrompe a cena se for perto dela; depois da permanência pode ser mais longe, mas não tanto que a câmera chegue com a queda já acabada. E a distância para de contar a partir de tantos metros. */
const PERTINHO = 6, ALCANCE = 16, MAIS_LONGE = 40;
/** Rapidez da câmera no dia a dia, e atrás de quem despenca: uma queda dura menos de um segundo. */
const CALMA = 2.4, ATRAS = 7;
/** Quanto o miolo da briga pode andar sem puxar a câmera, em metros. Cada golpe desloca o miolo; o quadro só vai atrás quando a briga muda mesmo de lugar. */
const SOLTA = 1.3;
/** A aproximação só muda se a diferença for grande e a última mudança já tiver assentado. */
const MUDA_ALTURA = 1.6, ASSENTA = 3;

/** Com muita gente há dezenas de brigas ao mesmo tempo: fica mais tempo em cada uma, prefere a vizinha à do outro lado do mapa e escolhe quatro vezes por segundo em vez de a cada quadro. */
/** Na multidão há sempre outra briga para mostrar. Tantos segundos sem nada acontecer ali e o calor que sobrou não segura mais a câmera; valendo menos que APAGOU, a cena não espera a permanência inteira. */
const SOSSEGO = 2, APAGOU = 2.5;
const MULTIDAO = 400, NA_MULTIDAO = { permanencia: 9, apagada: 3.5, urgente: 5, urgencia: 14, porMetro: 0.09, escolhe: 15, daQueda: 2 } as const, QUIETO = { permanencia: PERMANENCIA, apagada: PERMANENCIA, urgente: PERMANENCIA_URGENTE, urgencia: URGENTE, porMetro: 0, escolhe: 0, daQueda: PERMANENCIA_URGENTE } as const;

interface Quente { x: number; y: number; z: number; calor: number }
export interface Plano { x: number; y: number; z: number; altura: number; valor: number }

/** Segue quem está carregando a confusão. Só lê a rodada e só mexe na câmera; quem arrasta assume na hora. */
export class CameraAutomatica {
  private camera: Camera;
  private quentes: Quente[] = [];
  private vistos = new Set<number>();
  private atual: Plano | null = null;
  private desde = -99;
  /** Quando algo aconteceu pela última vez na cena de agora. */
  private aceso = -99;
  private t = 0;
  private _ligada = false;
  private queda = new Queda();
  private modo: typeof NA_MULTIDAO | typeof QUIETO = QUIETO;
  private escolheu = -1;
  constructor(camera: Camera) { this.camera = camera; }

  get ligada(): boolean { return this._ligada; }
  set ligada(v: boolean) { this._ligada = v; this.camera.ritmo = v ? CALMA : 9; this.camera.suave = v; this.fim = null; this.queda.limpar(); this.atual = null; this.desde = -99; }
  /** Rodada nova ou pulo no tempo: o que estava quente não vale mais. */
  limpar(m: Mundo): void { this.fim = null; this.queda.limpar(); this.quentes = []; this.atual = null; this.desde = -99; this.t = m.t; this.vistos = new Set(m.registro.map((r) => r.regiao)); }

  private fim: { x: number; y: number; z: number } | null = null;
  /** O muro do resultado tapa quase a tela toda: mostra, no pedaço que sobra, onde ficou o maior estrago. Sem mundo, volta ao normal. */
  noFim(m: Mundo | null): void {
    this.fim = null; if (!m) return; const { limite: l } = m.planta, caidos = m.mortes.map((x) => m.pessoas[x.quem]), livres = caidos.filter((p) => p.x > l.x0 + 8);
    let mais = 0; for (const p of livres.length ? livres : caidos) { const n = caidos.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5).length; if (n > mais) { mais = n; this.fim = { x: p.x, y: p.y, z: p.z }; } }
  }

  receber(e: Evento): void {
    let calor = CALOR[e.tipo] ?? 0;
    if (e.tipo === 'entrou' && !this.vistos.has(e.regiao)) { calor = this.vistos.size ? LUGAR_NOVO : 1; this.vistos.add(e.regiao); }
    if (!calor) return; if (this.atual && Math.hypot(this.atual.x - e.x, this.atual.z - e.z) < CENA) this.aceso = this.t;
    const junto = this.modo === QUIETO ? null : this.quentes.find((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1.2); if (junto) junto.calor += calor;
    else this.quentes.push({ x: e.x, y: Math.max(0, e.y - 1), z: e.z, calor });
  }

  quadro(m: Mundo): void {
    const dt = Math.max(0, m.t - this.t); this.t = m.t;
    const k = 0.5 ** (dt / ESFRIA); for (const q of this.quentes) q.calor *= k;
    this.quentes = this.quentes.filter((q) => q.calor > 0.15);
    if (!this._ligada) return;
    if (this.fim) { this.camera.focarDeLado(this.fim.x, this.fim.z, 13, 0.76, 0.45, this.fim.y); return; }
    this.modo = m.pessoas.length > MULTIDAO ? NA_MULTIDAO : QUIETO; const { permanencia, apagada, urgente, urgencia, escolhe } = this.modo;
    if (this.cair(m)) return;
    const tick = this.escolheu; if (escolhe && this.atual && m.tick >= tick && m.tick - tick < escolhe) { const c = this.atual!; this.camera.focar(c.x, c.z, c.altura, c.y); return; }
    if (escolhe && this.atual && m.t - Math.max(this.aceso, this.desde) > SOSSEGO) { const c = this.atual; this.quentes = this.quentes.filter((q) => Math.hypot(q.x - c.x, q.z - c.z) >= CENA); }
    const melhor = this.escolher(m), { atual } = this, faz = m.t - this.desde;
    this.escolheu = m.tick;
    if (!melhor) { if (atual && faz > permanencia) { this.atual = null; this.desde = m.t; } if (!this.atual) this.camera.enquadrar(); return; }
    // A cena de agora continua valendo enquanto houver algo perto dela; ela anda junto com a briga.
    const mesma = atual && Math.hypot(melhor.x - atual.x, melhor.z - atual.z) < CENA, aqui = atual ? this.valor(m, atual) : 0;
    if (!atual || mesma) { if (!atual) this.desde = m.t; this.atual = atual ? this.acompanhar(m, atual, melhor) : melhor; if (!atual) this.mexeu = m.t; }
    else if (faz > (aqui < APAGOU ? apagada : permanencia) ? melhor.valor > aqui * VANTAGEM : faz > urgente && melhor.valor - aqui > urgencia) { this.atual = melhor; this.desde = this.mexeu = m.t; }
    const c = this.atual!; this.camera.focar(c.x, c.z, c.altura, c.y);
  }

  private mexeu = -99;
  /** A mesma cena, com folga no lugar e na aproximação: entre um ajuste e outro a câmera fica parada. */
  private acompanhar(m: Mundo, a: Plano, b: Plano): Plano {
    const d = Math.hypot(b.x - a.x, b.z - a.z), k = d > SOLTA ? (d - SOLTA) / d : 0, muda = Math.abs(b.altura - a.altura) > MUDA_ALTURA && m.t - this.mexeu > ASSENTA; if (muda) this.mexeu = m.t;
    return { x: a.x + (b.x - a.x) * k, y: Math.abs(b.y - a.y) > 0.8 || k ? b.y : a.y, z: a.z + (b.z - a.z) * k, altura: muda ? b.altura : a.altura, valor: b.valor };
  }

  /** Alguém despencando de um andar é a cena: desde que sai da mão de quem jogou até um respiro depois do impacto. O quadro abre um pouco para caber a janela e a rua. O respiro já é a pausa: dali, se a briga ferve em outro lugar, pode cortar na hora. Na multidão sempre há outra fervendo, então o respiro é um pouco maior. */
  private cair(m: Mundo): boolean {
    const longe = this.modo.porMetro > 0 ? this.atual : null, p = this.queda.olhar(m, longe ? (q) => Math.hypot(q.x - longe.x, q.z - longe.z) < (m.t - this.desde < this.modo.permanencia ? PERTINHO : ALCANCE) : undefined); this.camera.ritmo = p ? ATRAS : CALMA; if (!p) return false;
    this.atual = { x: p.x, y: p.y, z: p.z, altura: 9.5, valor: 9 }; this.desde = m.t - this.modo.daQueda; this.camera.focar(p.x, p.z, 9.5, p.y); return true;
  }

  private valor(m: Mundo, p: { x: number; z: number }): number {
    let v = 0; for (const q of this.quentes) if (Math.hypot(q.x - p.x, q.z - p.z) < CENA) v += q.calor;
    for (const g of this.grupos(m)) if (Math.hypot(g.x - p.x, g.z - p.z) < CENA) v += g.n * 0.5;
    return v;
  }
  private grupos(m: Mundo): { x: number; y: number; z: number; n: number }[] {
    if (this.lido !== m.tick) { this.lido = m.tick; this.guardados = focos(m).map((g) => ({ x: g.reduce((s, i) => s + m.pessoas[i].x, 0) / g.length, y: g.reduce((s, i) => s + m.pessoas[i].y, 0) / g.length, z: g.reduce((s, i) => s + m.pessoas[i].z, 0) / g.length, n: g.length })); }
    return this.guardados;
  }
  private lido = -1; private guardados: { x: number; y: number; z: number; n: number }[] = [];

  private escolher(m: Mundo): Plano | null {
    let melhor: Plano | null = null; const a = this.atual, pesa = this.modo.porMetro;
    for (const c of [...this.quentes, ...this.grupos(m)]) { const valor = this.valor(m, c) - (pesa && a ? Math.min(MAIS_LONGE, Math.hypot(c.x - a.x, c.z - a.z)) * pesa : 0); if (valor > 1 && (!melhor || valor > melhor.valor)) melhor = { x: c.x, y: c.y, z: c.z, altura: m.briga ? 7 : 9, valor }; }
    if (!melhor) return null;
    // Enquadra o miolo do que está acontecendo, com espaço em volta.
    let x = 0, y = 0, z = 0, peso = 0, longe = 0; const perto = [...this.quentes, ...this.grupos(m).map((g) => ({ ...g, calor: g.n * 0.5 }))].filter((q) => Math.hypot(q.x - melhor!.x, q.z - melhor!.z) < CENA);
    for (const q of perto) { x += q.x * q.calor; y += q.y * q.calor; z += q.z * q.calor; peso += q.calor; }
    x /= peso; y /= peso; z /= peso; for (const q of perto) longe = Math.max(longe, Math.hypot(q.x - x, q.z - z));
    return { x, y, z, altura: m.briga ? 6.6 + longe * 1.1 : 8.5 + longe * 1.4, valor: melhor.valor };
  }
}
