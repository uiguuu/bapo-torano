import * as T from 'three';
import { Molde } from '../malha.ts';
import { CAB, COR, frenteCabeca, JUNTA, OLHO, potencia, superficieCabeca } from './medidas.ts';
import type { Modelo } from './modelo.ts';

/** O Bapinho de pelúcia da segunda versão, liso e com pelo. Fica para comparar com o facetado. */

function cabeca(): T.BufferGeometry {
  const g = new T.SphereGeometry(1, 30, 22), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, ...superficieCabeca(x, y, z));
  }
  g.computeVertexNormals();
  return g;
}

/** Bordado de contorno arredondado, colado na frente da cabeça com um relevo leve. */
function bordado(cx: number, cy: number, w: number, h: number, quina: number, relevo: number, arco = 0): T.BufferGeometry {
  const aneis = 5, seg = 28, v: number[] = [], idx: number[] = [];
  const por = (x: number, y: number, alto: number) => v.push(x, y, frenteCabeca(x, y) + alto);
  por(cx, cy, relevo);
  for (let r = 1; r <= aneis; r++) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), raio = (potencia(c, quina) + potencia(s, quina)) ** (-1 / quina), k = r / aneis;
    const x = c * raio * k * w / 2, y = s * raio * k * h / 2;
    por(cx + x, cy + y - arco * (x / (w / 2)) ** 2, r === aneis ? -0.004 : relevo);
  }
  for (let i = 0; i < seg; i++) idx.push(0, 1 + i, 1 + ((i + 1) % seg));
  for (let r = 0; r < aneis - 1; r++) for (let i = 0; i < seg; i++) {
    const a = 1 + r * seg + i, b = 1 + r * seg + ((i + 1) % seg);
    idx.push(a, a + seg, b, b, a + seg, b + seg);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

type Anel = [y: number, rx: number, rz: number, cx?: number, cz?: number];
/** Forma orgânica fechada, feita de anéis ovais empilhados. */
function empilhar(aneis: Anel[], seg = 16): T.BufferGeometry {
  const v: number[] = [], idx: number[] = [], n = aneis.length;
  for (const [y, rx, rz, cx = 0, cz = 0] of aneis) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    v.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz);
  }
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) {
    const a = r * seg + i, b = r * seg + ((i + 1) % seg);
    idx.push(a, b, a + seg, b, b + seg, a + seg);
  }
  for (const [r, sobe] of [[0, false], [n - 1, true]] as const) { // tampas
    const [y, , , cx = 0, cz = 0] = aneis[r], c = v.length / 3;
    v.push(cx, y, cz);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg); idx.push(...(sobe ? [c, a, b] : [c, b, a])); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const linha = (pontos: [number, number, number][], raio: number, passos = 6) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p))), passos, raio, 5);

function pecaCabeca(): T.BufferGeometry {
  const m = new Molde().por(cabeca(), COR.pelucia);
  for (const l of [-1, 1]) m.por(bordado(l * 0.24, -0.125, 0.15, 0.15, 2, 0.013), COR.bochecha);
  m.por(bordado(0, -0.2, 0.241, 0.094, 7, 0.015, 0.006), COR.bordado);
  // Costura que passa por cima e desce por trás.
  const costura: [number, number, number][] = [];
  for (let i = 0; i <= 16; i++) { const a = 0.45 + (i / 16) * 3.9; costura.push([0, CAB.y * Math.sin(a) * 1.0, CAB.z * Math.cos(a) * 1.0]); }
  return m.por(linha(costura.map(([x, y, z]) => { const s = (potencia(y / CAB.y, CAB.curva) + potencia(z / CAB.z, CAB.curva)) ** (-1 / CAB.curva); return [x, y * s, z * s]; }), 0.004, 40), COR.costura).geometria();
}

function pecaOlhos(abertos: boolean): T.BufferGeometry {
  const m = new Molde();
  for (const l of [-1, 1]) m.por(abertos ? bordado(l * OLHO.x, OLHO.y, OLHO.w, OLHO.h, 6, 0.017) : bordado(l * OLHO.x, OLHO.y - 0.03, 0.15, 0.05, 6, 0.012, -0.012), COR.bordado);
  return m.geometria();
}
function pecaOlhosMortos(): T.BufferGeometry {
  const m = new Molde(), t = 0.07;
  for (const l of [-1, 1]) for (const d of [-1, 1]) {
    const p = (k: number): [number, number, number] => { const x = l * OLHO.x + k * t, y = OLHO.y + d * k * t; return [x, y, frenteCabeca(x, y) + 0.008]; };
    m.por(linha([p(-1), p(0), p(1)], 0.02, 4), COR.bordado);
  }
  return m.geometria();
}

function pecaTronco(): T.BufferGeometry {
  const m = new Molde().por(empilhar([
    [0.29, 0.1, 0.1], [0.305, 0.17, 0.165], [0.335, 0.212, 0.205], [0.39, 0.232, 0.226], [0.48, 0.234, 0.228], [0.6, 0.226, 0.218], [0.7, 0.216, 0.206], [0.8, 0.205, 0.196],
  ], 20), COR.pelucia);
  // O X nas costas, perto da base.
  const y = 0.425, z = -0.231, t = 0.021;
  return m.por(linha([[-t, y - t, z], [t, y + t, z - 0.002]], 0.0085, 2), COR.bordado).por(linha([[t, y - t, z], [-t, y + t, z - 0.002]], 0.0085, 2), COR.bordado).geometria();
}

/** Braço que engrossa até virar luva, com polegar e duas marquinhas na ponta. lado: 1 esquerdo, -1 direito. */
function pecaBraco(lado: 1 | -1): T.BufferGeometry {
  const fim = -JUNTA.bracoComprimento;
  const m = new Molde().por(empilhar([
    [fim, 0.034, 0.02, lado * 0.016], [fim + 0.013, 0.08, 0.044, lado * 0.016], [fim + 0.045, 0.112, 0.06, lado * 0.014], [fim + 0.1, 0.12, 0.068, lado * 0.006], [fim + 0.155, 0.102, 0.068],
    [fim + 0.22, 0.08, 0.066], [-0.17, 0.07, 0.064], [-0.07, 0.066, 0.06], [0, 0.058, 0.054], [0.04, 0.03, 0.028],
  ], 14), COR.pelucia);
  m.por(new T.SphereGeometry(1, 10, 8), COR.pelucia, -lado * 0.1, fim + 0.13, 0.006, 0, 0, -lado * 0.45, 0.036, 0.062, 0.036);
  for (const x of [-0.02, 0.058]) { // contornam a ponta dos dedos
    const s = lado * x;
    m.por(linha([[s, fim + 0.062, 0.062], [s * 1.08, fim + 0.022, 0.049], [s * 1.12, fim - 0.001, 0.022]], 0.0075, 5), COR.bordado);
  }
  return m.geometria();
}

function pecaPerna(): T.BufferGeometry {
  const pe = new T.SphereGeometry(1, 18, 12), p = pe.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-0.72, p.getY(i))); // sola assentada
  pe.computeVertexNormals();
  return new Molde()
    .por(empilhar([[-0.2, 0.082, 0.088], [-0.1, 0.077, 0.08], [0, 0.08, 0.082], [0.045, 0.06, 0.06]], 12), COR.pelucia)
    .por(pe, COR.pelucia, 0, -0.225, 0.052, 0, 0, 0, 0.12, 0.153, 0.165).geometria();
}

/** Pelúcia fosca: grão fino que some de longe e um clarinho na borda, como pelo curto contra a luz. */
const PELUCIA = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
PELUCIA.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPelo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPelo = position;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPelo;\nfloat grao(vec3 p) { return fract(sin(dot(floor(p), vec3(127.1, 311.7, 74.7))) * 43758.5453); }')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float perto = 1.0 - smoothstep(0.4, 1.1, length(fwidth(vPelo)) * 170.0);
      diffuseColor.rgb *= 1.0 + (grao(vPelo * 170.0) - 0.5) * 0.13 * perto;`)
    .replace('#include <opaque_fragment>', `float borda = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * (0.16 + borda * 0.36); // o pelo espalha a luz e clareia a sombra
      #include <opaque_fragment>`);
};

export const MACIO: Modelo = {
  nome: 'Pelúcia lisa, da versão 2',
  material: PELUCIA,
  criar: () => ({ cabeca: pecaCabeca(), olhosAbertos: pecaOlhos(true), olhosFechados: pecaOlhos(false), olhosMortos: pecaOlhosMortos(), tronco: pecaTronco(), bracoE: pecaBraco(1), bracoD: pecaBraco(-1), perna: pecaPerna() }),
};
