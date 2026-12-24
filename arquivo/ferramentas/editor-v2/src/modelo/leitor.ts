/** Lê valores vindos de um arquivo sem confiar em nada: anota cada problema com o lugar exato e nunca copia campo desconhecido. */
export type Cru = Record<string, unknown>;

export class Leitor {
  readonly problemas: string[] = [];
  falha(onde: string, o_que: string): void { this.problemas.push(`${onde}: ${o_que}`); }

  objeto(v: unknown, onde: string): Cru | null {
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return v as Cru;
    this.falha(onde, 'deveria ser um objeto { }'); return null;
  }
  lista(o: Cru, campo: string, onde: string, max: number, opcional = false): unknown[] {
    const v = o[campo], lugar = junta(onde, campo);
    if (v === undefined && opcional) return [];
    if (!Array.isArray(v)) { this.falha(lugar, v === undefined ? 'está faltando' : 'deveria ser uma lista [ ]'); return []; }
    if (v.length > max) { this.falha(lugar, `tem ${v.length} entradas; o limite é ${max}`); return []; }
    return v;
  }
  numero(o: Cru, campo: string, onde: string, [min, max]: readonly [number, number], padrao?: number): number {
    const v = o[campo];
    if (v === undefined && padrao !== undefined) return padrao;
    if (typeof v !== 'number' || !Number.isFinite(v)) { this.falha(junta(onde, campo), v === undefined ? 'está faltando' : 'deveria ser um número'); return min; }
    if (v < min || v > max) { this.falha(junta(onde, campo), `${v} está fora do permitido, de ${min} a ${max}`); return min; }
    return v === 0 ? 0 : v;
  }
  inteiro(o: Cru, campo: string, onde: string, faixa: readonly [number, number], padrao?: number, dica = 'deveria ser um número inteiro'): number { const v = this.numero(o, campo, onde, faixa, padrao); if (Number.isInteger(v)) return v; this.falha(junta(onde, campo), dica); return faixa[0]; }
  /** Texto curto, em uma linha. Caracteres de controle e de inversão de direção saem. */
  texto(o: Cru, campo: string, onde: string, max: number, vazio = false, padrao?: string): string {
    const v = o[campo];
    if (v === undefined && padrao !== undefined) return padrao;
    if (typeof v !== 'string') { this.falha(junta(onde, campo), v === undefined ? 'está faltando' : 'deveria ser um texto'); return ''; }
    const limpo = limpar(v);
    if (!limpo && !vazio) this.falha(junta(onde, campo), 'está vazio');
    if (limpo.length > max) { this.falha(junta(onde, campo), `tem ${limpo.length} caracteres; o limite é ${max}`); return ''; }
    return limpo;
  }
  cor(o: Cru, campo: string, onde: string, padrao?: string): string {
    const v = o[campo];
    if (v === undefined && padrao !== undefined) return padrao;
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
    this.falha(junta(onde, campo), 'deveria ser uma cor no formato #RRGGBB'); return '#ffffff';
  }
  escolha<T extends string>(o: Cru, campo: string, onde: string, opcoes: readonly T[], padrao?: T): T {
    const v = o[campo];
    if (v === undefined && padrao !== undefined) return padrao;
    if (typeof v === 'string' && (opcoes as readonly string[]).includes(v)) return v as T;
    this.falha(junta(onde, campo), `deveria ser um destes: ${opcoes.join(', ')}`); return opcoes[0];
  }
  logico(o: Cru, campo: string, onde: string, padrao?: boolean): boolean {
    const v = o[campo];
    if (typeof v === 'boolean') return v;
    if (v === undefined && padrao !== undefined) return padrao;
    this.falha(junta(onde, campo), 'deveria ser true ou false'); return false;
  }
}
const junta = (onde: string, campo: string) => (onde ? `${onde}.${campo}` : campo);
/** Controles, quebras de linha e marcas invisíveis de direção não têm lugar num nome. */
export const limpar = (v: string): string => v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/ {2,}/g, ' ').trim();
/** Mostra um pedaço de texto alheio numa mensagem sem deixar que ele tome a tela. */
export const citar = (v: unknown): string => { const t = limpar(typeof v === 'string' ? v : String(v)); return `“${t.length > 40 ? `${t.slice(0, 40)}…` : t}”`; };
