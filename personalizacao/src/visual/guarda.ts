import { chaveDe, copiar, exportarColecao, importar, LIMITES, type Visual } from './formato.ts';

/** Favoritos e último visual, neste navegador. Sem armazenamento disponível, tudo funciona e só não fica guardado. */
const FAVORITOS = 'bapo.guarda-roupa.favoritos', ULTIMO = 'bapo.guarda-roupa.ultimo';
const ler = (k: string): Visual[] => { try { const t = localStorage.getItem(k); return t ? importar(t).visuais : []; } catch { return []; } };
const gravar = (k: string, vs: Visual[]): boolean => { try { if (vs.length) localStorage.setItem(k, exportarColecao(vs)); else localStorage.removeItem(k); return true; } catch { return false; } };

export class Favoritos {
  lista: Visual[] = ler(FAVORITOS);
  /** false quando o navegador não deixou gravar: vale só até fechar a aba. */
  gravou = true;
  tem(v: Visual): boolean { const k = chaveDe(v); return this.lista.some((x) => chaveDe(x) === k); }
  get cheio(): boolean { return this.lista.length >= LIMITES.colecao; }
  /** Põe na frente. O mesmo visual com outro nome troca o nome em vez de repetir. */
  guardar(v: Visual): void { const k = chaveDe(v); this.lista = [copiar(v), ...this.lista.filter((x) => chaveDe(x) !== k)].slice(0, LIMITES.colecao); this.gravou = gravar(FAVORITOS, this.lista); }
  repor(vs: Visual[]): void { this.lista = vs; this.gravou = gravar(FAVORITOS, vs); }
  tirar(v: Visual): void { const k = chaveDe(v); this.lista = this.lista.filter((x) => chaveDe(x) !== k); this.gravou = gravar(FAVORITOS, this.lista); }
}
export const lembrar = (v: Visual) => void gravar(ULTIMO, [v]);
export const ultimo = (): Visual | undefined => ler(ULTIMO)[0];
