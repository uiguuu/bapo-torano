import type { Encaixe } from './pecas/tipos.ts';
import { pecaDe } from './pecas/catalogo.ts';
import { arrumarNome, copiar, iguais, original, vestir, type Visual } from './visual/formato.ts';

/** O visual que está sendo editado, com desfazer e refazer. A tela só lê daqui e avisa por aqui. */
export class Estado {
  private atual: Visual; private antes: Visual[] = []; private depois: Visual[] = []; private ouvintes: (() => void)[] = [];
  /** Mudanças seguidas na mesma cor contam como uma só, para arrastar no seletor não encher o desfazer. */
  private seguida = '';
  constructor(v: Visual = original()) { this.atual = copiar(v); }
  get visual(): Visual { return this.atual; }
  get podeDesfazer(): boolean { return this.antes.length > 0; }
  get podeRefazer(): boolean { return this.depois.length > 0; }
  ouvir(f: () => void): void { this.ouvintes.push(f); }
  private avisar(): void { for (const f of this.ouvintes) f(); }

  trocar(v: Visual, seguida = ''): void {
    if (iguais(v, this.atual) && v.nome === this.atual.nome) return;
    if (!seguida || seguida !== this.seguida) { this.antes.push(this.atual); if (this.antes.length > 100) this.antes.shift(); }
    this.seguida = seguida; this.depois = []; this.atual = copiar(v); this.avisar();
  }
  /** Veste a peça. Sem cores, usa as de fábrica. Roupa inteira tira a calça, e calça tira a roupa inteira. */
  vestir(id: string, cores?: string[]): void {
    const p = pecaDe(id)!, v = copiar(this.atual); v.pecas[p.encaixe] = vestir(id, cores);
    for (const e of p.ocupa ?? []) delete v.pecas[e];
    for (const [e, x] of Object.entries(v.pecas) as [Encaixe, { id: string }][]) if (e !== p.encaixe && pecaDe(x.id)!.ocupa?.includes(p.encaixe)) delete v.pecas[e];
    this.trocar(v);
  }
  tirar(e: Encaixe): void { const v = copiar(this.atual); delete v.pecas[e]; this.trocar(v); }
  colorir(e: Encaixe, i: number, cor: string): void { const v = copiar(this.atual); if (!v.pecas[e]) return; v.pecas[e]!.cores[i] = cor.toLowerCase(); this.trocar(v, `${e}${i}`); }
  coresDeFabrica(e: Encaixe): void { const p = this.atual.pecas[e]; if (p) { const v = copiar(this.atual); v.pecas[e] = vestir(p.id); this.trocar(v); } }
  /** Volta ao Bapinho rosa, sem nada. */
  restaurar(): void { this.trocar(original()); }
  batizar(nome: string): void { const v = copiar(this.atual); v.nome = arrumarNome(nome); this.trocar(v, 'nome'); }
  desfazer(): void { const v = this.antes.pop(); if (v) { this.depois.push(this.atual); this.atual = v; this.seguida = ''; this.avisar(); } }
  refazer(): void { const v = this.depois.pop(); if (v) { this.antes.push(this.atual); this.atual = v; this.seguida = ''; this.avisar(); } }
}
