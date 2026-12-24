import * as T from 'three';
import { DESCE, ESCADARIA as E, ALTO, LIMITE, RUA_Z } from '../../sim/ladeira/terreno.ts';
import type { Limite, Planta } from '../../sim/planta.ts';
import { pisoSalao } from '../cenario.ts';
import { Molde } from '../malha.ts';
import { concreto, ladrilho, paralelepipedo, pedraPortuguesa, praca } from '../quarteirao/chao.ts';

/** O morro da maquete: blocos de terra, pisos inclinados, asfalto e degraus. Tudo segue as alturas que a simulação usa. */

const M = 0.45, X0 = LIMITE.x0 - M, X1 = LIMITE.x1 + M, Z0 = LIMITE.z0 - 0.4, Z1 = LIMITE.z1 + M, FUNDO = -0.4;
const TERRA = '#9a6a45', FAIXA = '#7a5138', ASFALTO = '#4b4a53', GUIA = '#d8d1c3', DEGRAU = '#c9bfae', ESPELHO = '#a79c8a';
type Altura = (x: number, z: number) => number;

/** Bloco com o topo encostado no terreno. Os quatro cantos bastam: cada piso é plano ou inclinado para um lado só. */
export function bloco(a: Limite, altura: Altura, baixo = FUNDO, folga = 0): T.BufferGeometry {
  const g = new T.BoxGeometry(a.x1 - a.x0, 1, a.z1 - a.z0), p = g.getAttribute('position'), cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, e = 0.004;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setXYZ(i, x, p.getY(i) > 0 ? altura(Math.min(a.x1 - e, Math.max(a.x0 + e, x)), Math.min(a.z1 - e, Math.max(a.z0 + e, z))) + folga : baixo, z); }
  g.computeVertexNormals(); return g;
}
/** Corta uma área nos pontos em que a rua começa e termina de descer. */
function lances(a: Limite): Limite[] {
  const c = [a.x0, ...[DESCE.de, DESCE.ate].filter((x) => x > a.x0 && x < a.x1), a.x1];
  return c.slice(1).map((x1, i) => ({ ...a, x0: c[i], x1 }));
}

export function piso(a: Limite, altura: Altura, tex: T.Texture): T.Mesh {
  const g = new T.PlaneGeometry(a.x1 - a.x0, a.z1 - a.z0).rotateX(-Math.PI / 2), p = g.getAttribute('position'), cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, e = 0.004;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setXYZ(i, x, altura(Math.min(a.x1 - e, Math.max(a.x0 + e, x)), Math.min(a.z1 - e, Math.max(a.z0 + e, z))), z); }
  g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: 0.88 })); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}

const terraBatida = (a: Limite) => concreto(a, '#d9a878', 'rgba(140,90,50,.22)');
const cimento = (a: Limite) => concreto(a, '#b9b3aa', 'rgba(80,76,70,.35)');

export function criarTerreno(p: Planta): T.Group {
  const g = new T.Group(), m = new Molde(), alt = p.relevo!.altura, N = { z0: 4.2, z1: RUA_Z.z0 }, S = { z0: RUA_Z.z1, z1: 14.4 };
  const areas: [Limite, (a: Limite) => T.Texture][] = [
    [{ x0: X0, x1: -13, z0: -5.1, z1: 4.2 }, (a) => ladrilho(a, 0.6, ['#fbf1dc', '#e6b95c'], 'rgba(120,80,40,.25)')],
    [{ x0: -13, x1: -4, z0: Z0, z1: 4.2 }, paralelepipedo],
    [{ x0: -4, x1: 12, z0: -5.1, z1: 4.2 }, () => pisoSalao(16, 9.2)],
    [{ x0: 12, x1: X1, z0: Z0, z1: E.z0 }, (a) => ladrilho(a, 0.7, ['#f3e3c6', '#dcb38a'], 'rgba(120,80,50,.22)')],
    [{ x0: 12, x1: E.x0, z0: E.z0, z1: 4.2 }, cimento],
    [{ x0: E.x1, x1: X1, z0: E.z0, z1: 4.2 }, praca],
    [{ x0: X0, x1: -12, ...{ z0: 14.4, z1: Z1 } }, (a) => ladrilho(a, 0.9, ['#c9c6c2', '#b7b3ae'], 'rgba(60,60,60,.3)')],
    ...lances({ x0: X0, x1: X1, ...N }).map((a): [Limite, typeof pedraPortuguesa] => [a, pedraPortuguesa]),
    ...lances({ x0: X0, x1: X1, ...S }).map((a): [Limite, typeof pedraPortuguesa] => [a, (q) => concreto(q, '#cfc6b6', 'rgba(90,80,70,.35)')]),
    [{ x0: -12, x1: 5, z0: 14.4, z1: Z1 }, terraBatida], [{ x0: 5, x1: 12.5, z0: 14.4, z1: Z1 }, praca],
    [{ x0: 12.5, x1: X1, z0: 14.4, z1: Z1 }, (a) => ladrilho(a, 0.8, ['#eef0ee', '#dfe4e4'], 'rgba(90,100,110,.25)')],
  ];
  for (const [a, tex] of areas) g.add(piso(a, alt, tex(a)));

  // Terra por baixo. Cada bloco termina um dedo abaixo do piso que o cobre.
  const cx = (X0 + X1) / 2, w = X1 - X0, cz = (Z0 + Z1) / 2, d = Z1 - Z0;
  m.macia('#5a3a2a', w + 0.7, 0.55, d + 0.7, 0.12, cx, -0.62, cz).caixa(FAIXA, w + 0.4, 0.1, d + 0.4, cx, -0.32, cz);
  for (const a of [{ x0: X0, x1: E.x0, z0: Z0, z1: 4.2 }, { x0: E.x0, x1: X1, z0: Z0, z1: E.z0 }, { x0: X0, x1: -12, z0: 14.4, z1: Z1 }, { x0: -12, x1: 5, z0: 14.4, z1: Z1 }, ...lances({ x0: X0, x1: X1, ...N }), ...lances({ x0: X0, x1: X1, ...S })]) m.por(bloco(a, alt, FUNDO, -0.012), TERRA);
  m.caixa(TERRA, X1 - E.x1, 0.38, 6.8, (E.x1 + X1) / 2, -0.21, 0.8).caixa(TERRA, X1 - 5, 0.38, Z1 - 14.4, (5 + X1) / 2, -0.21, (14.4 + Z1) / 2);
  // Riscos de camada no corte da frente, para o barranco não ficar chapado.
  for (const [y, c] of [[0.7, '#8a5a3a'], [1.7, '#a97850'], [2.5, '#8a5a3a']] as const) m.caixa(c, 11.4 - M, 0.12, 0.02, (X0 - 12) / 2, y, Z1 + 0.005);

  rua(m, p, alt); escada(m);
  const malha = new T.Mesh(m.geometria(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); malha.receiveShadow = malha.castShadow = true;
  g.add(malha); return g;
}

/** Asfalto um dedo abaixo da calçada, guias, faixa tracejada e faixas de pedestre. */
function rua(m: Molde, p: Planta, alt: Altura): void {
  const naRua = { x0: X0, x1: X1, z0: RUA_Z.z0, z1: RUA_Z.z1 }, reto = (a: Limite, cor: string, folga: number) => m.por(bloco(a, alt, FUNDO, folga), cor);
  for (const a of lances(naRua)) reto(a, ASFALTO, -0.035);
  for (const z of [RUA_Z.z0, RUA_Z.z1]) for (const a of lances({ x0: X0, x1: X1, z0: z - 0.09, z1: z + 0.09 })) reto(a, GUIA, 0.02);
  const faixas = p.bairro!.faixas, livre = (x: number) => !faixas.some((f) => x > f.x0 - 1 && x < f.x1 + 1);
  const pinta = (x0: number, x1: number, z0: number, z1: number, cor: string) => m.por(bloco({ x0, x1, z0, z1 }, alt, alt((x0 + x1) / 2, z0) - 0.2, -0.024), cor);
  for (let x = LIMITE.x0 + 0.6; x < LIMITE.x1 - 1; x += 2.7) if (livre(x + 0.6) && Math.abs(x + 0.6 - DESCE.de) > 0.8 && Math.abs(x + 0.6 - DESCE.ate) > 0.8) pinta(x, x + 1.2, 10.22, 10.32, '#f5cf5b');
  for (const f of faixas) for (let x = f.x0 + 0.1; x < f.x1 - 0.2; x += 0.62) pinta(x, x + 0.36, RUA_Z.z0 + 0.25, RUA_Z.z1 - 0.25, '#f3efe4');
  for (const [x, z] of [[8.8, 7.2], [18.6, 9.6], [-18.3, 11.4], [2.2, 11.2]]) pinta(x, x + 0.6, z, z + 0.6, '#6b6a70');
  // Setas de descida: dizem de longe para que lado a rua cai.
  for (const x of [-7.4, 1.2]) { pinta(x - 0.7, x + 0.3, 8.13, 8.27, '#f3efe4'); for (let i = 0; i < 4; i++) pinta(x + 0.3 + i * 0.13, x + 0.43 + i * 0.13, 7.85 + i * 0.09, 8.55 - i * 0.09, '#f3efe4'); }
}

/** Dois lances de degraus com um patamar no meio. A rampa que a simulação usa passa pelo meio de cada degrau. */
function escada(m: Molde): void {
  const w = E.x1 - E.x0, x = (E.x0 + E.x1) / 2, meio = ALTO / 2, n = 10;
  const lance = (z0: number, z1: number, y0: number, y1: number) => {
    const fundo = (z1 - z0) / n;
    for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) / n) * (y1 - y0), z = z0 + (i + 0.5) * fundo; m.caixa(ESPELHO, w, y + 0.36, fundo, x, (y - 0.4) / 2 - 0.02, z).caixa(DEGRAU, w, 0.05, fundo + 0.03, x, y - 0.02, z + 0.015); }
  };
  lance(E.z0, E.meio0, ALTO, meio); lance(E.meio1, E.z1, meio, 0);
  m.caixa(DEGRAU, w, meio + 0.4, E.meio1 - E.meio0, x, meio / 2 - 0.2, (E.meio0 + E.meio1) / 2);
  for (const z of [E.z0 + 0.06, E.meio1 + 0.06]) m.caixa('#e9b44c', w, 0.02, 0.1, x, (z < 0 ? ALTO : meio) + 0.004, z - 0.12);
}
