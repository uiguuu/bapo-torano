import type { Costura } from './kit/costura.ts';
import { type Casca, casca, elevacao, naCabeca, porAngulo } from './kit/cabeca.ts';
import { type Anel, aneis, cordao } from './kit/formas.ts';
import { naCabecaParte, peca } from './kit/montar.ts';
import type { Peca } from './tipos.ts';

/** Linha do cabelo: alta na testa para não encostar nos olhos, desce atrás da bochecha. */
const LINHA: [number, number][] = [[0, 0.2], [36, 0.185], [54, 0.05], [72, -0.06], [100, -0.1], [180, -0.24]];
const LADOS = 14, ANDARES = 4;
const couro = (c: Costura, o: Partial<Casca> & Pick<Casca, 'grossura'>) => c.por(casca({ lados: LADOS, andares: ANDARES, borda: porAngulo(LINHA), ...o }), 1);
/** Um cacho ou tufo: gota de oito faces apontada para fora da cabeça. */
function tufo(c: Costura, a: number, y: number, r: number, longe: number, comprido = 1): void {
  const [x, yy, z] = naCabeca(a, elevacao(a, y), longe); c.por(aneis([[-0.7, 0.55, 0.55], [0.05, 1, 1], [0.8, 0.45, 0.45]], 5, { cima: true }), 1, { x, y: yy, z, rz: -Math.sin(a) * 0.9, rx: Math.cos(a) * 0.9, sx: r, sy: r * comprido, sz: r });
}
const TERRA = '#4a2c1d';

export const CABELOS: Peca[] = [
  peca('cabelo', 'curto', 'Curtinho', { Cabelo: '#3a2418' }, [naCabecaParte((c) => { couro(c, { grossura: (_a, t) => 0.036 + 0.02 * Math.sin(t * Math.PI) }); })]),
  peca('cabelo', 'topete', 'Topete', { Cabelo: '#d98f2b' }, [naCabecaParte((c) => {
    couro(c, { grossura: (a, t) => 0.036 + Math.max(0, Math.cos(a)) ** 2 * 0.14 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.8) });
    for (const [x, y, z, s] of [[0.03, 0.47, 0.22, 1.5], [-0.17, 0.4, 0.24, 1.15], [0.2, 0.39, 0.22, 1]]) c.por(aneis([[-0.12, 0.07, 0.09], [0.0, 0.12, 0.1], [0.08, 0.09, 0.07, 0, 0.03], [0.13, 0.03, 0.02, 0, 0.08]], 6, { cima: true, baixo: true }), 1, { x, y, z, rx: 0.75, rz: -x * 1.2, sx: s, sy: s, sz: s });
  })]),
  peca('cabelo', 'black', 'Black power', { Cabelo: '#2c1a14' }, [naCabecaParte((c) => {
    couro(c, { andares: 5, borda: porAngulo([[0, 0.21], [36, 0.2], [54, 0.08], [72, -0.02], [100, -0.12], [180, -0.22]]), grossura: (_a, t, i) => (t === 0 ? 0.1 : 0.2 + ((i * 7 + Math.round(t * 5) * 3) % 5) * 0.012) });
  })]),
  peca('cabelo', 'moicano', 'Moicano', { Crista: '#3fbf57', Lateral: '#4a2c1d' }, [naCabecaParte((c) => {
    c.por(casca({ lados: LADOS, andares: 4, borda: porAngulo(LINHA), grossura: () => 0.036 }), 2);
    const n = 7; for (let i = 0; i < n; i++) { const g = 0.66 + (i / (n - 1)) * 2.4, y = Math.sin(g) * 0.4, z = Math.cos(g) * 0.38, k = 1 - Math.abs(i - 2.4) * 0.07; c.por(aneis([[-0.05, 0.06, 0.13], [0.12, 0.05, 0.13], [0.3, 0.008, 0.03]], 4, { cima: true }), 1, { y, z, rx: Math.PI / 2 - g, sx: 1.3, sy: k, sz: 1 }); }
  })]),
  peca('cabelo', 'cuia', 'Tigelinha', { Cabelo: '#2a2320' }, [naCabecaParte((c) => {
    couro(c, { borda: porAngulo([[0, 0.165], [40, 0.165], [58, 0.03], [75, 0.0], [180, -0.04]]), grossura: (_a, t) => 0.075 - t * 0.02 });
  })]),
  peca('cabelo', 'liso', 'Liso comprido', { Cabelo: '#5b2c17' }, [naCabecaParte((c) => {
    couro(c, { grossura: (_a, t) => 0.045 + 0.02 * Math.sin(t * Math.PI) }); cortina(c, 1.12, -0.5, 9);
  })]),
  peca('cabelo', 'chiquinhas', 'Maria-chiquinha', { Cabelo: '#e08a2e', Elástico: '#36a9c9' }, [naCabecaParte((c) => {
    couro(c, { grossura: (_a, t) => 0.036 + 0.018 * Math.sin(t * Math.PI) });
    for (const l of [-1, 1]) { c.bola(2, 0.055, { x: l * 0.49, y: 0.1, z: -0.03 }); c.por(cordao([[l * 0.5, 0.1, -0.03], [l * 0.6, 0.09, -0.04], [l * 0.66, -0.03, -0.05], [l * 0.67, -0.16, -0.04], [l * 0.65, -0.26, -0.03]], (t) => 0.045 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.085, 6), 1); }
  })]),
  peca('cabelo', 'coque', 'Coque', { Cabelo: '#8a8f98', Fita: '#d8412f' }, [naCabecaParte((c) => {
    couro(c, { grossura: (_a, t) => 0.036 + 0.014 * Math.sin(t * Math.PI) });
    c.por(aneis([[-0.12, 0.06, 0.06], [-0.07, 0.13, 0.13], [0.05, 0.14, 0.14], [0.12, 0.07, 0.07]], 7, { cima: true }), 1, { y: 0.52, z: -0.1, rx: -0.25 }); c.por(aneis([[-0.02, 0.09, 0.09], [0, 0.115, 0.115], [0.03, 0.115, 0.115], [0.04, 0.09, 0.09]], 7), 2, { y: 0.415, z: -0.075, rx: -0.25 });
  })]),
  peca('cabelo', 'cachos', 'Cacheado', { Cabelo: '#6b3a1f' }, [naCabecaParte((c) => {
    couro(c, { andares: 3, grossura: () => 0.05 });
    for (const [a, y, r] of [[0.0, 0.31, 0.1], [0.55, 0.27, 0.1], [-0.55, 0.27, 0.1], [1.15, 0.12, 0.105], [-1.15, 0.12, 0.105], [1.6, -0.06, 0.1], [-1.6, -0.06, 0.1], [2.25, 0.1, 0.11], [-2.25, 0.1, 0.11], [3.14, 0.14, 0.11], [2.6, -0.14, 0.11], [-2.6, -0.14, 0.11], [1.2, 0.34, 0.11], [-1.2, 0.34, 0.11], [3.14, 0.35, 0.11]]) tufo(c, a, y, r, 0.055);
  })]),
  peca('cabelo', 'dreads', 'Dreads', { Cabelo: TERRA, Contas: '#ffcf3f' }, [naCabecaParte((c) => {
    couro(c, { grossura: () => 0.05 });
    for (let i = 0; i < 9; i++) { const a = 1.2 + (i / 8) * (Math.PI * 2 - 2.4), s = Math.sin(a), z = Math.cos(a), f = -0.36 - (i % 2) * 0.07; c.por(cordao([[s * 0.44, 0.06, z * 0.38], [s * 0.51, -0.12, z * 0.45], [s * 0.49, f, z * 0.44]], 0.042), 1); c.bola(2, 0.034, { x: s * 0.49, y: f, z: z * 0.44 }); }
  })]),
  peca('cabelo', 'rabo', 'Rabo de cavalo', { Cabelo: '#1f1b26', Elástico: '#ff6b9f' }, [naCabecaParte((c) => {
    couro(c, { grossura: (_a, t) => 0.036 + 0.014 * Math.sin(t * Math.PI) }); c.bola(2, 0.065, { y: 0.16, z: -0.43 });
    c.por(cordao([[0, 0.17, -0.42], [0, 0.2, -0.54], [0, 0.08, -0.65], [0, -0.12, -0.66], [0, -0.28, -0.6]], (t) => 0.05 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.095, 6), 1);
  })]),
  peca('cabelo', 'coroinha', 'Careca com lateral', { Cabelo: '#8a8f98' }, [naCabecaParte((c) => {
    const de = 1.02; c.por(casca({ lados: 12, andares: 2, de, a: Math.PI * 2 - de, borda: porAngulo([[0, 0], [58, -0.04], [80, -0.09], [180, -0.24]]), ate: porAngulo([[0, 0.05], [58, 0.05], [90, 0.12], [180, 0.08]]), grossura: (_a, t) => (t > 0.2 && t < 0.8 ? 0.085 : 0.05) }), 1);
  })]),
  peca('cabelo', 'espetado', 'Espetado', { Cabelo: '#1f1b26' }, [naCabecaParte((c) => {
    couro(c, { grossura: () => 0.042 });
    for (const [a, y, h] of [[0, 0.36, 0.2], [0.75, 0.3, 0.2], [-0.75, 0.3, 0.2], [1.5, 0.2, 0.18], [-1.5, 0.2, 0.18], [2.3, 0.22, 0.19], [-2.3, 0.22, 0.19], [3.14, 0.16, 0.18], [3.14, 0.37, 0.21], [1.55, 0.385, 0.21], [-1.55, 0.385, 0.21]]) {
      const e = elevacao(a, y), [x, yy, z] = naCabeca(a, e, 0.02); c.por(aneis([[0, 0.1, 0.1], [h, 0.004, 0.004]], 4), 1, { x, y: yy, z, rx: Math.cos(a) * (Math.PI / 2 - e) * 0.85, rz: -Math.sin(a) * (Math.PI / 2 - e) * 0.85 });
    }
  })]),
];

/** Pano de cabelo que cai por trás e pelos lados, da altura das orelhas até ate. de é onde começa, em radianos a partir da frente. */
function cortina(c: Costura, de: number, ate: number, n: number): void {
  const linhas: Anel[] = [[ate, 0.36, 0.3, 0, -0.06], [ate + 0.12, 0.42, 0.36, 0, -0.05], [-0.16, 0.455, 0.395, 0, -0.03], [0.02, 0.47, 0.41], [0.03, 0.4, 0.34]];
  const g = aneis([[ate, 0.3, 0.24, 0, -0.06], ...linhas], n * 2), p = g.getAttribute('position');
  // O que ficaria na frente do rosto é puxado para a borda da cortina.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z); if (Math.abs(a) < de) { const r = Math.hypot(x, z), s = (a < 0 ? -1 : 1) * de; p.setXYZ(i, Math.sin(s) * r, p.getY(i), Math.cos(s) * r * 0.9); } }
  c.por(g, 1);
}
