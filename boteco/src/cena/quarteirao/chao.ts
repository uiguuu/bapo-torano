import * as T from 'three';
import type { Limite } from '../../sim/planta.ts';
import { tela } from '../malha.ts';

/** Os pisos que os mapas dividem: cada lugar tem o seu, para dar para saber onde se está só de olhar para o chão. */

function repetida(w: number, h: number, metros: [number, number], area: Limite, desenhar: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const t = tela(w, h, desenhar);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set((area.x1 - area.x0) / metros[0], (area.z1 - area.z0) / metros[1]);
  return t;
}
/** Ladrilho em grade, com uma cor por posição. */
export const ladrilho = (area: Limite, lado: number, cores: string[], rejunte: string) => repetida(256, 256, [lado * 2, lado * 2], area, (c) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = cores[(i + j) % cores.length]; c.fillRect(i * 128, j * 128, 128, 128); c.strokeStyle = rejunte; c.lineWidth = 4; c.strokeRect(i * 128, j * 128, 128, 128); }
});
export const pedraPortuguesa = (area: Limite) => repetida(512, 256, [3.3, 1.7], area, (c) => {
  c.fillStyle = '#ece7db'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#8d8a92';
  for (const y of [40, 168]) {
    c.beginPath();
    for (let x = 0; x <= 512; x += 8) c.lineTo(x, y + Math.sin((x / 512) * Math.PI * 4) * 26);
    for (let x = 512; x >= 0; x -= 8) c.lineTo(x, y + 48 + Math.sin((x / 512) * Math.PI * 4) * 26);
    c.fill();
  }
});
export const concreto = (area: Limite, cor: string, risco: string) => repetida(256, 256, [2, 2], area, (c) => { c.fillStyle = cor; c.fillRect(0, 0, 256, 256); c.strokeStyle = risco; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); });
export const paralelepipedo = (area: Limite) => repetida(256, 256, [1.6, 1.6], area, (c) => {
  c.fillStyle = '#6d6558'; c.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#938975', '#a0957f', '#897f6d'][(i * 5 + j * 3 + 9) % 3]; c.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); }
});
export const praca = (area: Limite) => repetida(512, 512, [4.4, 4.4], area, (c) => {
  c.fillStyle = '#e9c9a0'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#d9a878'; c.lineWidth = 22;
  for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512], [256, 256]]) for (const r of [70, 130, 190]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
});
