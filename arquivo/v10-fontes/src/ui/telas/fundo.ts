import { lousa, papel } from '../tinta/materiais.ts';
import type { Tela } from '../tinta/pincel.ts';
import { vestir } from './grade.ts';

const MATERIAIS: Record<string, (w: number, h: number) => Tela> = { lousa, papel };
/** Pinta a madeira ou o papel atrás de cada janela com data-fundo, e refaz quando ela muda de tamanho. */
export function ligarFundos(): void {
  const px = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 2;
  const ver = new ResizeObserver((l) => { for (const { target: e } of l) { const f = e as HTMLElement, n = px(), w = Math.round(f.offsetWidth / n), h = Math.round(f.offsetHeight / n), chave = `${w}x${h}x${n}`; if (!w || !h || f.dataset.pintado === chave) continue; f.dataset.pintado = chave; vestir(f, MATERIAIS[f.dataset.fundo!](w, h), n); } });
  for (const e of document.querySelectorAll('[data-fundo]')) ver.observe(e);
}
