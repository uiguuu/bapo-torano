import type { Que } from '../modelo/acoes.ts';
import { vaos } from '../modelo/acoes.ts';
import { alturasDe } from '../modelo/alturas.ts';
import type { Pincel } from '../modelo/relevo.ts';
import type { Forma, Mapa } from '../modelo/tipos.ts';

/** O que está na mão: mexer em peças ou pôr uma nova. */
export type Ferramenta =
  | { tipo: 'selecionar' } | { tipo: 'mao' } | { tipo: 'rua' } | { tipo: 'calcada' } | { tipo: 'edificio' } | { tipo: 'entrada' } | { tipo: 'trajeto' }
  | { tipo: 'janela' } | { tipo: 'quebra' } | { tipo: 'relevo' } | { tipo: 'via' } | { tipo: 'cruzamento' } | { tipo: 'ligacao'; forma: Forma }
  | { tipo: 'movel'; movel: string } | { tipo: 'modulo'; modulo: string };
/** Algo de uma parede. que ausente: uma entrada. */
export interface PortaEscolhida { item: string; indice: number; que?: Que }
export type Assunto = 'mapa' | 'selecao' | 'ferramenta' | 'ajustes' | 'andar';
export interface Ajustes {
  encaixe: number; levarDentro: boolean; larguraDaPorta: number;
  /** Pincel do relevo: o que faz, raio e quantos metros por passada. */
  pincel: Pincel; raio: number; forca: number; classeDaVia: 'rua' | 'calcada';
}
export const AJUSTES: Ajustes = { encaixe: 0.5, levarDentro: true, larguraDaPorta: 1.6, pincel: 'subir', raio: 4, forca: 0.25, classeDaVia: 'rua' };

const MAXIMO = 200;
interface Passo { antes: Mapa; depois: Mapa; nome: string; selecao: ReadonlySet<string> }

/** Guarda o mapa aberto, a seleção e o histórico. Quem desenha escuta daqui; ninguém muda o mapa por fora. */
export class Loja {
  mapa: Mapa;
  selecao: ReadonlySet<string> = new Set();
  porta: PortaEscolhida | null = null;
  ferramenta: Ferramenta = { tipo: 'selecionar' };
  ajustes: Ajustes = AJUSTES;
  /** Piso que se está olhando e editando, e se só ele aparece. É da vista: não entra no arquivo nem no desfazer. */
  andar = 0; so = false;
  private feitos: Passo[] = []; private desfeitos: Passo[] = [];
  /** Mapa de antes de um arraste ou de um campo sendo mexido. Enquanto existe, nada vai para o histórico. */
  private base: Mapa | null = null;
  private ouvintes: [ReadonlySet<Assunto>, (a: ReadonlySet<Assunto>) => void][] = [];

  constructor(mapa: Mapa) { this.mapa = mapa; }
  ouvir(assuntos: readonly Assunto[], faz: (a: ReadonlySet<Assunto>) => void): void { this.ouvintes.push([new Set(assuntos), faz]); }
  avisar(...assuntos: Assunto[]): void { const a = new Set(assuntos); for (const [quer, faz] of this.ouvintes) if (assuntos.some((x) => quer.has(x))) faz(a); }

  get mexendo(): boolean { return this.base !== null; }
  /** Mostra uma mudança que ainda pode ser cancelada. */
  previa(mapa: Mapa): void { this.base ??= this.mapa; if (mapa !== this.mapa) { this.mapa = mapa; this.avisar('mapa'); } }
  cancelar(): void { if (!this.base) return; this.mapa = this.base; this.base = null; this.arrumar(); this.avisar('mapa', 'selecao'); }
  /** Grava uma mudança no histórico. Sem mapa, confirma a prévia. */
  gravar(nome: string, mapa: Mapa = this.mapa, selecao?: ReadonlySet<string>): boolean {
    const antes = this.base ?? this.mapa;
    this.base = null;
    if (mapa === antes) return false;
    this.feitos.push({ antes, depois: mapa, nome, selecao: this.selecao }); if (this.feitos.length > MAXIMO) this.feitos.shift();
    this.desfeitos = []; this.mapa = mapa;
    if (selecao) { this.selecao = selecao; this.porta = null; }
    this.arrumar(); this.avisar('mapa', 'selecao'); return true;
  }
  get podeDesfazer(): string | null { return this.feitos.at(-1)?.nome ?? null; }
  get podeRefazer(): string | null { return this.desfeitos.at(-1)?.nome ?? null; }
  desfazer(): string | null {
    this.cancelar();
    const p = this.feitos.pop(); if (!p) return null;
    this.desfeitos.push(p); this.mapa = p.antes; this.selecao = p.selecao; this.arrumar(); this.avisar('mapa', 'selecao'); return p.nome;
  }
  refazer(): string | null {
    this.cancelar();
    const p = this.desfeitos.pop(); if (!p) return null;
    this.feitos.push(p); this.mapa = p.depois; this.arrumar(); this.avisar('mapa', 'selecao'); return p.nome;
  }

  /** Quantos pisos o mapa tem, contando o térreo e os terraços. */
  get pisos(): number { return Math.max(1, ...alturasDe(this.mapa).plataformas.map((p) => p.pisos)); }
  verAndar(n: number, so = this.so): void { const k = Math.min(this.pisos - 1, Math.max(0, n)); if (k === this.andar && so === this.so) return; this.andar = k; this.so = so; this.porta = null; this.avisar('andar', 'selecao'); }
  escolher(ids: Iterable<string>, porta: PortaEscolhida | null = null): void { this.selecao = new Set(ids); this.porta = porta; this.avisar('selecao'); }
  /** Pegar uma peça nova larga a escolha anterior. Entrada não, porque costuma ser para o edifício escolhido. */
  usar(f: Ferramenta): void { this.ferramenta = f; if (this.selecao.size && !['selecionar', 'mao', 'entrada', 'janela', 'quebra'].includes(f.tipo)) this.escolher([]); this.avisar('ferramenta'); }
  ajustar(a: Partial<Ajustes>): void { this.ajustes = { ...this.ajustes, ...a }; this.avisar('ajustes'); }

  /** Tira da seleção o que não existe mais. */
  private arrumar(): void {
    const existe = new Set([...this.mapa.itens.map((i) => i.id), ...this.mapa.trajetos.map((t) => t.id)]);
    if ([...this.selecao].some((id) => !existe.has(id))) this.selecao = new Set([...this.selecao].filter((id) => existe.has(id)));
    if (this.porta) { const p = this.porta, e = this.mapa.itens.find((i) => i.id === p.item); if (e?.tipo !== 'edificio' || p.indice >= vaos(e, p.que ?? 'portas').length) this.porta = null; }
    if (this.andar && this.andar >= this.pisos) { this.andar = this.pisos - 1; this.avisar('andar'); }
  }
}
