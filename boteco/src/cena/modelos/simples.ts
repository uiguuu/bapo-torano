import * as T from 'three';
import { Molde } from '../malha.ts';
import { empilhar, facetar } from './facetado.ts';
import { BOCA, BOCHECHA, COR, frenteCabeca, JUNTA, OLHO, superficieCabeca } from './medidas.ts';
import type { Pecas } from './modelo.ts';

/**
 * O Bapinho para ver de longe: as mesmas oito peças, nas mesmas juntas e cores, com cerca de um terço dos triângulos.
 * Em poucos pixels as facetas do modelo inteiro se misturam num degradê; aqui a luz já vem lisa e dá o mesmo tom.
 * Com menos lados a peça encolheria, então cada uma é um tico mais gorda, para ocupar os mesmos pixels.
 */
const GORDO = { cabeca: 1.02, tronco: 1.04, braco: 1.05, pe: 1.04 };

/** Só a frente de um aplique, sem espessura. */
function rente(cx: number, cy: number, w: number, h: number, corte: number, relevo: number): T.BufferGeometry {
  const c = Math.min(w, h) * corte, x = w / 2, y = h / 2, v: number[] = [], idx: number[] = [];
  const contorno = corte ? [[x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c], [-x + c, -y], [x - c, -y], [x, -y + c]] : [[x, y], [-x, y], [-x, -y], [x, -y]];
  for (const [dx, dy] of contorno) v.push(cx + dx, cy + dy, frenteCabeca(cx + dx, cy + dy) + relevo);
  for (let i = 1; i < contorno.length - 1; i++) idx.push(0, i, i + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); return facetar(g);
}

function cabeca(): T.BufferGeometry {
  const g = new T.IcosahedronGeometry(1, 1), p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new T.Vector3(), k = GORDO.cabeca;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = superficieCabeca(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, x * k, y * k, z * k);
    v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
  }
  const m = new Molde().por(g, COR.pelucia);
  for (const l of [-1, 1]) m.por(rente(l * BOCHECHA.x, BOCHECHA.y, BOCHECHA.d, BOCHECHA.d, 0.3, 0.02), COR.bochecha);
  return m.por(rente(0, BOCA.y, BOCA.w, BOCA.h, 0, 0.026), COR.bordado).geometria();
}
function olhos(h: number, w: number, y: number): T.BufferGeometry {
  const m = new Molde(); for (const l of [-1, 1]) m.por(rente(l * OLHO.x, y, w, h, 0, 0.028), COR.bordado); return m.geometria();
}
/** O X de quem morreu, sem espessura. */
function olhosMortos(): T.BufferGeometry {
  const m = new Molde();
  for (const l of [-1, 1]) for (const d of [-1, 1]) m.por(new T.PlaneGeometry(0.2, 0.05), COR.bordado, l * OLHO.x, OLHO.y, frenteCabeca(l * OLHO.x, OLHO.y) + 0.026, 0, l * 0.24, (d * Math.PI) / 4);
  return m.geometria();
}
function braco(lado: 1 | -1): T.BufferGeometry {
  const f = -JUNTA.bracoComprimento, k = GORDO.braco;
  return new Molde().por(empilhar([[f, 0.07 * k, 0.035 * k, lado * 0.016], [f + 0.09, 0.128 * k, 0.074 * k, lado * 0.01], [f + 0.24, 0.08 * k, 0.07 * k], [0.03, 0.058 * k, 0.054 * k]], 5, false, true), COR.pelucia)
    .por(facetar(new T.TetrahedronGeometry(1)), COR.pelucia, -lado * 0.1, f + 0.125, 0.006, 0, 0, -lado * 0.45, 0.05, 0.08, 0.05).geometria();
}

export const criarSimples = (): Pecas => ({
  cabeca: cabeca(), olhosAbertos: olhos(OLHO.h, OLHO.w, OLHO.y), olhosFechados: olhos(0.05, 0.16, OLHO.y - 0.03), olhosMortos: olhosMortos(),
  tronco: new Molde().por(empilhar([[0.292, 0.15, 0.145], [0.38, 0.238 * GORDO.tronco, 0.232 * GORDO.tronco], [0.8, 0.212 * GORDO.tronco, 0.203 * GORDO.tronco]], 6, false, true), COR.pelucia).geometria(),
  bracoE: braco(1), bracoD: braco(-1),
  perna: new Molde().por(empilhar([[-0.2, 0.09, 0.096], [0.03, 0.084, 0.086]], 4, false, true), COR.pelucia)
    .por(empilhar([[-0.335, 0.1 * GORDO.pe, 0.135 * GORDO.pe, 0, 0.052], [-0.235, 0.126 * GORDO.pe, 0.172 * GORDO.pe, 0, 0.056], [-0.09, 0.05, 0.066, 0, 0.026]], 6, true, true), COR.pelucia).geometria(),
});
