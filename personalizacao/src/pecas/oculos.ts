import { frenteCabeca, OLHO } from '../original/cena/modelos/medidas.ts';
import type { Costura, Tinta } from './kit/costura.ts';
import { CAMADA, casca, elevacao, naCabeca, noPlano } from './kit/cabeca.ts';
import { cordao, moldura, placa, type Ponto, roda } from './kit/formas.ts';
import { naCabecaParte, peca } from './kit/montar.ts';
import type { Peca } from './tipos.ts';

/** O plano da lente encosta na curva do rosto bem em cima do olho, então nunca corta o bordado. */
const CX = OLHO.x, CY = 0.006, CAI = (frenteCabeca(CX - 0.01, CY) - frenteCabeca(CX + 0.01, CY)) / 0.02;
const plano = (relevo: number) => (x: number) => frenteCabeca(CX, CY) + relevo - CAI * (Math.abs(x) - CX);
const em = (p: Ponto[], l: number, k = 1): Ponto[] => p.map(([x, y]) => [l * (CX + x * k), CY + y * k]);
const menor = (p: Ponto[], g: number): Ponto[] => p.map(([x, y]) => { const r = Math.hypot(x, y); return [x * (1 - g / r), y * (1 - g / r)]; });

function hastes(c: Costura, tinta: Tinta, x: number, y = 0.05): void {
  for (const l of [-1, 1]) c.por(cordao([[l * x, CY + y, plano(0.03)(x)], ...[1.12, 1.4, 1.75].map((a) => naCabeca(l * a, elevacao(a, CY + y * 0.8), CAMADA.hastes + 0.004))], 0.014), tinta);
}
const ponte = (c: Costura, tinta: Tinta, dentro: number, y = 0.03) => c.por(cordao([[-dentro, CY + y, plano(0.034)(dentro)], [0, CY + y + 0.018, frenteCabeca(0, y) + 0.035], [dentro, CY + y, plano(0.034)(dentro)]], 0.014), tinta);

/** Par de aros. forma é o contorno de uma lente em volta do olho. Sem lente, os olhos dele continuam à mostra. */
function aros(c: Costura, forma: Ponto[], grosso: number, tinta: Tinta, lente?: Tinta): void {
  const lx = Math.max(...forma.map(([x]) => x));
  for (const l of [-1, 1]) { c.por(moldura(em(forma, l), em(menor(forma, grosso), l), plano(0.044), 0.04), tinta); if (lente) c.por(placa(em(menor(forma, grosso * 0.8), l), plano(0.036), 0.012), lente); }
  ponte(c, tinta, CX - lx + 0.008); hastes(c, tinta, CX + lx - 0.01);
}
const QUADRADO: Ponto[] = [[0.12, 0.15], [0.15, 0.12], [0.145, -0.12], [0.11, -0.15], [-0.1, -0.15], [-0.135, -0.12], [-0.14, 0.12], [-0.11, 0.15]];
const GATINHO: Ponto[] = [[0.09, 0.145], [0.205, 0.2], [0.17, 0.05], [0.13, -0.09], [0.06, -0.148], [-0.06, -0.148], [-0.125, -0.09], [-0.142, 0.05], [-0.11, 0.135]];
const CAIDO: Ponto[] = [[0.13, 0.13], [0.16, 0.09], [0.145, -0.05], [0.08, -0.145], [-0.02, -0.15], [-0.11, -0.08], [-0.145, 0.06], [-0.12, 0.13]];
const CORACAO: Ponto[] = [[0, 0.08], [0.055, 0.15], [0.12, 0.145], [0.165, 0.08], [0.14, -0.01], [0, -0.165], [-0.14, -0.01], [-0.165, 0.08], [-0.12, 0.145], [-0.055, 0.15]];
const ESTRELA: Ponto[] = Array.from({ length: 10 }, (_, i): Ponto => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.105 : 0.2; return [Math.sin(a) * r * 0.86, Math.cos(a) * r + 0.0]; });
const brilho = (c: Costura, relevo: number) => { for (const l of [-1, 1]) c.por(placa(em([[-0.075, 0.06], [-0.035, 0.09], [-0.05, 0.02], [-0.085, -0.01]], l, 1), plano(relevo), 0.004), '#ffffff'); };

/** Tira elástica em volta da cabeça, reta ou inclinada para um lado. */
const tira = (y: number, sobe: number, meia: number) => casca({ lados: 18, andares: 1, borda: (a) => noPlano(a, y - meia, sobe), ate: (a) => noPlano(a, y + meia, sobe), grossura: () => 0.016 });

export const OCULOS: Peca[] = [
  peca('oculos', 'redondo', 'Redondo', { Aro: '#e0a526' }, [naCabecaParte((c) => aros(c, roda(0.15, 0.158, 10), 0.024, 1))]),
  peca('oculos', 'quadrado', 'Quadrado', { Aro: '#2a6fb0' }, [naCabecaParte((c) => aros(c, QUADRADO, 0.034, 1))]),
  peca('oculos', 'gatinho', 'Gatinho', { Aro: '#7b3fa0', Pedrinha: '#ffe08a' }, [naCabecaParte((c) => { aros(c, GATINHO, 0.034, 1); for (const l of [-1, 1]) c.bola(2, 0.026, { x: l * (CX + 0.165), y: CY + 0.155, z: plano(0.05)(CX + 0.165) }); })]),
  peca('oculos', 'escuro', 'Escuro', { Aro: '#20222c', Lente: '#3b3f55' }, [naCabecaParte((c) => { aros(c, QUADRADO, 0.026, 1, 2); brilho(c, 0.041); })], { tapaOlhos: true }),
  peca('oculos', 'piloto', 'Piloto', { Aro: '#d9a13b', Lente: '#2f6b5c' }, [naCabecaParte((c) => { aros(c, CAIDO, 0.018, 1, 2); brilho(c, 0.041); c.por(cordao([[-0.09, CY + 0.125, plano(0.036)(0.09)], [0, CY + 0.13, 0.425], [0.09, CY + 0.125, plano(0.036)(0.09)]], 0.011), 1); })], { tapaOlhos: true }),
  peca('oculos', 'coracao', 'Coração', { Aro: '#fff0cf', Lente: '#c8231f' }, [naCabecaParte((c) => { aros(c, CORACAO, 0.024, 1, 2); brilho(c, 0.041); })], { tapaOlhos: true }),
  peca('oculos', 'estrela', 'Estrela', { Aro: '#ffcf3f', Lente: '#5b3fa0' }, [naCabecaParte((c) => { aros(c, ESTRELA, 0.03, 1, 2); })], { tapaOlhos: true }),
  peca('oculos', 'natacao', 'Natação', { Lente: '#36c3d9', Tira: '#1f3f8f' }, [naCabecaParte((c) => {
    for (const l of [-1, 1]) { const o = roda(0.135, 0.1, 8); c.por(placa(em(o.map(([x, y]) => [x, y * 1.4]), l), plano(0.05), 0.05), 2); c.por(placa(em(o.map(([x, y]) => [x * 0.78, y * 1.1]), l), plano(0.058), 0.02), 1); }
    ponte(c, 2, 0.06, 0.02); c.por(tira(0.03, 0, 0.028), 2);
  })], { tapaOlhos: true }),
  peca('oculos', 'tapa-olho', 'Tapa-olho', { Tecido: '#20222c' }, [naCabecaParte((c) => {
    c.por(placa(em([[0.09, 0.13], [0.115, 0.07], [0.1, -0.09], [0.03, -0.155], [-0.05, -0.145], [-0.105, -0.06], [-0.105, 0.09], [-0.07, 0.135]], -1), plano(0.05), 0.035), 1);
    c.por(tira(0.14, 0.42, 0.02), 1);
  })], { tapaOlhos: true }),
  peca('oculos', 'monoculo', 'Monóculo', { Aro: '#e0a526', Cordão: '#fff0cf' }, [naCabecaParte((c) => {
    const f = roda(0.15, 0.158, 10); c.por(moldura(em(f, 1), em(menor(f, 0.026), 1), plano(0.044), 0.04), 1);
    c.por(cordao([[0.322, -0.03, 0.31], [0.38, -0.12, 0.25], [0.375, -0.23, 0.2], [0.3, -0.33, 0.2]], 0.01, 3), 2);
  })]),
];
