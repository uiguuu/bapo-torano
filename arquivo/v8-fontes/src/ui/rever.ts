import type { Momento } from '../jogo/cronica.ts';
import type { Revisao } from '../jogo/revisao.ts';
import type { Mundo } from '../sim/mundo.ts';
import { descrever } from './anotacoes.ts';
import { $, el, relogio } from './dom.ts';

const COR: Partial<Record<string, string>> = { morreu: '#ff8d7a', explodiu: '#ff8a1f', 'caiu-no-carro': '#6cc7f2', vidro: '#bfe9ef', incidente: '#ffd45e', entrou: '#8fe0b0' };

/** Barra de revisão: linha do tempo com marcas, saltos e passo a passo. Escondida até ser pedida. */
export class Rever {
  private r: Revisao;
  private desenhadas = '';
  private arrastando = false;

  constructor(r: Revisao, copiar: () => void) {
    this.r = r;
    const liga = (id: string, f: () => void) => { $(id).onclick = f; };
    liga('volta-10', () => r.pular(-10)); liga('passo-antes', () => r.passo(-1)); liga('passo-depois', () => r.passo(1));
    liga('evento-antes', () => r.saltar(-1)); liga('evento-depois', () => r.saltar(1)); liga('lance', () => r.repetirLance()); liga('copiar', copiar);
    const tempo = $<HTMLInputElement>('tempo');
    tempo.oninput = () => { this.arrastando = true; $('relogio').textContent = `${relogio(Number(tempo.value))} de ${relogio(r.fim)}`; };
    tempo.onchange = () => { this.arrastando = false; r.irPara(Number(tempo.value)); };
  }
  get aberta(): boolean { return !$('rever').hidden; }

  quadro(m: Mundo): void {
    if (!this.aberta || this.arrastando) return;
    const { r } = this, fim = Math.max(1, r.fim), tempo = $<HTMLInputElement>('tempo'), u = r.ultimo;
    tempo.max = String(fim); tempo.value = String(m.t);
    const texto = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
    texto('relogio', `${relogio(m.t)} de ${relogio(fim)}`);
    texto('momento', r.repetindo ? 'Repetindo em ½×' : u ? `${relogio(u.t)} ${descrever(u.e, m)}` : 'Nada ainda');
    ($('evento-antes') as HTMLButtonElement).disabled = !r.vizinho(-1); ($('evento-depois') as HTMLButtonElement).disabled = !r.vizinho(1);
    ($('lance') as HTMLButtonElement).disabled = !u || r.repetindo; ($('volta-10') as HTMLButtonElement).disabled = ($('passo-antes') as HTMLButtonElement).disabled = m.tick < 1;
    this.marcas(r.momentos.filter((x) => x.peso > 1), fim, m);
  }

  private marcas(l: readonly Momento[], fim: number, m: Mundo): void {
    const chave = `${m.semente} ${l.length} ${Math.ceil(fim / 2)}`;
    if (chave === this.desenhadas) return;
    this.desenhadas = chave;
    $('marcas').replaceChildren(...l.map((x) => {
      const i = el('i', `peso-${x.peso}`); i.style.left = `${(x.t / fim) * 100}%`; i.style.background = COR[x.e.tipo] ?? '#fff3d0'; i.title = `${relogio(x.t)} ${descrever(x.e, m)}`;
      i.onclick = () => this.r.visitar(x);
      return i;
    }));
  }
}
