import * as T from 'three';
import type { Bairro } from '../../sim/bairro/tipos.ts';
import type { Limite } from '../../sim/planta.ts';
import { pisoSalao } from '../cenario.ts';
import { Molde, tela } from '../malha.ts';

/** Pisos do quarteirão: cada lugar tem o seu, para dar para saber onde se está só de olhar para o chão. */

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

export function criarChao(b: Bairro, l: Limite): T.Group {
  const g = new T.Group(), M = 0.45, molde = new Molde();
  const piso = (a: Limite, y: number, tex: T.Texture) => {
    const m = new T.Mesh(new T.PlaneGeometry(a.x1 - a.x0, a.z1 - a.z0), new T.MeshStandardMaterial({ map: tex, roughness: 0.88 }));
    m.rotation.x = -Math.PI / 2; m.position.set((a.x0 + a.x1) / 2, y, (a.z0 + a.z1) / 2); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); g.add(m);
  };
  const x0 = l.x0 - M, x1 = l.x1 + M, z0 = l.z0 - 0.15, z1 = l.z1 + M;
  const areas: [Limite, (a: Limite) => T.Texture][] = [
    [{ x0: -8, x1: 8, z0, z1: 4.2 }, () => pisoSalao(16, 9.2)],
    [{ x0, x1: -8, z0, z1: 4.2 }, (a) => ladrilho(a, 0.6, ['#fbf1dc', '#e6b95c'], 'rgba(120,80,40,.25)')],
    [{ x0: 10.7, x1, z0, z1: 4.2 }, (a) => ladrilho(a, 0.6, ['#f4fbf8', '#cfe9e2'], 'rgba(60,120,110,.22)')],
    [{ x0: 8, x1: 10.7, z0, z1: 4.2 }, paralelepipedo],
    [{ x0, x1, z0: 4.2, z1: 6.92 }, pedraPortuguesa],
    [{ x0, x1, z0: 13.08, z1: 15.75 }, (a) => concreto(a, '#cfc6b6', 'rgba(90,80,70,.35)')],
    [{ x0, x1: -5.45, z0: 15.75, z1 }, (a) => ladrilho(a, 0.8, ['#eef0ee', '#dfe4e4'], 'rgba(90,100,110,.25)')],
    [{ x0: -5.45, x1, z0: 15.75, z1 }, praca],
  ];
  for (const [a, tex] of areas) piso(a, 0, tex(a));

  // Base de maquete, asfalto um dedo abaixo da calçada, meio-fio e faixas.
  const cx = (x0 + x1) / 2, w = x1 - x0, cz = (l.z0 + z1) / 2, d = z1 - l.z0;
  molde.macia('#5a3a2a', w + 0.7, 0.55, d + 0.9, 0.12, cx, -0.44, cz).caixa('#7a5138', w + 0.4, 0.1, d + 0.5, cx, -0.13, cz);
  molde.caixa('#4b4a53', w, 0.06, 6.2, cx, -0.065, 10);
  for (const z of [7, 13]) molde.caixa('#d8d1c3', w, 0.1, 0.17, cx, -0.045, z);
  for (let x = l.x0 + 1; x < l.x1; x += 2.7) if (!b.faixas.some((f) => x > f.x0 - 1 && x < f.x1 + 1)) molde.caixa('#f5cf5b', 1.3, 0.02, 0.11, x, -0.036, 10);
  for (const f of b.faixas) for (let x = f.x0 + 0.25; x < f.x1; x += 0.62) molde.caixa('#f3efe4', 0.36, 0.02, 5.3, x, -0.036, 10);
  // Manchas e bueiros, para o asfalto não ficar chapado.
  for (const [x, z, r] of [[-7, 11.6, 0.7], [6.6, 8.2, 0.9], [17, 9, 0.6], [-18.5, 11.2, 0.8]]) molde.por(new T.CylinderGeometry(r, r, 0.012, 14), '#43424b', x, -0.032, z);
  for (const [x, z] of [[-5.6, 7.7], [9.4, 12.4]]) molde.por(new T.CylinderGeometry(0.32, 0.32, 0.02, 14), '#6b6a70', x, -0.03, z);
  const m = new T.Mesh(molde.geometria(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); m.receiveShadow = true;
  g.add(m);
  return g;
}
