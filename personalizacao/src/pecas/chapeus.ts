import type { BufferGeometry } from 'three';
import type { Costura, Tinta } from './kit/costura.ts';
import { cinta } from './kit/cabeca.ts';
import { type Anel, aneis, cordao, placa, porAnel, type Ponto } from './kit/formas.ts';
import { chapeu } from './kit/montar.ts';
import type { Aperto, Peca } from './tipos.ts';

const N = 12;
const topo = (frente: number, tras: number): Aperto => ({ tipo: 'topo', frente, tras });
const faixa = (frente: number, tras: number, alto: number): Aperto => ({ tipo: 'faixa', frente, tras, alto });

/** Copa: anéis [altura, quanto do raio da testa]. O primeiro dobra para dentro. */
function copa(c: Costura, rx: number, rz: number, perfil: [y: number, k: number, cz?: number][], tinta: Tinta | ((andar: number, lado: number) => Tinta), lados = N): void {
  const lista: Anel[] = [[perfil[0][0], rx * 0.9, rz * 0.9], ...perfil.map(([y, k, cz = 0]): Anel => [y, rx * k, rz * k, 0, cz])];
  c.por(aneis(lista, lados, { cima: true }), typeof tinta === 'function' ? (t) => (t >= (lista.length - 1) * lados * 2 ? tinta(lista.length - 2, 0) : porAnel(lados, tinta)(t)) : tinta);
}
/** Aba chata em volta. cai é quanto a ponta desce. */
function aba(c: Costura, rx: number, rz: number, larga: number, cai: number, tinta: Tinta, grossa = 0.022, lados = N): void {
  c.por(aneis([[0, rx * 0.92, rz * 0.92], [-cai, rx + larga, rz + larga], [-cai + grossa, rx + larga, rz + larga], [grossa + 0.006, rx * 0.98, rz * 0.98]], lados), tinta);
}
/** Pala de boné: meia-lua que sai da frente. */
function pala(rx: number, rz: number, longe = 0.22, cai = 0.05): BufferGeometry {
  const g: Ponto[] = [], n = 6, abre = 0.98;
  for (let i = 0; i <= n; i++) { const a = -abre + (2 * abre * i) / n; g.push([Math.sin(a) * rx * 1.0, Math.cos(a) * (rz + longe * Math.cos((a / abre) * 1.45))]); }
  for (let i = n; i >= 0; i--) { const a = -abre + (2 * abre * i) / n; g.push([Math.sin(a) * rx * 0.94, Math.cos(a) * rz * 0.94]); }
  // Desenhada no plano XY e deitada: o y da placa vira a profundidade.
  return placa(g.map(([x, z]): Ponto => [x, -z]), (_x, y) => 0.012 - cai * Math.max(0, (-y - rz * 0.6) / longe) ** 1.3, 0.024, true).rotateX(-Math.PI / 2);
}

export const CHAPEUS: Peca[] = [
  chapeu('palha', 'Chapéu de palha', { Palha: '#f2c95c', Fita: '#c8362a' }, topo(0.2, 0.1), (c, rx, rz) => {
    aba(c, rx, rz, 0.19, 0.035, 1); copa(c, rx, rz, [[0.01, 1], [0.085, 0.97], [0.24, 0.86], [0.31, 0.62]], (a) => (a === 1 ? 2 : 1));
  }),
  chapeu('bone', 'Boné', { Tecido: '#2f6fb7', Pala: '#f4efe2' }, topo(0.2, 0.08), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.01], [0.14, 0.975], [0.25, 0.76], [0.325, 0.32]], 1); c.por(pala(rx, rz, 0.17, 0.02), 2); c.bola(2, 0.035, { y: 0.335, sy: 0.6 });
  }),
  chapeu('bone-virado', 'Boné virado', { Tecido: '#d8412f', Pala: '#2b2f3a' }, topo(0.19, 0.1), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.01], [0.14, 0.975], [0.25, 0.76], [0.325, 0.32]], 1);
    c.por(pala(rx, rz), 2, { ry: Math.PI }); c.bola(2, 0.035, { y: 0.335, sy: 0.6 });
  }),
  chapeu('gorro', 'Gorro de lã', { Lã: '#2f8f83', Barra: '#fff0cf' }, topo(0.19, 0.02), (c, rx, rz) => {
    copa(c, rx, rz, [[0.08, 1.0], [0.2, 0.92], [0.31, 0.7], [0.39, 0.3]], 1);
    c.por(aneis([[-0.01, rx * 0.95, rz * 0.95], [0, rx + 0.03, rz + 0.03], [0.1, rx + 0.024, rz + 0.024], [0.115, rx * 0.95, rz * 0.95]], N), 2); c.por(bolaMacia(), 2, { y: 0.45, sx: 0.095, sy: 0.09, sz: 0.095 });
  }),
  chapeu('coco', 'Chapéu-coco', { Feltro: '#3d3a4a', Fita: '#d9a13b' }, topo(0.2, 0.12), (c, rx, rz) => {
    c.por(aneis([[0, rx * 0.92, rz * 0.92], [0.0, rx + 0.09, rz + 0.075], [0.045, rx + 0.105, rz + 0.085], [0.03, rx * 0.98, rz * 0.98]], N), 1);
    copa(c, rx, rz, [[0.02, 0.99], [0.09, 0.98], [0.22, 0.88], [0.31, 0.62], [0.345, 0.25]], (a) => (a === 1 ? 2 : 1));
  }),
  chapeu('chef', 'Touca de cozinha', { Tecido: '#fdf8ec', Barra: '#e4dccb' }, topo(0.18, 0.1), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.03], [0.16, 1.02], [0.2, 1.1], [0.36, 1.2], [0.47, 1.0], [0.5, 0.5]], (a) => (a <= 1 ? 2 : 1), 10);
  }),
  chapeu('obra', 'Capacete de obra', { Casco: '#ffc928', Friso: '#fff4cf' }, topo(0.19, 0.07), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.03], [0.13, 1.0], [0.25, 0.78], [0.325, 0.36]], 1); aba(c, rx, rz, 0.05, 0.01, 1); c.por(pala(rx, rz, 0.1, 0.015), 1);
    c.por(cordao([[0, 0.14, rz * 1.0], [0, 0.265, rz * 0.78], [0, 0.345, rz * 0.3], [0, 0.345, -rz * 0.3], [0, 0.265, -rz * 0.78], [0, 0.14, -rz * 1.0]], 0.036), 2);
  }),
  chapeu('bombeiro', 'Capacete de bombeiro', { Casco: '#d2281f', Detalhe: '#ffc928' }, topo(0.2, 0.02), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.03], [0.14, 1.0], [0.27, 0.78], [0.35, 0.34]], 1);
    c.por(aneis([[0.0, rx * 0.92, rz * 0.92], [-0.03, rx + 0.09, rz + 0.13, 0, -0.05], [0.0, rx + 0.09, rz + 0.13, 0, -0.05], [0.035, rx * 0.98, rz * 0.98]], N), 1);
    c.por(cordao([[0, 0.16, rz * 0.99], [0, 0.3, rz * 0.74], [0, 0.38, rz * 0.2], [0, 0.38, -rz * 0.3], [0, 0.29, -rz * 0.8], [0, 0.12, -rz * 1.03]], 0.045), 2);
    c.por(placa([[-0.075, 0.23], [0.075, 0.23], [0.085, 0.12], [0, 0.04], [-0.085, 0.12]], (_x, y) => rz * 1.06 - (y - 0.04) * 0.28, 0.06), 2);
  }),
  chapeu('quepe', 'Quepe', { Tecido: '#2b4a86', Faixa: '#ffd45e' }, topo(0.2, 0.12), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1], [0.1, 1], [0.12, 1.02], [0.23, 1.2, 0.02], [0.28, 1.12, 0.0], [0.27, 0.5]], (a) => (a === 1 ? 2 : 1)); c.por(pala(rx, rz, 0.1, 0.03), '#20222c');
    c.bola(2, 0.045, { y: 0.17, z: rz * 1.12, sz: 0.5 });
  }),
  chapeu('couro', 'Chapéu de couro', { Couro: '#a8622d', Enfeite: '#ffe2a0' }, topo(0.2, 0.08), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1], [0.14, 0.97], [0.25, 0.8], [0.32, 0.4]], 1);
    const lua: Ponto[] = [[-0.6, 0.02], [-0.55, 0.2], [-0.38, 0.38], [-0.14, 0.48], [0.14, 0.48], [0.38, 0.38], [0.55, 0.2], [0.6, 0.02], [0.42, -0.0], [0.15, 0.03], [-0.15, 0.03], [-0.42, 0.0]];
    const frente = (x: number) => rz * 1.05 - Math.abs(x) ** 1.8 * 0.62; c.por(placa(lua, frente, 0.03, true), 1);
    for (const [x, y] of [[-0.3, 0.24], [0, 0.3], [0.3, 0.24]]) c.por(aneis([[0, 0.06, 0.06], [0.025, 0.02, 0.02]], 5, { cima: true }), 2, { x, y, z: frente(x) - 0.002, rx: Math.PI / 2, ry: 0 });
  }),
  chapeu('lenco', 'Lenço na cabeça', { Tecido: '#d8412f', Bolinhas: '#fff4e0' }, topo(0.2, 0.03), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1], [0.14, 0.97], [0.25, 0.78], [0.33, 0.36]], 1);
    for (const l of [-1, 1]) c.por(placa([[0, 0], [l * 0.05, 0.03], [l * 0.17, -0.09], [l * 0.09, -0.15]], () => 0.0, 0.025, true), 1, { y: 0.03, z: -rz * 0.98 });
    c.bola(1, 0.05, { y: 0.03, z: -rz * 1.0 });
    for (const [a, y, k] of [[-0.5, 0.08, 0.985], [0.05, 0.1, 0.985], [0.6, 0.08, 0.985], [1.5, 0.07, 0.985], [-1.5, 0.07, 0.985], [2.4, 0.09, 0.985], [-2.4, 0.09, 0.985], [0.3, 0.2, 0.85], [-0.35, 0.2, 0.85]]) c.bola(2, 0.032, { x: Math.sin(a) * rx * k, y, z: Math.cos(a) * rz * k });
  }),
  chapeu('coroa', 'Coroa de papel', { Papel: '#ffcf3f', Pedras: '#d8412f' }, faixa(0.26, 0.2, 0.1), (c, rx, rz) => {
    c.por(coroa(rx + 0.02, rz + 0.02, Array.from({ length: 12 }, (_, i) => (i % 2 ? 0.2 : 0.09))), 1);
    for (let i = 0; i < 6; i++) { const a = ((i * 2 + 1.5) / 12) * Math.PI * 2; c.bola(2, 0.03, { x: Math.sin(a) * (rx + 0.032), y: 0.21, z: Math.cos(a) * (rz + 0.032) }); }
  }),
  chapeu('festa', 'Chapeuzinho de festa', { Cone: '#36a9c9', Listras: '#ffd45e' }, topo(0.31, 0.27), (c) => {
    c.por(aneis([[-0.03, 0.16, 0.16], [0, 0.235, 0.215], [0.11, 0.173, 0.158], [0.22, 0.112, 0.102], [0.33, 0.05, 0.046], [0.42, 0.004, 0.004]], 8), porAnel(8, (a) => (a % 2 ? 1 : 2)), { y: 0.04 }); c.por(bolaMacia(), 2, { y: 0.47, sx: 0.06, sy: 0.06, sz: 0.06 });
  }),
  chapeu('panela', 'Panela', { Metal: '#b9c3cc', Cabo: '#2b2f3a' }, topo(0.21, 0.13), (c, rx, rz) => {
    copa(c, rx, rz, [[0, 1.05], [0.03, 1.05], [0.035, 1.0], [0.29, 0.97], [0.315, 0.9]], 1); c.caixa(2, 0.36, 0.05, 0.085, { x: -rx - 0.2, y: 0.2, rz: -0.06 }); c.caixa(1, 0.05, 0.04, 0.12, { x: rx + 0.03, y: 0.2 });
  }),
  chapeu('cone', 'Cone de trânsito', { Cone: '#ff6b1f', Faixa: '#fff6e6' }, topo(0.23, 0.17), (c, rx, rz) => {
    c.por(aneis([[-0.02, 0.36, 0.33], [-0.02, 0.62, 0.56], [0.03, 0.62, 0.56], [0.03, 0.4, 0.36]], 4), 1, { ry: 0 });
    c.por(aneis([[0.02, rx * 0.98, rz * 1.02], [0.17, 0.35, 0.33], [0.31, 0.255, 0.24], [0.46, 0.155, 0.145], [0.6, 0.06, 0.056]], 10, { cima: true }), (t) => (Math.floor(t / 20) === 1 ? 2 : 1));
  }),
  chapeu('viseira', 'Viseira', { Tecido: '#3aa76d', Faixa: '#fff4e0' }, faixa(0.2, 0.12, 0.09), (c, rx, rz) => {
    c.por(cintura(0.16, [0, 0.085]), 2); c.por(pala(rx, rz, 0.18, 0.025), 1);
  }),
  chapeu('faixa', 'Faixa de esporte', { Faixa: '#fff4e0', Listra: '#d8412f' }, faixa(0.19, 0.08, 0.1), (c) => {
    c.por(cintura(0.135, [0, 0.032, 0.062, 0.092]), porAnel(16, (a) => (a === 2 ? 2 : 1)));
  }),
  chapeu('flor', 'Faixa com flor', { Pétalas: '#ffd45e', Faixa: '#7b3fa0' }, faixa(0.22, 0.1, 0.08), (c, rx, rz) => {
    c.por(cintura(0.16, [0, 0.045]), 2);
    const a = 0.72, x = Math.sin(a) * rx * 1.03, z = Math.cos(a) * rz * 1.03; for (let i = 0; i < 5; i++) { const g = (i / 5) * Math.PI * 2; c.por(bolaChata(), 1, { x: x + Math.cos(g) * 0.085 * Math.cos(a), y: 0.05 + Math.sin(g) * 0.085, z: z - Math.cos(g) * 0.085 * Math.sin(a), ry: a, sx: 0.075, sy: 0.075, sz: 0.035 }); }
    c.bola('#a4501c', 0.048, { x: x * 1.05, y: 0.05, z: z * 1.05 });
  }),
  chapeu('pescador', 'Chapéu de pescador', { Tecido: '#8a9a4a', Fita: '#4d5a2a' }, topo(0.21, 0.12), (c, rx, rz) => {
    aba(c, rx, rz, 0.12, 0.085, 1, 0.024); copa(c, rx, rz, [[0.015, 0.99], [0.075, 0.96], [0.22, 0.84], [0.29, 0.74]], (a) => (a === 1 ? 2 : 1));
  }),
];

function bolaMacia() { return aneis([[-1, 0.3, 0.3], [-0.45, 0.9, 0.9], [0.45, 0.9, 0.9], [1, 0.3, 0.3]], 6, { baixo: true, cima: true }); }
function bolaChata() { return aneis([[0, 1, 1], [1, 0.45, 0.45]], 5, { cima: true, baixo: true }).rotateX(Math.PI / 2); }
/** Fita que abraça a cabeça: acompanha a curva e fecha na pele em cima e embaixo. y0 é a altura da linha do chapéu. */
function cintura(y0: number, ys: number[]) { return aneis([cinta(y0 + ys[0] - 0.004, -0.01), ...ys.map((y) => cinta(y0 + y, 0.066)), cinta(y0 + ys[ys.length - 1] + 0.012, -0.01)].map(([y, x, z]): Anel => [y - y0, x, z]), 16); }
/** Fita em volta com o alto recortado em pontas, fechada por dentro e por fora. */
function coroa(rx: number, rz: number, altos: number[]) {
  const n = altos.length, g = aneis([[0, rx * 0.95, rz * 0.95], [0, rx, rz], [1, rx * 1.04, rz * 1.04], [1, rx * 0.99, rz * 0.99], [0, rx * 0.95, rz * 0.95]], n), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setY(i, altos[i % n]);
  return g;
}
