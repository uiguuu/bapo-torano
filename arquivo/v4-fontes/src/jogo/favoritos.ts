import { lerCodigo, MAX_CODIGO } from './codigo.ts';

/** Momentos guardados no navegador, com uma anotação curta. Podem sair e entrar por arquivo, sempre conferidos. */
export interface Favorito { codigo: string; nota: string; quando: string }
export const MAX_NOTA = 140, MAX_FAVORITOS = 200;
const CHAVE = 'bapo.favoritos', FORMATO = 'bapo-torano-favoritos';

/** Só passa o que tem o formato certo e um código que abre. O resto some sem quebrar nada. */
function conferir(x: unknown): Favorito | null {
  if (typeof x !== 'object' || x === null) return null;
  const { codigo, nota, quando } = x as Record<string, unknown>;
  if (typeof codigo !== 'string' || codigo.length > MAX_CODIGO || !lerCodigo(codigo)) return null;
  const d = typeof quando === 'string' ? new Date(quando) : new Date(NaN);
  return { codigo, nota: typeof nota === 'string' ? nota.replace(/\s+/g, ' ').trim().slice(0, MAX_NOTA) : '', quando: Number.isNaN(d.getTime()) ? '' : d.toISOString() };
}

export interface Gaveta { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void }
export class Favoritos {
  lista: Favorito[] = [];
  /** false quando o navegador não deixou guardar: vale só até fechar. */
  guardou = true;
  private gaveta: Gaveta | null;

  constructor(gaveta: Gaveta | null) {
    this.gaveta = gaveta;
    try { const v: unknown = JSON.parse(gaveta?.getItem(CHAVE) ?? '[]'); if (Array.isArray(v)) this.lista = v.map(conferir).filter((f) => f !== null).slice(0, MAX_FAVORITOS); } catch { /* conteúdo estragado: começa vazio */ }
  }
  private salvar(): void { try { if (!this.gaveta) throw 0; this.gaveta.setItem(CHAVE, JSON.stringify(this.lista)); this.guardou = true; } catch { this.guardou = false; } }

  guardar(codigo: string, nota: string): boolean {
    const f = conferir({ codigo, nota, quando: new Date().toISOString() });
    if (!f || this.lista.length >= MAX_FAVORITOS) return false;
    this.lista.unshift(f); this.salvar(); return true;
  }
  tirar(i: number): void { this.lista.splice(i, 1); this.salvar(); }

  exportar(): string { return JSON.stringify({ formato: FORMATO, versao: 1, favoritos: this.lista }, null, 2); }
  /** Junta com o que já existe, sem repetir. Devolve quantos entraram e quantos foram recusados, ou null se o arquivo não é deste jogo. */
  importar(texto: string): { entraram: number; recusados: number } | null {
    let v: unknown; try { v = JSON.parse(texto); } catch { return null; }
    const bruto = (v as { formato?: unknown; favoritos?: unknown } | null);
    if (bruto?.formato !== FORMATO || !Array.isArray(bruto.favoritos)) return null;
    let entraram = 0;
    for (const x of bruto.favoritos) {
      const f = conferir(x);
      if (!f || this.lista.length >= MAX_FAVORITOS || this.lista.some((g) => g.codigo === f.codigo && g.nota === f.nota)) continue;
      this.lista.push(f); entraram++;
    }
    this.salvar();
    return { entraram, recusados: bruto.favoritos.length - entraram };
  }
}
