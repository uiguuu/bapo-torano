import * as T from 'three';
import { alturaCorpo } from '../../sim/estados.ts';
import type { Mundo } from '../../sim/mundo.ts';
import type { Causa, Evento } from '../../sim/tipos.ts';
import { tela } from '../malha.ts';
import { icone, type Icone } from './icones.ts';

interface Balao { sp: T.Sprite; nasce: number; dura: number; quem: number; prioridade: number }
interface Palavra { sp: T.Sprite; t: number; x: number; y: number; z: number; esc: number }

const POR_CAUSA: Partial<Record<Causa, string[]>> = { golpe: ['PÁ!', 'POU!', 'TOMA!'], empurrao: ['ÔXE!', 'SAI!'], cadeira: ['PLAFT!', 'CADEIRADA!'], garrafa: ['CRÁS!'] };
const POR_INCIDENTE: Partial<Record<Causa, string>> = { cerveja: 'SPLASH!', 'puxou-cadeira': 'OPA!', futebol: 'CHUPA!', sinuca: 'ROUBOU!', conta: 'QUANTO?!' };

/** Ajuda de diagnóstico: balões com o motivo e palavras de impacto. */
export class Baloes {
  readonly grupo = new T.Group();
  private baloes: Balao[] = [];
  private palavras: Palavra[] = [];
  private texturas = new Map<string, T.CanvasTexture>();
  private t = 0;

  limpar(): void {
    for (const x of [...this.baloes, ...this.palavras]) { this.grupo.remove(x.sp); x.sp.material.dispose(); }
    this.baloes = []; this.palavras = [];
  }

  receber(e: Evento, m: Mundo): void {
    const piso = m.chao(e.x, e.z), varia = (l: string[]) => l[(m.tick + e.a) % l.length];
    switch (e.tipo) {
      case 'gol': this.balao(e.a, 'gol', 2, 2); break;
      case 'incidente': this.balao(e.a, 'susto', 1.2, 2); this.palavra(POR_INCIDENTE[e.causa!]!, e.x, piso + 2.1, e.z, '#ffd23f'); break;
      case 'motivo': this.balao(e.a, e.causa!, 2.1, 5); break;
      case 'discussao': this.balao(e.a, 'raiva', 1.6, 3); break;
      case 'deixa-pra-la': case 'apaziguou': this.balao(e.a, 'paz', 1.5, 4); break;
      case 'golpe': this.palavra(varia(POR_CAUSA[e.causa!]!), e.x, piso + 1.9, e.z, e.forca === 1 ? '#ff4a36' : '#ffd23f', 0.75 + e.forca! * 0.35); break;
      case 'impacto': this.palavra(varia(POR_CAUSA[e.objeto as Causa]!), e.x, piso + 2, e.z, '#ff4a36', 1.2); break;
      case 'errou': this.palavra('ERROU!', e.x, piso + 1.7, e.z, '#ffffff', 0.62); break;
      case 'bloqueou': this.palavra('TOC!', e.x, piso + 1.8, e.z, '#8fd0ff', 0.9); break;
      case 'jogou': this.palavra('VOA!', e.x, piso + 2.2, e.z, '#ff8a3c', 1.2); break;
      case 'mesa-virou': this.palavra('BLAM!', e.x, piso + 1.7, e.z, '#ff8a3c', 1.25); break;
      case 'escorregou': case 'tropecou': this.palavra('VUPT!', e.x, piso + 1.6, e.z, '#6cc7f2', 0.9); break;
      case 'desmaiou': this.palavra('APAGOU!', e.x, piso + 2, e.z, '#8fd0ff', 1.15); break;
      case 'morreu': this.palavra('JÁ ERA!', e.x, piso + 2, e.z, '#ff4a36', 1.25); break;
      case 'acordou': this.balao(e.a, 'zonzo', 1.8, 4); break;
      case 'fugiu': case 'cansou': case 'desistiu': this.balao(e.a, 'suor', 1.4, 2); break;
    }
  }

  private textura(chave: string, w: number, h: number, d: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
    let t = this.texturas.get(chave);
    if (!t) this.texturas.set(chave, (t = tela(w, h, d)));
    return t;
  }
  private sprite(tex: T.Texture, ordem: number): T.Sprite {
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.renderOrder = ordem; this.grupo.add(s);
    return s;
  }

  private balao(quem: number, i: Icone, dura: number, prioridade: number): void {
    const velho = this.baloes.find((b) => b.quem === quem);
    if (velho) { if (velho.prioridade > prioridade && this.t - velho.nasce < velho.dura) return; this.remover(velho); }
    const tex = this.textura(`b:${i}`, 170, 180, (c) => {
      c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#2a1712'; c.fillStyle = '#ffffff';
      c.beginPath(); c.roundRect(8, 8, 154, 132, 40); c.moveTo(65, 138); c.lineTo(85, 170); c.lineTo(105, 138); c.stroke(); c.fill(); c.fillRect(68, 126, 34, 14);
      c.translate(85, 74); c.scale(1.12, 1.12); icone(c, i);
    });
    this.baloes.push({ sp: this.sprite(tex, 20 + prioridade), nasce: this.t, dura, quem, prioridade });
  }
  private remover(b: Balao): void { this.grupo.remove(b.sp); b.sp.material.dispose(); this.baloes = this.baloes.filter((x) => x !== b); }

  private palavra(txt: string, x: number, y: number, z: number, cor: string, esc = 1): void {
    const tex = this.textura(`p:${txt}:${cor}`, 512, 170, (c) => {
      c.font = '112px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const l = c.measureText(txt).width; if (l > 440) c.font = `${(112 * 440) / l}px "Lilita One"`;
      c.translate(256, 88); c.rotate(-0.07);
      c.lineWidth = 34; c.strokeStyle = '#2a1712'; c.strokeText(txt, 0, 0); c.lineWidth = 16; c.strokeStyle = '#fff'; c.strokeText(txt, 0, 0); c.fillStyle = cor; c.fillText(txt, 0, 0);
    });
    if (this.palavras.length > 4) { const v = this.palavras.shift()!; this.grupo.remove(v.sp); v.sp.material.dispose(); }
    this.palavras.push({ sp: this.sprite(tex, 30), t: 0, x, y, z, esc });
  }

  atualizar(m: Mundo, k: number, dt: number): void {
    this.t += dt;
    for (const b of [...this.baloes]) {
      const i = this.t - b.nasce;
      if (i > b.dura) { this.remover(b); continue; }
      const p = m.pessoas[b.quem], pop = Math.min(1, 0.4 + (i / 0.16) * 0.6, (b.dura - i) / 0.15);
      b.sp.scale.set(0.8 * pop, 0.85 * pop, 1);
      b.sp.position.set(p.px + (p.x - p.px) * k, alturaCorpo(p) + 0.6, p.pz + (p.z - p.pz) * k);
    }
    for (const p of [...this.palavras]) {
      p.t += dt;
      if (p.t > 0.95) { this.grupo.remove(p.sp); p.sp.material.dispose(); this.palavras = this.palavras.filter((x) => x !== p); continue; }
      const e = p.t < 0.12 ? 0.5 + (p.t / 0.12) * 0.75 : 1.25 - Math.min(0.25, (p.t - 0.12) * 2.5);
      p.sp.scale.set(2.1 * e * p.esc, 0.7 * e * p.esc, 1); p.sp.position.set(p.x, p.y + 0.35 + p.t * 0.5, p.z);
      p.sp.material.opacity = p.t > 0.7 ? 1 - (p.t - 0.7) / 0.25 : 1;
    }
  }
}
