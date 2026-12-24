import { escreverMapa, lerTexto } from '../modelo/arquivo.ts';
import type { Mapa } from '../modelo/tipos.ts';

/** Tudo que fica no navegador. O nome das chaves separa o editor do jogo, que pode dividir o mesmo lugar em arquivos locais. */
const CHAVE = { rascunho: 'bapo-editor-v2.rascunho', lista: 'bapo-editor-v2.mapas', mapa: (id: string) => `bapo-editor-v2.mapa.${id}`, preferencias: 'bapo-editor-v2.preferencias' } as const;
export const RESERVA = 'reserva';

export interface Guardado { id: string; nome: string; quando: number; pecas: number }
export type Gaveta = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Mapas guardados neste navegador. Todo método aguenta gaveta cheia, bloqueada ou com lixo dentro. */
export class Gavetas {
  private g: Gaveta | null;
  constructor(g: Gaveta | null) { this.g = g; }
  get funciona(): boolean { if (!this.g) return false; try { this.g.setItem('bapo-editor-v2.teste', '1'); this.g.removeItem('bapo-editor-v2.teste'); return true; } catch { return false; } }

  private ler(chave: string): string | null { try { return this.g?.getItem(chave) ?? null; } catch { return null; } }
  private por(chave: string, v: string): boolean { try { if (!this.g) return false; this.g.setItem(chave, v); return true; } catch { return false; } }
  private abrirChave(chave: string): Mapa | null { const t = this.ler(chave); if (!t) return null; try { const c = lerTexto(t); return c.tipo === 'mapa' ? c.mapa : null; } catch { return null; } }

  guardarRascunho(m: Mapa): boolean { return this.por(CHAVE.rascunho, escreverMapa(m, true)); }
  rascunho(): Mapa | null { return this.abrirChave(CHAVE.rascunho); }
  /** Havia algo guardado que não pôde ser lido? */
  get rascunhoEstragado(): boolean { return this.ler(CHAVE.rascunho) !== null && this.rascunho() === null; }

  lista(): Guardado[] {
    try {
      const v: unknown = JSON.parse(this.ler(CHAVE.lista) ?? '[]');
      if (!Array.isArray(v)) return [];
      return v.filter((x): x is Guardado => typeof x === 'object' && x !== null && typeof x.id === 'string' && typeof x.nome === 'string' && Number.isFinite(x.quando) && Number.isFinite(x.pecas)).sort((a, b) => b.quando - a.quando);
    } catch { return []; }
  }
  guardar(m: Mapa, id: string, quando = Date.now()): boolean {
    if (!this.por(CHAVE.mapa(id), escreverMapa(m, true))) return false;
    return this.por(CHAVE.lista, JSON.stringify([...this.lista().filter((x) => x.id !== id), { id, nome: m.nome, quando, pecas: m.itens.length }]));
  }
  abrir(id: string): Mapa | null { return this.abrirChave(CHAVE.mapa(id)); }
  apagar(id: string): void { try { this.g?.removeItem(CHAVE.mapa(id)); } catch { /* segue: a lista ainda é atualizada */ } this.por(CHAVE.lista, JSON.stringify(this.lista().filter((x) => x.id !== id))); }

  preferencias(): Record<string, unknown> { try { const v: unknown = JSON.parse(this.ler(CHAVE.preferencias) ?? '{}'); return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; } }
  guardarPreferencias(p: Record<string, unknown>): void { this.por(CHAVE.preferencias, JSON.stringify(p)); }
  static ehRascunho(chave: string | null): boolean { return chave === CHAVE.rascunho; }
}
/** Pode lançar erro só de encostar em localStorage, quando o navegador bloqueia dados do site. */
export function gavetaDoNavegador(): Gaveta | null { try { return window.localStorage; } catch { return null; } }
