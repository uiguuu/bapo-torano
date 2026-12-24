import type { Costura, Tinta } from './kit/costura.ts';
import { FOLGA } from './kit/corpo.ts';
import { aneis, cordao, type Ponto, roda } from './kit/formas.ts';
import { noTronco, peca } from './kit/montar.ts';
import { BARRA, botoes, calca, corpo, CURTA, decote, fita, FRENTE, GOLA, lapelas, LONGA, mangas, nasCostas, noPeito, retangulo, saia } from './kit/roupa.ts';
import type { Peca } from './tipos.ts';

const PRATA = '#e8edf0', { casaco } = FOLGA;
const gola = (c: Costura, tinta: Tinta, folga: number = FOLGA.camisa) => fita(c, tinta, GOLA - 0.03, 0.03, folga + 0.012);
const barra = (y: number) => (yy: number): Tinta => (yy < y ? 2 : 1);
/** Listras deitadas: devolve os cortes e a cor de cada altura. */
const listras = (de: number, passo: number, n: number) => ({ cortes: Array.from({ length: n }, (_, i) => de + i * passo), cor: (y: number): Tinta => (Math.floor((y - de) / passo + 100) % 2 ? 2 : 1) });
/** Losangos espalhados nas faces do tronco, para estampa de flor. */
function flores(c: Costura, tinta: Tinta, miolo: Tinta, lugares: [lado: number, y: number][]): void {
  for (const [lado, y] of lugares) { const p: Ponto[] = roda(0.034, 0.034, 4, Math.PI / 4), m: Ponto[] = roda(0.012, 0.012, 4); for (const [k, t, h] of [[p, tinta, 0.005], [m, miolo, 0.01]] as const) girado(c, t, k.map(([x, yy]) => [x, yy + y]), lado, h); }
}
function girado(c: Costura, t: Tinta, p: Ponto[], lado: number, alto: number): void { const g = { por: (x: Parameters<Costura['por']>[0], tt: Tinta) => c.por(x, tt, { ry: ((lado + 1) / 8) * Math.PI * 2 }) }; noPeito(g as unknown as Costura, t, p, undefined, alto); }

export const ROUPAS: Peca[] = [
  peca('roupa', 'camiseta', 'Camiseta', { Tecido: '#36a9c9', Gola: '#fff4e0' }, [noTronco((c) => { corpo(c); gola(c, 2); }), mangas({ ate: CURTA, abre: 0.012, cortes: [CURTA + 0.028], cor: barra(CURTA + 0.028) })]),
  peca('roupa', 'regata', 'Regata', { Tecido: '#ffcf3f', Vivo: '#d8412f' }, [noTronco((c) => { corpo(c, { ate: 0.76, cortes: [BARRA + 0.03, 0.735], cor: (y) => (y < BARRA + 0.03 || y > 0.735 ? 2 : 1) }); })]),
  peca('roupa', 'listrada', 'Listrada', { Tecido: '#fff4e0', Listras: '#2b4a86' }, [noTronco((c) => { const l = listras(BARRA, 0.0593, 7); corpo(c, { cortes: l.cortes, cor: l.cor }); }), mangas({ ate: CURTA, abre: 0.01, ...listras(CURTA, 0.06, 3) })]),
  peca('roupa', 'varzea', 'Camisa de várzea', { Camisa: '#2f9e5b', Listras: '#fff4e0' }, [noTronco((c) => {
    corpo(c, { cor: (_y, l) => (l % 2 ? 1 : 2) }); gola(c, 1); // o número é da rua, não de um time
    for (const [x, y, w, h] of [[-0.045, 0.585, 0.026, 0.17], [0.02, 0.658, 0.075, 0.026], [0.02, 0.512, 0.075, 0.026], [-0.005, 0.585, 0.026, 0.17], [0.045, 0.585, 0.026, 0.17]]) nasCostas(c, 2, retangulo(-x, y, w, h), FOLGA.camisa, 0.01);
  }), mangas({ ate: CURTA, abre: 0.014, cortes: [CURTA + 0.03], cor: barra(CURTA + 0.03) })]),
  peca('roupa', 'social', 'Camisa social', { Tecido: '#dcecf7', Botões: '#2b4a86' }, [noTronco((c) => {
    corpo(c); lapelas(c, 1, 0.72, undefined, 0.04); gola(c, 1); noPeito(c, 1, retangulo(0, 0.55, 0.036, 0.33), undefined, 0.006); botoes(c, 2, 0, [0.44, 0.52, 0.6, 0.68]); noPeito(c, 2, retangulo(0.057, 0.655, 0.05, 0.012), undefined, 0.008);
  }), mangas({ ate: LONGA, cortes: [LONGA + 0.04], cor: () => 1 })]),
  peca('roupa', 'florida', 'Camisa florida', { Tecido: '#e8542f', Flores: '#ffe08a' }, [noTronco((c) => {
    corpo(c, { abre: 0.012 }); lapelas(c, 1, 0.7); flores(c, 2, '#fff8ea', [[0, 0.5], [0, 0.68], [1, 0.59], [2, 0.48], [2, 0.68], [3, 0.57], [4, 0.7], [4, 0.47], [5, 0.59], [6, 0.69], [6, 0.46], [7, 0.44], [7, 0.57]]);
  }), mangas({ ate: CURTA - 0.01, abre: 0.02 })]),
  peca('roupa', 'xadrez', 'Xadrez de São João', { Tecido: '#c8231f', Quadros: '#ffe2a0' }, [noTronco((c) => {
    corpo(c, { cortes: [0.45, 0.52, 0.59, 0.66, 0.73], cor: (y, l) => ((Math.floor((y - 0.38) / 0.07) + l) % 2 ? 1 : 2) }); lapelas(c, 1, 0.71, undefined, 0.035);
    for (const [x, y] of [[0.062, 0.52], [-0.05, 0.435]]) { noPeito(c, '#3f7fd0', retangulo(x, y, 0.06, 0.055), undefined, 0.012); } // remendo
  }), mangas({ ate: LONGA + 0.05, cortes: [-0.15, -0.08, -0.01], cor: (y) => (Math.floor((y + 0.3) / 0.07) % 2 ? 1 : 2) })]),
  peca('roupa', 'moletom', 'Moletom', { Tecido: '#7b5cc7', Cordão: '#fff4e0' }, [noTronco((c) => {
    corpo(c, { folga: casaco, de: 0.36 }); fita(c, 1, 0.36, 0.04, casaco + 0.008); noPeito(c, 1, [[-0.075, 0.42], [0.075, 0.42], [0.075, 0.47], [0.045, 0.53], [-0.045, 0.53], [-0.075, 0.47]], casaco, 0.018);
    c.por(aneis([[0.0, 0.2, 0.17, 0, -0.02], [-0.02, 0.285, 0.27, 0, -0.045], [0.045, 0.27, 0.27, 0, -0.055], [0.05, 0.2, 0.18, 0, -0.03]], 8), 1, { y: 0.735 }); // capuz caído
    for (const l of [-1, 1]) c.por(cordao([[l * 0.05, 0.74, 0.252], [l * 0.05, 0.62, 0.262]], 0.009, 3), 2);
  }), mangas({ ate: LONGA, folga: 0.03, cortes: [LONGA + 0.045] })]),
  peca('roupa', 'jaqueta', 'Jaqueta', { Jaqueta: '#7a3b22', Camiseta: '#fff4e0' }, [noTronco((c) => {
    corpo(c, { folga: casaco, cor: (_y, l) => (l === FRENTE ? 2 : 1) }); fita(c, 1, GOLA - 0.045, 0.045, casaco + 0.014); for (const l of [-1, 1]) { noPeito(c, 1, [[l * 0.098, GOLA], [l * 0.04, GOLA], [l * 0.052, 0.62], [l * 0.045, BARRA], [l * 0.098, BARRA]], casaco, 0.012); noPeito(c, PRATA, retangulo(l * 0.049, 0.535, 0.01, 0.3), casaco, 0.017); }
  }), mangas({ ate: LONGA, folga: 0.03 })]),
  peca('roupa', 'terno', 'Paletó com gravata', { Paletó: '#39405e', Gravata: '#c8362a' }, [noTronco((c) => {
    corpo(c, { folga: casaco, de: 0.345 }); decote(c, '#fdf8ec', 0.56, 0.08, casaco); lapelas(c, 1, 0.55, casaco + 0.002); gravata(c, casaco); botoes(c, '#f0dcae', 0, [0.52, 0.45], casaco); noPeito(c, '#fdf8ec', retangulo(0.068, 0.655, 0.036, 0.016), casaco, 0.01);
  }), mangas({ ate: LONGA, folga: 0.03, cortes: [LONGA + 0.02], cor: (y) => (y < LONGA + 0.02 ? '#fdf8ec' : 1) })]),
  peca('roupa', 'colete-social', 'Colete de garçom', { Colete: '#2b2f3a', Gravatinha: '#c8362a' }, [noTronco((c) => {
    corpo(c, { folga: 0.03, cortes: [0.72], cor: (y) => (y > 0.72 ? '#fdf8ec' : 1) }); decote(c, '#fdf8ec', 0.6, 0.085, 0.03); botoes(c, '#f0dcae', 0, [0.55, 0.48, 0.41], 0.03); borboleta(c, 2, 0.735, 0.03);
  }), mangas({ ate: LONGA, cor: () => '#fdf8ec' })]),
  peca('roupa', 'jaleco', 'Jaleco', { Jaleco: '#fdfbf4', Camisa: '#4fb3bf' }, [noTronco((c) => {
    corpo(c, { folga: casaco }); decote(c, 2, 0.6, 0.08, casaco); lapelas(c, 1, 0.59, casaco); botoes(c, 2, 0, [0.42, 0.5], casaco); noPeito(c, '#d9dfe2', retangulo(0.06, 0.6, 0.055, 0.012), casaco, 0.01); noPeito(c, '#c8362a', retangulo(0.045, 0.62, 0.012, 0.03), casaco, 0.008);
  }), mangas({ ate: LONGA, folga: 0.03 }), saia(0.245, 0.075, (_a, l) => (l === FRENTE ? 2 : 1), casaco)]),
  peca('roupa', 'enfermagem', 'Uniforme de enfermagem', { Tecido: '#4fb3a0', Vivo: '#fdfbf4' }, [noTronco((c) => {
    corpo(c, { de: 0.35, cortes: [0.375], cor: barra(0.375) }); decote(c, '#ee52a2', 0.68, 0.06); lapelas(c, 2, 0.67, undefined, 0.018); noPeito(c, 2, retangulo(0.055, 0.6, 0.06, 0.012), undefined, 0.01); noPeito(c, 2, retangulo(-0.05, 0.62, 0.05, 0.06), undefined, 0.01); noPeito(c, '#e8542f', [[-0.05, 0.599], [-0.029, 0.624], [-0.032, 0.637], [-0.042, 0.64], [-0.05, 0.632], [-0.058, 0.64], [-0.068, 0.637], [-0.071, 0.624]], undefined, 0.016); // coração: a cruz vermelha é emblema protegido
   
  }), mangas({ ate: CURTA, abre: 0.012, cortes: [CURTA + 0.026], cor: barra(CURTA + 0.026) })]),
  peca('roupa', 'macacao', 'Macacão', { Macacão: '#3464a8', Camiseta: '#ffcf3f' }, [noTronco((c) => {
    corpo(c, { folga: 0.032, de: 0.3, ate: 0.62, cortes: [0.46], cor: (y, l) => (y < 0.46 || l === FRENTE || l === 0 || l === 6 ? 1 : 2) }); corpo(c, { de: 0.58, cor: () => 2 });
    for (const l of [-1, 1]) { noPeito(c, 1, [[l * 0.055, 0.6], [l * 0.09, 0.6], [l * 0.09, GOLA], [l * 0.055, GOLA]], undefined, 0.014); nasCostas(c, 1, [[l * 0.02, 0.44], [l * 0.06, 0.44], [l * 0.09, GOLA], [l * 0.05, GOLA]], undefined, 0.014); noPeito(c, '#f0dcae', retangulo(l * 0.072, 0.6, 0.026, 0.026), 0.032, 0.012); } noPeito(c, 1, retangulo(0, 0.53, 0.09, 0.075), 0.032, 0.012);
  }), mangas({ ate: CURTA, abre: 0.01, cor: () => 2 }), calca({ ate: -0.17, folga: 0.016, abre: 0.012 })[1]], { ocupa: ['calca'] }),
  peca('roupa', 'refletivo', 'Colete refletivo', { Colete: '#ff7a1f', Camiseta: '#fff4e0' }, [noTronco((c) => {
    corpo(c, { folga: 0.034, cortes: [0.44, 0.48, 0.58, 0.62], cor: (y) => ((y > 0.44 && y < 0.48) || (y > 0.58 && y < 0.62) ? PRATA : 1) }); decote(c, 2, 0.66, 0.07, 0.034); for (const l of [-1, 1]) for (const f of [noPeito, nasCostas]) f(c, PRATA, retangulo(l * 0.07, 0.705, 0.03, 0.17), 0.034, 0.008);
  }), mangas({ ate: CURTA, abre: 0.01, cor: () => 2 })]),
  peca('roupa', 'limpeza', 'Uniforme de limpeza', { Tecido: '#f2662a', Faixas: '#e6f56a' }, [noTronco((c) => {
    corpo(c, { cortes: [0.52, 0.575], cor: (y) => (y > 0.52 && y < 0.575 ? 2 : 1) }); gola(c, 1); noPeito(c, PRATA, retangulo(0, 0.5475, 0.18, 0.016), undefined, 0.004); nasCostas(c, PRATA, retangulo(0, 0.5475, 0.18, 0.016), undefined, 0.004); botoes(c, 2, 0, [0.44, 0.65, 0.71]);
  }), mangas({ ate: LONGA, cortes: [-0.19, -0.14], cor: (y) => (y > -0.19 && y < -0.14 ? 2 : 1) })]),
  peca('roupa', 'bombeiro', 'Casaco de bombeiro', { Casaco: '#c9a04e', Faixas: '#f5f06a' }, [noTronco((c) => {
    corpo(c, { folga: casaco, de: 0.34, abre: 0.015, cortes: [0.39, 0.43, 0.6, 0.64], cor: (y) => ((y > 0.39 && y < 0.43) || (y > 0.6 && y < 0.64) ? 2 : 1) }); fita(c, '#7a2a20', GOLA - 0.05, 0.05, casaco + 0.016); noPeito(c, '#4a3a2a', retangulo(0, 0.55, 0.022, 0.36), casaco + 0.004, 0.01); for (const y of [0.47, 0.54, 0.69]) noPeito(c, PRATA, retangulo(0, y, 0.075, 0.018), casaco + 0.002, 0.02);
  }), mangas({ ate: LONGA, folga: 0.032, cortes: [-0.2, -0.16], cor: (y) => (y > -0.2 && y < -0.16 ? 2 : 1) })]),
  peca('roupa', 'dolma', 'Dólmã de cozinha', { Dólmã: '#fdfbf4', Botões: '#c8362a' }, [noTronco((c) => {
    corpo(c, { folga: 0.03 }); fita(c, 1, GOLA - 0.05, 0.05, 0.046); fita(c, 2, GOLA - 0.02, 0.012, 0.05); noPeito(c, 1, [[-0.085, BARRA], [0.02, BARRA], [0.07, 0.74], [-0.085, 0.74]], 0.03, 0.01); for (const x of [-0.058, 0.03]) botoes(c, 2, x, [0.45, 0.54, 0.63], 0.034, 0.014);
  }), mangas({ ate: LONGA, folga: 0.03, cortes: [LONGA + 0.05], cor: barra(LONGA + 0.05) }), saia(0.262, 0.05, undefined, 0.034)]),
  peca('roupa', 'avental', 'Avental de feira', { Avental: '#2f9e5b', Camiseta: '#fff4e0' }, [noTronco((c) => {
    corpo(c, { cor: () => 2 }); gola(c, 2); noPeito(c, 1, [[-0.09, 0.38], [0.09, 0.38], [0.085, 0.7], [-0.085, 0.7]], undefined, 0.012); fita(c, 1, 0.44, 0.032, 0.036); nasCostas(c, 1, [[0, 0.455], [-0.07, 0.5], [-0.07, 0.42]], 0.03, 0.014); nasCostas(c, 1, [[0, 0.455], [0.07, 0.42], [0.07, 0.5]], 0.03, 0.014);
    for (const l of [-1, 1]) noPeito(c, 1, [[l * 0.085, 0.69], [l * 0.06, 0.69], [l * 0.06, GOLA], [l * 0.085, GOLA]], undefined, 0.012); noPeito(c, '#fff4e0', retangulo(0, 0.56, 0.1, 0.012), undefined, 0.018);
  }), mangas({ ate: CURTA, abre: 0.01, cor: () => 2 }), avental()]),
  peca('roupa', 'vestido', 'Vestido de chita', { Tecido: '#d8317f', Flores: '#ffd45e' }, [noTronco((c) => { corpo(c, { de: 0.42, ate: 0.76 }); fita(c, 2, 0.43, 0.035, 0.036); flores(c, 2, '#fff8ea', [[7, 0.6], [0, 0.68], [1, 0.55], [2, 0.67], [3, 0.58], [4, 0.68], [5, 0.55], [6, 0.68]]); }),
    mangas({ ate: -0.07, abre: 0.045, folga: 0.028 }), saia(0.2, 0.13, (a) => (a <= 1 ? 2 : 1))], { ocupa: ['calca'] }),
];

/** Só a frente do avental, presa ao quadril para levantar com as pernas. */
function avental() {
  const s = saia(0.24, 0.075, undefined, 0.036); return { ...s, criar: () => { const g = (s as { criar: () => import('three').BufferGeometry }).criar(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.12) p.setZ(i, 0.12); return g; } } as typeof s;
}
export function gravata(c: Costura, folga: number, tinta: Tinta = 2): void { noPeito(c, tinta, [[-0.024, 0.765], [0.024, 0.765], [0.016, 0.728], [-0.016, 0.728]], folga, 0.022); noPeito(c, tinta, [[-0.014, 0.728], [0.014, 0.728], [0.034, 0.53], [0, 0.49], [-0.034, 0.53]], folga, 0.016); }
export function borboleta(c: Costura, tinta: Tinta, y: number, folga: number, k = 1): void {
  for (const l of [-1, 1]) noPeito(c, tinta, [[l * 0.008 * k, y + 0.014 * k], [l * 0.068 * k, y + 0.036 * k], [l * 0.068 * k, y - 0.036 * k], [l * 0.008 * k, y - 0.014 * k]], folga, 0.022); noPeito(c, tinta, retangulo(0, y, 0.026 * k, 0.034 * k), folga, 0.03);
}
