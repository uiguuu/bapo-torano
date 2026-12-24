import type { PisoCalcada, PisoRua, PisoTerreno } from '../modelo/tipos.ts';
import { tela } from './molde.ts';

/** Um pedaço de piso que se repete, com o tamanho dele em metros. Vale para a planta e para a prévia. */
export interface Piso { imagem: HTMLCanvasElement; metros: readonly [number, number] }
const PRONTOS = new Map<string, Piso>();
const uma = (chave: string, w: number, h: number, metros: [number, number], d: (c: CanvasRenderingContext2D) => void): Piso => { let p = PRONTOS.get(chave); if (!p) PRONTOS.set(chave, (p = { imagem: tela(w, h, d), metros })); return p; };
const cheio = (c: CanvasRenderingContext2D, cor: string) => { c.fillStyle = cor; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
/** Salpicos sempre iguais, que dão a volta na borda para o piso emendar. */
function salpicar(c: CanvasRenderingContext2D, cores: string[], n: number, tam: number): void {
  const w = c.canvas.width, h = c.canvas.height;
  for (let i = 0; i < n; i++) { const x = (i * 0.754877 % 1) * w, y = (i * 0.569840 % 1) * h, r = tam * (0.5 + (i * 0.618 % 1)); c.fillStyle = cores[i % cores.length]; for (const ox of [0, -w]) for (const oy of [0, -h]) c.fillRect(x + ox, y + oy, r, r); }
}

export function pisoDaCalcada(p: PisoCalcada): Piso {
  if (p === 'cimento') return uma('c-cimento', 256, 256, [2, 2], (c) => { cheio(c, '#cfc6b6'); salpicar(c, ['#c8bfae', '#d6cebf'], 90, 7); c.strokeStyle = 'rgba(90,80,70,.38)'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); });
  if (p === 'praca') return uma('c-praca', 512, 512, [4.4, 4.4], (c) => { cheio(c, '#e9c9a0'); c.strokeStyle = '#d9a878'; c.lineWidth = 22; for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512], [256, 256]]) for (const r of [70, 130, 190]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } });
  return uma('c-ondas', 512, 256, [3.3, 1.7], (c) => {
    cheio(c, '#ece7db'); c.fillStyle = '#8d8a92';
    for (const y of [40, 168]) { c.beginPath(); for (let x = 0; x <= 512; x += 8) c.lineTo(x, y + Math.sin((x / 512) * Math.PI * 4) * 26); for (let x = 512; x >= 0; x -= 8) c.lineTo(x, y + 48 + Math.sin((x / 512) * Math.PI * 4) * 26); c.fill(); }
  });
}
export function pisoDaRua(p: PisoRua): Piso {
  if (p === 'terra') return uma('r-terra', 256, 256, [4, 4], (c) => { cheio(c, '#b98556'); salpicar(c, ['#a97547', '#c69466', '#9d6b40'], 140, 9); });
  if (p === 'paralelepipedo') return uma('r-pedra', 256, 256, [1.6, 1.6], (c) => { cheio(c, '#6d6558'); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#938975', '#a0957f', '#897f6d'][((i & 3) * 5 + j * 3 + 9) % 3]; c.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); } });
  return uma('r-asfalto', 256, 256, [5, 5], (c) => { cheio(c, '#4b4a53'); salpicar(c, ['#46454e', '#515059', '#43424b'], 160, 7); });
}
export function pisoDoTerreno(p: PisoTerreno): Piso {
  if (p === 'terra') return uma('t-terra', 256, 256, [5, 5], (c) => { cheio(c, '#c4915f'); salpicar(c, ['#b98455', '#cf9f70'], 120, 10); });
  if (p === 'cimento') return uma('t-cimento', 256, 256, [4, 4], (c) => { cheio(c, '#bdb5a6'); salpicar(c, ['#b5ad9d', '#c6bfb1'], 100, 8); c.strokeStyle = 'rgba(90,80,70,.22)'; c.lineWidth = 2; c.strokeRect(0, 0, 256, 256); });
  return uma('t-grama', 256, 256, [5, 5], (c) => { cheio(c, '#7fae62'); salpicar(c, ['#74a358', '#8bb96d', '#6c9b52'], 170, 9); });
}
function misturar(cor: string, com: number, q: number): string { return `#${[1, 3, 5].map((i) => Math.round(parseInt(cor.slice(i, i + 2), 16) * (1 - q) + com * q).toString(16).padStart(2, '0')).join('')}`; }
export const clarear = (cor: string, q: number) => misturar(cor, 255, q);
export const escurecer = (cor: string, q: number) => misturar(cor, 0, q);
/** Ladrilho em xadrez a partir de uma cor só. */
export const ladrilho = (cor: string): Piso => {
  if (PRONTOS.size > 60) for (const k of PRONTOS.keys()) if (k.startsWith('l-')) PRONTOS.delete(k); // arrastar o seletor de cor cria muitas
  return uma(`l-${cor}`, 128, 128, [1.2, 1.2], (c) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? cor : clarear(cor, 0.45); c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(80,50,30,.16)'; c.lineWidth = 2; c.strokeRect(i * 64, j * 64, 64, 64); } });
};
