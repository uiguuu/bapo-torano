import type { Evento, Fase } from '../sim/tipos.ts';
import { SomDeExplosao } from './sons/explosao.ts';

const COM_SOM: ReadonlySet<Evento['tipo']> = new Set<Evento['tipo']>(['golpe', 'esquivou', 'errou', 'arremesso', 'impacto', 'aterrissou', 'quebrou', 'mesa-virou', 'desmaiou', 'morreu', 'caiu', 'escorregou', 'tropecou', 'jogou', 'bateu', 'bloqueou', 'trincou', 'vidro', 'vazou', 'freou', 'buzinou', 'colidiu', 'capotou', 'atropelou', 'caiu-no-carro', 'embarcou', 'desembarcou', 'partiu', 'cuspido', 'queda-alta', 'degrau', 'gol', 'acordou', 'rodas-empurrou', 'rodas-atropelou', 'rodas-bateu', 'rodas-tombou', 'incendio', 'apagou', 'sirene', 'tiro', 'tiro-parou', 'molhou', 'mangueira-solta']);

const MAX_VOZES = 90;

/** Sons sintetizados na hora. Um sambinha de fundo que para quando o primeiro golpe acontece. */
export class Som {
  private cx: AudioContext | null = null;
  private mestre!: GainNode;
  private musica!: GainNode;
  private burburinho!: GainNode;
  private ruido!: AudioBuffer;
  private prox = 0;
  private passo = 0;
  private tocando = true;
  /** Por onde sai o som do acontecimento atual, já com volume e lado. */
  private saida!: AudioNode;
  mudo = false;
  private estouros = new SomDeExplosao();
  /** Vozes tocando agora. Num caos com tudo ao mesmo tempo, o que passar do teto não toca: ninguém ouviria, e o som começaria a falhar. */
  private vozes = 0;
  private livre(saida: AudioNode): boolean { return saida === this.musica || this.vozes < MAX_VOZES; }
  private contar(n: AudioScheduledSourceNode): void { this.vozes++; n.onended = () => { this.vozes--; }; }

  ligar(): void {
    if (this.cx) { void this.cx.resume(); return; }
    try { this.cx = new AudioContext(); } catch { return; }
    const c = this.cx;
    this.mestre = c.createGain(); this.mestre.gain.value = this.mudo ? 0 : 0.5;
    this.saida = this.mestre;
    const comp = c.createDynamicsCompressor(); this.mestre.connect(comp).connect(c.destination);
    this.ruido = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.musica = c.createGain(); this.musica.gain.value = 0.22; this.musica.connect(this.mestre);
    this.burburinho = c.createGain(); this.burburinho.gain.value = 0.03; this.burburinho.connect(this.mestre);
    for (const [f, q] of [[420, 1.2], [820, 1.6]]) { const s = c.createBufferSource(); s.buffer = this.ruido; s.loop = true; s.playbackRate.value = 0.6; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.burburinho); s.start(); }
    this.prox = c.currentTime + 0.1;
  }
  silenciar(m: boolean): void { this.mudo = m; if (this.cx) this.mestre.gain.setTargetAtTime(m ? 0 : 0.5, this.cx.currentTime, 0.05); }
  pausar(p: boolean): void { if (!this.cx) return; void (p ? this.cx.suspend() : this.cx.resume()); }

  private chiado(dur: number, freq: number, q: number, v: number, tipo: BiquadFilterType = 'bandpass', em = 0, saida: AudioNode = this.saida): void {
    if (!this.livre(saida)) return;
    const c = this.cx!, t = (em || c.currentTime), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; f.type = tipo; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(saida); s.start(t, Math.random() * 0.7, dur + 0.02); this.contar(s);
  }
  private tom(f0: number, f1: number, dur: number, v: number, tipo: OscillatorType = 'sine', em = 0, saida: AudioNode = this.saida): void {
    if (!this.livre(saida)) return;
    const c = this.cx!, t = (em || c.currentTime), o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02); this.contar(o);
  }

  /** Toca um acontecimento no mesmo quadro em que ele aparece. Volume e lado dependem de onde a câmera está. */
  receber(e: Evento, onde: { volume: number; lado: number } = { volume: 1, lado: 0 }): void {
    if (e.tipo === 'explodiu') return this.explodir(!!e.carro, onde);
    if (COM_SOM.has(e.tipo)) this.tocar(onde, (t) => this.efeito(e, t));
  }
  private explodir(carro: boolean, onde: { volume: number; lado: number }): void {
    if (!this.cx) return;
    const v = this.estouros.vez(this.cx.currentTime); if (v) this.tocar({ ...onde, volume: onde.volume * v }, (t) => this.estouros.tocar({ chiado: (...a) => this.chiado(...a), tom: (...a) => this.tom(...a) }, carro, t));
  }
  /** Um lado do carro batendo no chão: grave, com lata em volta. */
  lataria(f: number, onde: { volume: number; lado: number }): void {
    this.tocar(onde, (t) => { this.tom(78, 24, 0.42, 0.95 * f); this.tom(150, 46, 0.2, 0.5 * f); this.chiado(0.2, 520, 0.6, 0.65 * f); this.tom(690, 260, 0.16, 0.14 * f, 'square', t + 0.015); this.chiado(0.28, 3100, 1.2, 0.22 * f, 'bandpass', t + 0.04); });
  }
  private tocar(onde: { volume: number; lado: number }, f: (t: number) => void): void {
    if (!this.cx || this.mudo || this.cx.state !== 'running') return;
    const g = this.cx.createGain(), lado = this.cx.createStereoPanner(); g.gain.value = onde.volume; lado.pan.value = onde.lado;
    this.saida = g; g.connect(lado).connect(this.mestre);
    f(this.cx.currentTime);
    this.saida = this.mestre;
  }
  /** Cada golpe tem o seu som: tapa seco no soco, baque no gancho, madeira na cadeirada. */
  private golpe(e: Evento, t: number): void {
    const f = e.forca!, um = 0.94 + Math.random() * 0.12;
    switch (e.golpe) {
      case 'soco': this.tom(260 * um, 90, 0.08, 0.4, 'triangle'); this.chiado(0.05, 2300 * um, 0.9, 0.5); break;
      case 'empurrao': this.tom(150, 70, 0.12, 0.35); this.chiado(0.12, 700, 0.9, 0.3); break;
      case 'chute': case 'voadora': this.chiado(0.06, 1200, 0.8, 0.5); this.tom(135 * um, 42, 0.2, 0.45 + f * 0.25); break;
      case 'cadeirada': this.tom(410 * um, 170, 0.09, 0.4, 'square'); this.chiado(0.09, 2600, 1.2, 0.6); this.tom(120, 40, 0.24, 0.8); this.tom(620, 380, 0.07, 0.16, 'triangle', t + 0.05); break;
      case 'pisao': this.tom(105, 40, 0.13, 0.5); this.chiado(0.05, 800, 0.8, 0.3); break;
      default: this.tom(165 * um, 38, 0.24, 0.8); this.chiado(0.09, 1500, 0.7, 0.6); this.tom(90, 32, 0.3, 0.4); // gancho e contra-ataque
    }
  }
  private efeito(e: Evento, t: number): void {
    switch (e.tipo) {
      case 'golpe': if (e.golpe) { this.golpe(e, t); break; }
        this.tom(190, 55, 0.14, 0.5 * (0.5 + e.forca! / 2)); this.chiado(0.07, 1500, 0.7, 0.4); break;
      case 'errou': this.chiado(0.16, 900, 1.5, 0.12); break;
      case 'esquivou': this.chiado(0.12, 1500, 2, 0.16); this.tom(420, 760, 0.09, 0.06, 'triangle'); break;
      case 'arremesso': this.chiado(0.3, 620, 2, 0.16); break;
      case 'impacto': this.tom(150, 45, 0.2, 0.7); this.chiado(0.12, 900, 0.8, 0.5); break;
      case 'aterrissou': this.tom(240, 90, 0.09, 0.22, 'triangle'); this.chiado(0.06, 1200, 1, 0.2); break;
      case 'quebrou': this.chiado(0.32, 4200, 0.8, 0.28, 'highpass'); for (let i = 0; i < 4; i++) this.tom(2400 + Math.random() * 2600, 2200, 0.16 + i * 0.03, 0.05, 'triangle', t + i * 0.025); break;
      case 'mesa-virou': this.tom(120, 40, 0.3, 0.7); this.chiado(0.25, 500, 0.7, 0.5); break;
      case 'desmaiou': this.tom(520, 90, 0.55, 0.16, 'triangle'); break;
      case 'morreu': this.tom(330, 52, 0.95, 0.24, 'triangle'); this.tom(247, 41, 1.1, 0.2, 'triangle', t + 0.12); break;
      case 'caiu': this.tom(100, 45, 0.13, 0.35); break;
      case 'escorregou': this.tom(380, 1150, 0.22, 0.12); break;
      case 'tropecou': this.tom(300, 170, 0.12, 0.12, 'triangle'); break;
      case 'jogou': this.chiado(0.4, 480, 1.6, 0.24); this.tom(180, 420, 0.3, 0.14, 'triangle'); break;
      case 'bateu': this.tom(110, 42, 0.24, 0.6); this.chiado(0.1, 700, 0.8, 0.35); break;
      case 'bloqueou': this.tom(320, 130, 0.1, 0.4, 'triangle'); this.chiado(0.09, 1800, 1, 0.4); break;
      case 'trincou': this.tom(2900, 2300, 0.07, 0.12, 'triangle'); this.chiado(0.05, 5200, 2, 0.16, 'highpass'); break;
      case 'vidro':
        this.chiado(0.5, 3600, 0.7, 0.5, 'highpass'); this.tom(170, 60, 0.12, 0.35);
        for (let i = 0; i < 9; i++) this.tom(1900 + Math.random() * 3600, 1700, 0.14 + i * 0.02, 0.055, 'triangle', t + i * 0.035 + Math.random() * 0.02); break;
      case 'vazou': this.chiado(1.9, 5200, 1.4, 0.2, 'highpass'); this.tom(700, 1500, 1.7, 0.035, 'triangle'); break;
      case 'freou': this.tom(1500, 1050, 0.35, 0.05, 'sawtooth'); this.chiado(0.4, 2300, 5, 0.22); break;
      case 'buzinou': for (const d of [0, 0.22]) { this.tom(415, 412, 0.16, 0.12, 'square', t + d); this.tom(523, 520, 0.16, 0.09, 'square', t + d); } break;
      case 'colidiu': this.tom(130, 40, 0.25, 0.5 + e.forca! * 0.06); this.chiado(0.3, 1700, 0.6, 0.55); this.tom(860, 310, 0.18, 0.12, 'square'); break;
      case 'capotou': this.chiado(0.5, 1900, 3, 0.25); this.tom(210, 90, 0.3, 0.3, 'sawtooth'); break; // as pancadas no chão vêm uma a uma, em lataria
      case 'atropelou': this.tom(140, 38, 0.26, 0.8); this.chiado(0.14, 800, 0.8, 0.5); break;
      case 'caiu-no-carro': this.tom(170, 48, 0.3, 0.8); this.tom(620, 240, 0.22, 0.2, 'square'); this.chiado(0.22, 1500, 0.7, 0.5); break;
      case 'embarcou': case 'desembarcou': this.tom(150, 70, 0.09, 0.22); this.chiado(0.05, 900, 0.8, 0.16); break; // porta
      case 'partiu': this.tom(62, e.forca ? 150 : 104, e.forca ? 0.7 : 0.5, 0.16, 'sawtooth'); if (e.forca) this.chiado(0.45, 2100, 4, 0.16); break;
      case 'cuspido': this.chiado(0.35, 600, 1.6, 0.26); this.tom(200, 480, 0.26, 0.16, 'triangle'); break;
      case 'queda-alta': this.tom(90, 32, 0.32, 0.8); this.chiado(0.14, 500, 0.7, 0.4); break;
      case 'rodas-empurrou': this.tom(260, 520, 0.2, 0.2, 'triangle'); this.chiado(0.7, 1900, 3, 0.12); break;
      case 'rodas-atropelou': this.tom(180, 60, 0.18, 0.6); this.tom(900, 500, 0.1, 0.1, 'square'); this.chiado(0.12, 1100, 0.8, 0.35); break;
      case 'rodas-bateu': case 'rodas-tombou': this.tom(420, 150, 0.14, 0.22, 'square'); this.chiado(0.2, 2300, 0.8, 0.3); break;
      case 'tiro': this.tom(420, 70, 0.16, 0.6, 'square'); this.chiado(0.22, 1100, 0.6, 0.6); this.tom(900, 200, 0.07, 0.25, 'triangle'); break;
      case 'tiro-parou': this.tom(1300, 500, 0.08, 0.1, 'triangle'); break;
      case 'incendio': this.chiado(0.9, 380, 0.6, 0.45, 'lowpass'); this.chiado(0.6, 1500, 0.8, 0.12); break;
      case 'apagou': this.chiado(0.8, 4200, 0.8, 0.16, 'highpass'); break;
      case 'sirene': for (let i = 0; i < 6; i++) this.tom(i % 2 ? 460 : 620, i % 2 ? 455 : 612, 0.42, 0.09, 'triangle', t + i * 0.45); break;
      case 'molhou': this.chiado(0.4, 2600, 0.7, 0.1); break;
      case 'mangueira-solta': this.chiado(1.3, 3000, 0.9, 0.25); this.tom(300, 900, 0.5, 0.08, 'triangle'); break;
      case 'degrau': { const u = 0.85 + Math.random() * 0.3; this.tom(260 * u, 85, 0.1, 0.5, 'triangle'); this.tom(105, 48, 0.11, 0.45); this.chiado(0.05, 1000 * u, 0.9, 0.3); break; } // toc no degrau, tum do corpo
      case 'gol': this.chiado(2.2, 750, 0.6, 0.3); break;
      case 'acordou': this.tom(300, 620, 0.25, 0.08, 'triangle'); break;
    }
  }

  quadro(fase: Fase): void {
    const c = this.cx;
    if (!c || c.state !== 'running') return;
    const quer = fase === 'rotina' || fase === 'incidente' || fase === 'fim';
    if (quer !== this.tocando) { this.tocando = quer; this.musica.gain.setTargetAtTime(quer ? 0.22 : 0, c.currentTime, quer ? 1.2 : 0.04); if (!quer && !this.mudo) this.tom(700, 80, 0.35, 0.16, 'sawtooth'); }
    this.burburinho.gain.setTargetAtTime(quer ? 0.03 : 0.075, c.currentTime, 0.4);
    // Cavaquinho, surdo e pandeiro em semicolcheias.
    const semi = 60 / 98 / 4;
    if (this.prox < c.currentTime) this.prox = c.currentTime + 0.05;
    while (this.prox < c.currentTime + 0.12) {
      const p = this.passo % 64, i = p % 16, ac = [[262, 330, 392, 440], [277, 330, 392, 440], [294, 349, 440, 523], [247, 294, 349, 392]][Math.floor(p / 16)];
      if ([0, 3, 6, 7, 10, 12, 14].includes(i)) ac.forEach((f, n) => this.tom(f * 2, f * 1.995, i % 3 ? 0.13 : 0.26, 0.09, 'triangle', this.prox + n * 0.007, this.musica));
      if (i === 4 || i === 12) this.tom(i === 4 ? 78 : 62, 50, 0.32, 0.9, 'sine', this.prox, this.musica);
      this.chiado(0.045, 6500, 1, i % 4 === 0 ? 0.3 : i % 2 ? 0.1 : 0.17, 'highpass', this.prox, this.musica);
      this.prox += semi; this.passo++;
    }
  }
}
