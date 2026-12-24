import * as T from 'three';
import { dado } from '../visual/sorteio.ts';

/** Pisos pintados em tela, para não depender de imagem nenhuma. */
function tela(w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void, rx: number, ry: number): T.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pintar(cv.getContext('2d')!);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
/** Piso de caquinho: cacos de cerâmica vermelha com um ou outro amarelo e preto. Emenda nas quatro bordas. */
export function caquinho(rx: number, ry: number): T.CanvasTexture {
  return tela(1024, 1024, (c) => {
    const n = 11, L = 1024 / n, r = dado(7), P = Array.from({ length: n * n }, () => [0.5 + (r() - 0.5) * 0.62, 0.5 + (r() - 0.5) * 0.62]), ponto = (i: number, j: number): [number, number] => { const [x, y] = P[(((j % n) + n) % n) * n + (((i % n) + n) % n)]; return [(i + x) * L, (j + y) * L]; };
    c.fillStyle = '#e3c9a4'; c.fillRect(0, 0, 1024, 1024);
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const id = (((j % n) + n) % n) * n + (((i % n) + n) % n), s = dado(id * 97 + 3), q = [ponto(i, j), ponto(i + 1, j), ponto(i + 1, j + 1), ponto(i, j + 1)], corta = s() < 0.45 ? (s() < 0.5 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) : [[0, 1, 2, 3]];
      for (const f of corta) {
        const k = s(), cor = k < 0.1 ? '#e9b44c' : k < 0.17 ? '#3a3338' : ['#c4543a', '#b8472f', '#cf6243', '#a94330'][Math.floor(s() * 4)], cx = f.reduce((a, v) => a + q[v][0], 0) / f.length, cy = f.reduce((a, v) => a + q[v][1], 0) / f.length;
        c.fillStyle = cor; c.beginPath(); f.forEach((v, m) => { const x = cx + (q[v][0] - cx) * 0.87, y = cy + (q[v][1] - cy) * 0.87; if (m) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fill();
      }
    }
  }, rx, ry);
}
/** Calçada de pedra portuguesa em ondas. */
export const ondas = (rx: number, ry: number) => tela(512, 512, (c) => {
  c.fillStyle = '#f0e2c8'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#77716c';
  for (const y0 of [64, 320]) { c.beginPath(); for (let x = 0; x <= 512; x += 8) c.lineTo(x, y0 + Math.sin((x / 512) * Math.PI * 2) * 60); for (let x = 512; x >= 0; x -= 8) c.lineTo(x, y0 + 118 + Math.sin((x / 512) * Math.PI * 2) * 60); c.fill(); }
}, rx, ry);
