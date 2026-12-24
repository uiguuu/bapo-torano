import * as T from 'three';
import type { Limite, Planta } from '../../sim/planta.ts';
import { ALTO, CORETO, DESCE, type Escada, ESCADA1, ESCADA2, LADEIRINHA, LIMITE, N1, N2, RUA2_Z, RUA_Z, S1, S2 } from '../../sim/vila/terreno.ts';
import { bloco, piso } from '../ladeira/terreno.ts';
import { Molde } from '../malha.ts';
import { concreto, ladrilho, paralelepipedo, pedraPortuguesa, praca } from '../quarteirao/chao.ts';

/** O chão da vila: blocos de terra, pisos, duas avenidas, dois escadões e o campinho. Tudo segue as alturas que a simulação usa. */
const M = 0.45, X0 = LIMITE.x0 - M, X1 = LIMITE.x1 + M, Z0 = LIMITE.z0 - M, Z1 = LIMITE.z1 + M, FUNDO = -0.4;
const TERRA = '#9a6a45', ASFALTO = '#4b4a53', GUIA = '#d8d1c3', DEGRAU = '#c9bfae', ESPELHO = '#a79c8a', TINTA = '#f3efe4';
type Altura = (x: number, z: number) => number;
type Piso = [Limite, (a: Limite) => T.Texture];

/** Corta uma área nos pontos em que a avenida começa e termina de descer. */
const lances = (a: Limite): Limite[] => { const c = [a.x0, ...[DESCE.de, DESCE.ate].filter((x) => x > a.x0 && x < a.x1), a.x1]; return c.slice(1).map((x1, i) => ({ ...a, x0: c[i], x1 })); };
const a = (x0: number, x1: number, z0: number, z1: number): Limite => ({ x0, x1, z0, z1 });
const terraBatida = (q: Limite) => concreto(q, '#d9a878', 'rgba(140,90,50,.18)'), cimento = (q: Limite) => concreto(q, '#c3bcb0', 'rgba(90,80,70,.3)'), passeio = (q: Limite) => concreto(q, '#cfc6b6', 'rgba(90,80,70,.35)'), grama = (q: Limite) => ladrilho(q, 1.6, ['#7cb857', '#71ac4e'], 'rgba(0,0,0,0)');
const largo = (q: Limite) => ladrilho(q, 0.9, ['#f0e2c8', '#dfc49c'], 'rgba(120,80,50,.2)');

const PISOS: Piso[] = [
  [a(X0, LADEIRINHA.de, Z0, -5), paralelepipedo], [a(LADEIRINHA.de, LADEIRINHA.ate, Z0, LADEIRINHA.z1), paralelepipedo], [a(LADEIRINHA.ate, X1, Z0, LADEIRINHA.z1), (q) => ladrilho(q, 0.8, ['#f1d9c4', '#d9a48c'], 'rgba(120,60,50,.22)')],
  [a(X0, -16, -5, N1), praca], [a(-16, 11.2, -5, N1), cimento], [a(11.2, ESCADA1.x0, -5, N1), largo], [a(ESCADA1.x0, LADEIRINHA.de, -5, ESCADA1.z0), largo],
  [a(ESCADA1.x1, LADEIRINHA.de, ESCADA1.z1, N1), cimento], [a(LADEIRINHA.de, 29.5, LADEIRINHA.z1, N1), praca], [a(29.5, X1, LADEIRINHA.z1, N1), cimento],
  ...lances(a(X0, X1, N1, RUA_Z.z0)).map((q): Piso => [q, pedraPortuguesa]), ...lances(a(X0, X1, RUA_Z.z1, S1)).map((q): Piso => [q, passeio]),
  [a(X0, ESCADA2.x0, S1, N2), terraBatida], [a(ESCADA2.x0, ESCADA2.x1, S1, ESCADA2.z0), terraBatida], [a(ESCADA2.x1, DESCE.ate, S1, N2), terraBatida], [a(DESCE.ate, 8.5, S1, N2), praca], [a(8.5, X1, S1, N2), paralelepipedo],
  [a(X0, X1, N2, RUA2_Z.z0), pedraPortuguesa], [a(X0, X1, RUA2_Z.z1, S2), passeio],
  [a(X0, -22, S2, Z1), grama], [a(-22, 13.5, S2, Z1), cimento], [a(13.5, 26, S2, Z1), cimento], [a(26, X1, S2, Z1), (q) => ladrilho(q, 1.2, ['#8fc06a', '#86b862'], 'rgba(0,0,0,0)')],
];

export function criarTerreno(p: Planta): T.Group {
  const g = new T.Group(), m = new Molde(), alt = p.relevo!.altura, E = ESCADA1, F = ESCADA2;
  for (const [q, tex] of PISOS) g.add(piso(q, alt, tex(q)));
  const cx = (X0 + X1) / 2, w = X1 - X0, cz = (Z0 + Z1) / 2, d = Z1 - Z0;
  m.macia('#5a3a2a', w + 0.9, 0.6, d + 0.9, 0.12, cx, -0.66, cz).caixa('#7a5138', w + 0.4, 0.1, d + 0.4, cx, -0.34, cz).caixa(TERRA, w, 0.38, d, cx, -0.21, cz);
  // Terra por baixo do que é alto. Cada bloco termina um dedo abaixo do piso que o cobre.
  for (const q of [a(X0, E.x0, Z0, N1), a(E.x0, LADEIRINHA.de, Z0, E.z0), a(LADEIRINHA.de, LADEIRINHA.ate, Z0, LADEIRINHA.z1), ...lances(a(X0, DESCE.ate, N1, S1)), a(X0, F.x0, S1, N2), a(F.x0, F.x1, S1, F.z0), a(F.x1, DESCE.ate, S1, N2)]) m.por(bloco(q, alt, FUNDO, -0.012), TERRA);
  m.por(bloco(a(-10, DESCE.ate, N2 - 0.2, N2 + 0.06), (x) => alt(x, N2 - 0.5), FUNDO, 0.02), ESPELHO); // a guia onde a feira termina de descer até a calçada
  avenida(m, p, alt, RUA_Z, X0, X1); avenida(m, p, alt, RUA2_Z, X0, X1); escada(m, E); escada(m, F); campinho(m); coreto(m);
  const malha = new T.Mesh(m.geometria(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); malha.receiveShadow = malha.castShadow = true; g.add(malha); return g;
}

/** Asfalto um dedo abaixo da calçada, guias, faixa tracejada, faixas de pedestre e setas. */
function avenida(m: Molde, p: Planta, alt: Altura, r: { z0: number; z1: number }, x0: number, x1: number): void {
  const reto = (q: Limite, cor: string, folga: number) => m.por(bloco(q, alt, FUNDO, folga), cor), meio = r.z0 + 3.67, faixas = p.bairro!.faixas.filter((f) => f.z0 === r.z0), livre = (x: number) => !faixas.some((f) => x > f.x0 - 1 && x < f.x1 + 1);
  for (const q of lances(a(x0, x1, r.z0, r.z1))) reto(q, ASFALTO, 0.003);
  for (const z of [r.z0, r.z1]) for (const q of lances(a(x0, x1, z - 0.09, z + 0.09))) reto(q, GUIA, 0.03);
  const pinta = (u0: number, u1: number, z0: number, z1: number, cor: string) => m.por(bloco(a(u0, u1, z0, z1), alt, alt((u0 + u1) / 2, z0) - 0.2, 0.012), cor);
  for (let x = LIMITE.x0 + 0.6; x < LIMITE.x1 - 1; x += 2.7) if (livre(x + 0.6) && [DESCE.de, DESCE.ate].every((c) => Math.abs(x + 0.6 - c) > 0.8)) pinta(x, x + 1.2, meio - 0.05, meio + 0.05, '#f5cf5b');
  for (const f of faixas) for (let x = f.x0 + 0.1; x < f.x1 - 0.2; x += 0.62) pinta(x, x + 0.36, r.z0 + 0.25, r.z1 - 0.25, TINTA);
  for (const [x, dz] of [[-37.4, 0.8], [-13, 4.6], [9.6, 3], [26.4, 0.9], [36.8, 4.4]]) pinta(x, x + 0.6, r.z0 + dz, r.z0 + dz + 0.6, '#6b6a70');
  for (const x of [-20, -1, 14.6, 33]) if (livre(x)) { const z = r.z0 + 1.6; pinta(x - 0.7, x + 0.3, z - 0.07, z + 0.07, TINTA); for (let i = 0; i < 4; i++) pinta(x + 0.3 + i * 0.13, x + 0.43 + i * 0.13, z - 0.35 + i * 0.09, z + 0.35 - i * 0.09, TINTA); }
}

/** Dois lances de degraus com um patamar no meio. A rampa que a simulação usa passa pelo meio de cada degrau. */
function escada(m: Molde, E: Escada): void {
  const w = E.x1 - E.x0, x = (E.x0 + E.x1) / 2, meio = ALTO / 2, n = 10;
  const lance = (z0: number, z1: number, y0: number, y1: number) => { const f = (z1 - z0) / n; for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) / n) * (y1 - y0), z = z0 + (i + 0.5) * f; m.caixa(ESPELHO, w, y + 0.36, f, x, (y - 0.4) / 2 - 0.02, z).caixa(DEGRAU, w, 0.05, f + 0.03, x, y - 0.02, z + 0.015); } };
  lance(E.z0, E.meio0, ALTO, meio); lance(E.meio1, E.z1, meio, 0); m.caixa(DEGRAU, w, meio + 0.4, E.meio1 - E.meio0, x, meio / 2 - 0.2, (E.meio0 + E.meio1) / 2);
  for (const [z, y] of [[E.z0 - 0.06, ALTO], [E.meio1 - 0.06, meio]]) m.caixa('#e9b44c', w, 0.02, 0.1, x, y + 0.012, z);
}

function campinho(m: Molde): void {
  const y = 0.012, l = (u0: number, u1: number, v0: number, v1: number) => m.caixa('#f6f6ee', u1 - u0, 0.02, v1 - v0, (u0 + u1) / 2, y, (v0 + v1) / 2), x0 = -42, x1 = -24, z0 = 41, z1 = 50.6, c = (x0 + x1) / 2, cz = 46;
  l(x0, x1, z0, z0 + 0.1); l(x0, x1, z1 - 0.1, z1); l(x0, x0 + 0.1, z0, z1); l(x1 - 0.1, x1, z0, z1); l(c - 0.05, c + 0.05, z0, z1);
  for (const [u, s] of [[x0, 1], [x1, -1]]) { const f = u + s * 2.6; l(Math.min(u, f), Math.max(u, f), 43, 43.1); l(Math.min(u, f), Math.max(u, f), 48.9, 49); l(f - 0.05, f + 0.05, 43, 49); }
  for (let i = 0; i < 20; i++) { const g = (i / 20) * Math.PI * 2; m.caixa('#f6f6ee', 0.46, 0.02, 0.1, c + Math.cos(g) * 1.4, y, cz + Math.sin(g) * 1.4, 0, -g + Math.PI / 2, 0); }
}
/** Plataforma do coreto, com degrau em volta e bandeirinhas saindo das colunas. */
function coreto(m: Molde): void {
  const { x0, x1, z0, z1, y } = CORETO, x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; m.caixa('#e6d9bd', w, y + 0.3, d, x, (y - 0.3) / 2 - 0.004, z).caixa('#c8553a', w - 0.5, 0.02, d - 0.5, x, y + 0.006, z).caixa('#f0e2c8', w - 1.1, 0.022, d - 1.1, x, y + 0.008, z).caixa('#c8553a', 1, 0.024, 1, x, y + 0.01, z, 0, Math.PI / 4, 0);
  const cores = ['#e0433a', '#ffd45e', '#2f9d63', '#3f7fd0', '#f08ab0'], fio = (ax: number, az: number, bx: number, bz: number) => { for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, h = y + 2.3 - Math.sin(u * Math.PI) * 0.35; m.por(new T.ConeGeometry(0.13, 0.26, 3), cores[i % 5], ax + (bx - ax) * u, h, az + (bz - az) * u, Math.PI, 0, 0, 1, 1, 0.2); } };
  fio(x0, z0, x1, z0); fio(x1, z0, x1, z1); fio(x1, z1, x0, z1); fio(x0, z1, x0, z0);
}
