import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MORADOR } from '../base/tipos.ts';

/**
 * O Bapinho em poucas faces, só para dar escala na prévia. Não vai para o JSON.
 * Medidas copiadas de boteco/src/cena/modelos (medidas.ts e facetado.ts), reduzidas a duas poses.
 */
const PELUCIA = '#ee52a2', BOCHECHA = '#c01560', PRETO = '#14151b', CAB = { x: 0.452, y: 0.406, z: 0.385, e: 2.25 };
const elevado = (v: number) => Math.abs(v) ** CAB.e;
const frente = (x: number, y: number) => CAB.z * Math.max(0, 1 - elevado(x / CAB.x) - elevado(y / CAB.y)) ** (1 / CAB.e);

function pintar(g: T.BufferGeometry, cor: string, m?: T.Matrix4): T.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g; if (m) n.applyMatrix4(m); n.computeVertexNormals(); n.deleteAttribute('uv');
  const c = new T.Color(cor), q = n.getAttribute('position').count, a = new Float32Array(q * 3);
  for (let i = 0; i < q; i++) { const k = 1 + (((Math.floor(i / 3) * 0.618034) % 1) - 0.5) * 0.12; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
  n.setAttribute('color', new T.BufferAttribute(a, 3)); return n;
}
/** Tubo de seção poligonal: anéis [y, raio x, raio z, desvio z] de baixo para cima. */
function tubo(aneis: [number, number, number, number?][], lados: number): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], n = aneis.length;
  for (const [y, rx, rz, cz = 0] of aneis) for (let i = 0; i < lados; i++) { const a = ((i + 0.5) / lados) * Math.PI * 2; v.push(Math.sin(a) * rx, y, cz + Math.cos(a) * rz); }
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < lados; i++) { const a = r * lados + i, b = r * lados + ((i + 1) % lados); idx.push(a, b, a + lados, b, b + lados, a + lados); }
  const t = (n - 1) * lados; for (let i = 1; i < lados - 1; i++) idx.push(0, i + 1, i, t, t + i, t + i + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); return g;
}
const em = (x: number, y: number, z: number, rx = 0, rz = 0) => new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)));

function corpo(sentado: boolean): T.BufferGeometry {
  const partes: T.BufferGeometry[] = [], cabeca = new T.IcosahedronGeometry(1, 2), p = cabeca.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], s = (elevado(x) + elevado(y) + elevado(z)) ** (-1 / CAB.e); p.setXYZ(i, x * s * CAB.x, y * s * CAB.y, z * s * CAB.z); }
  partes.push(pintar(cabeca, PELUCIA, em(0, 1.144, 0)));
  const rosto = (cor: string, x: number, y: number, w: number, h: number, d: number) => partes.push(pintar(new T.BoxGeometry(w, h, 0.05), cor, em(x, 1.144 + y, frente(x, y) + d - 0.025)));
  for (const l of [-1, 1]) { rosto(PRETO, l * 0.178, 0.007, 0.112, 0.25, 0.018); rosto(BOCHECHA, l * 0.25, -0.13, 0.13, 0.1, 0.014); }
  rosto(PRETO, 0, -0.2, 0.22, 0.08, 0.02);
  partes.push(pintar(tubo([[0.292, 0.15, 0.145], [0.36, 0.232, 0.226], [0.52, 0.24, 0.234], [0.8, 0.212, 0.203]], 8), PELUCIA));
  for (const l of [-1, 1]) {
    partes.push(pintar(tubo([[-0.48, 0.07, 0.035], [-0.42, 0.128, 0.068], [-0.34, 0.116, 0.074], [-0.24, 0.08, 0.07], [0.03, 0.058, 0.054]], 6), PELUCIA, em(l * 0.215, 0.735, 0, sentado ? -0.85 : 0, l * (sentado ? 0.2 : 0.32))));
    const perna = em(l * 0.107, 0.335, 0, sentado ? -1.4 : 0);
    partes.push(pintar(tubo([[-0.2, 0.084, 0.09], [0.03, 0.078, 0.08]], 6), PELUCIA, perna), pintar(tubo([[-0.335, 0.1, 0.135, 0.052], [-0.235, 0.126, 0.172, 0.056], [-0.12, 0.085, 0.112, 0.034], [-0.085, 0.03, 0.04, 0.02]], 8), PELUCIA, perna));
  }
  const g = mergeGeometries(partes)!, k = MORADOR.altura / 1.55; g.scale(k, k, k);
  if (sentado) g.translate(0, -0.2, 0); // o apoio passa a ser o assento
  return g;
}
const material = new T.MeshLambertMaterial({ vertexColors: true });
material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.17;\n#include <opaque_fragment>'); };
let formas: [T.BufferGeometry, T.BufferGeometry] | null = null;
export function morador(sentado: boolean): T.Mesh { formas ??= [corpo(false), corpo(true)]; const m = new T.Mesh(formas[sentado ? 1 : 0], material); m.castShadow = m.receiveShadow = true; return m; }
