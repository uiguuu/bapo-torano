import * as T from 'three';
import { Molde } from '../malha.ts';
import { BOCA, BOCHECHA, COR, frenteCabeca, JUNTA, OLHO, superficieCabeca } from './medidas.ts';
import type { Modelo } from './modelo.ts';

/** O Bapinho low poly: as mesmas medidas do boneco, com poucas faces planas. */

/** Separa os triângulos e dá uma direção só a cada um. É o que deixa as facetas visíveis. */
export function facetar(g: T.BufferGeometry): T.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  return n;
}
function deTriangulos(v: number[], idx: number[], liso = false): T.BufferGeometry {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  if (liso) { g.computeVertexNormals(); return g; }
  return facetar(g);
}

type Anel = [y: number, rx: number, rz: number, cx?: number, cz?: number];
/** Tubo de seção poligonal feito de anéis empilhados, de baixo para cima. O topo fica aberto quando outra peça o esconde. liso arredonda a luz em vez de mostrar as facetas. */
export function empilhar(aneis: Anel[], lados: number, topo = false, liso = false): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], n = aneis.length;
  for (const [y, rx, rz, cx = 0, cz = 0] of aneis) for (let i = 0; i < lados; i++) {
    const a = ((i + 0.5) / lados) * Math.PI * 2;
    v.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz);
  }
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < lados; i++) {
    const a = r * lados + i, b = r * lados + ((i + 1) % lados);
    idx.push(a, b, a + lados, b, b + lados, a + lados);
  }
  for (let i = 1; i < lados - 1; i++) { idx.push(0, i + 1, i); if (topo) { const t = (n - 1) * lados; idx.push(t, t + i, t + i + 1); } }
  return deTriangulos(v, idx, liso);
}

/** Aplique com espessura colado na frente da cabeça. corte vai de 0, um retângulo, a 0,5, um losango. */
function aplique(cx: number, cy: number, w: number, h: number, corte: number, relevo: number): T.BufferGeometry {
  const c = Math.min(w, h) * corte, x = w / 2, y = h / 2, v: number[] = [], idx: number[] = [];
  const contorno = [[x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c], [-x + c, -y], [x - c, -y], [x, -y + c]], n = contorno.length;
  v.push(cx, cy, frenteCabeca(cx, cy) + relevo);
  for (const [dx, dy] of contorno) v.push(cx + dx, cy + dy, frenteCabeca(cx + dx, cy + dy) + relevo);
  for (const [dx, dy] of contorno) v.push(cx + dx, cy + dy, frenteCabeca(cx + dx, cy + dy) - 0.03);
  for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + ((i + 1) % n); idx.push(0, a, b, a, a + n, b, b, a + n, b + n); }
  return deTriangulos(v, idx);
}

function pecaCabeca(): T.BufferGeometry {
  const g = new T.IcosahedronGeometry(1, 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...superficieCabeca(p.getX(i), p.getY(i), p.getZ(i)));
  const m = new Molde().por(facetar(g), COR.pelucia);
  for (const l of [-1, 1]) m.por(aplique(l * BOCHECHA.x, BOCHECHA.y, BOCHECHA.d, BOCHECHA.d, 0.3, 0.012), COR.bochecha);
  return m.por(aplique(0, BOCA.y, BOCA.w, BOCA.h, 0.18, 0.018), COR.bordado).geometria();
}

function pecaOlhos(abertos: boolean): T.BufferGeometry {
  const m = new Molde();
  for (const l of [-1, 1]) m.por(abertos ? aplique(l * OLHO.x, OLHO.y, OLHO.w, OLHO.h, 0.2, 0.02) : aplique(l * OLHO.x, OLHO.y - 0.03, 0.16, 0.05, 0.2, 0.018), COR.bordado);
  return m.geometria();
}
/** Um X em cada olho, igual ao que ele tem bordado nas costas. */
function pecaOlhosMortos(): T.BufferGeometry {
  const m = new Molde();
  for (const l of [-1, 1]) for (const d of [-1, 1]) m.caixa(COR.bordado, 0.2, 0.05, 0.03, l * OLHO.x, OLHO.y, frenteCabeca(l * OLHO.x, OLHO.y) - 0.002, 0, l * 0.24, (d * Math.PI) / 4);
  return m.geometria();
}

function pecaTronco(): T.BufferGeometry {
  const m = new Molde().por(empilhar([[0.292, 0.15, 0.145], [0.36, 0.232, 0.226], [0.52, 0.24, 0.234], [0.8, 0.212, 0.203]], 8), COR.pelucia);
  for (const d of [-1, 1]) m.caixa(COR.bordado, 0.066, 0.017, 0.012, 0, 0.44, -0.222, 0.05, 0, (d * Math.PI) / 4);
  return m.geometria();
}

/** Braço que engrossa até virar luva, com polegar e duas marquinhas na ponta. lado: 1 esquerdo, -1 direito. */
function pecaBraco(lado: 1 | -1): T.BufferGeometry {
  const fim = -JUNTA.bracoComprimento;
  const m = new Molde()
    .por(empilhar([[fim, 0.07, 0.035, lado * 0.016], [fim + 0.06, 0.128, 0.068, lado * 0.012], [fim + 0.14, 0.116, 0.074, lado * 0.004], [fim + 0.24, 0.08, 0.07], [0.03, 0.058, 0.054]], 6), COR.pelucia)
    .por(facetar(new T.OctahedronGeometry(1)), COR.pelucia, -lado * 0.1, fim + 0.125, 0.006, 0, 0, -lado * 0.45, 0.046, 0.074, 0.046);
  for (const x of [-0.02, 0.058]) m.caixa(COR.bordado, 0.016, 0.062, 0.012, lado * x, fim + 0.028, 0.052, 0.5);
  return m.geometria();
}

function pecaPerna(): T.BufferGeometry {
  return new Molde()
    .por(empilhar([[-0.2, 0.084, 0.09], [0.03, 0.078, 0.08]], 6, true), COR.pelucia)
    .por(empilhar([[-0.335, 0.1, 0.135, 0, 0.052], [-0.235, 0.126, 0.172, 0, 0.056], [-0.12, 0.085, 0.112, 0, 0.034], [-0.085, 0.03, 0.04, 0, 0.02]], 8, true), COR.pelucia).geometria();
}

/** Luz calculada de um jeito mais barato que na pelúcia. Um pouco de claridade própria evita sombra suja nas faces de baixo. */
const PAPEL = new T.MeshLambertMaterial({ vertexColors: true });
PAPEL.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.17;\n#include <opaque_fragment>');
};

/** Cada face um tiquinho mais clara ou mais escura que a vizinha, para as facetas aparecerem também de frente. */
function matizar(g: T.BufferGeometry): T.BufferGeometry {
  const c = g.getAttribute('color');
  for (let i = 0; i < c.count; i += 3) {
    const k = 1 + (((i / 3) * 0.618034) % 1 - 0.5) * 0.13;
    for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k, c.getY(j) * k, c.getZ(j) * k);
  }
  return g;
}

export const FACETADO: Modelo = {
  nome: 'Low poly',
  material: PAPEL,
  criar: () => ({ cabeca: matizar(pecaCabeca()), olhosAbertos: pecaOlhos(true), olhosFechados: pecaOlhos(false), olhosMortos: pecaOlhosMortos(), tronco: matizar(pecaTronco()), bracoE: matizar(pecaBraco(1)), bracoD: matizar(pecaBraco(-1)), perna: matizar(pecaPerna()) }),
};
