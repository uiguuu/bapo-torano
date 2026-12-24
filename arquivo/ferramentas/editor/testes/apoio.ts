import { readFileSync } from 'node:fs';
import { analisar } from '../src/analise/avisos.ts';
import { Malha } from '../src/analise/malha.ts';
import { testarTrajeto } from '../src/analise/trajeto.ts';
import { mapaVazio } from '../src/modelo/acoes.ts';
import { lerBiblioteca } from '../src/modelo/modulos.ts';
import type { Edificio, Item, Mapa, Ponto } from '../src/modelo/tipos.ts';

export const FIXTURE = new URL('../exemplos/modulos-de-teste.json', import.meta.url);
export const modulosDeTeste = () => lerBiblioteca(JSON.parse(readFileSync(FIXTURE, 'utf8'))).modulos;
let n = 0;
export const casa = (x: number, z: number, o: Partial<Edificio> = {}): Edificio => ({ id: `c${++n}`, tipo: 'edificio', x, z, giro: 0, largura: 6, profundidade: 6, altura: 3, nome: `Casa ${n}`, cor: '#aabbcc', corPiso: '#ddeeff', telhado: 'telha', portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }], ...o });
export const calcada = (x: number, z: number, largura: number, profundidade: number): Item => ({ id: `k${++n}`, tipo: 'calcada', x, z, largura, profundidade, piso: 'ondas' });
export const rua = (x: number, z: number, largura: number, profundidade: number): Item => ({ id: `r${++n}`, tipo: 'rua', x, z, largura, profundidade, piso: 'asfalto' });
export const movel = (qual: string, x: number, z: number, giro: 0 | 1 | 2 | 3 = 0): Item => ({ id: `m${++n}`, tipo: 'movel', movel: qual, x, z, giro });
export const mapaCom = (...itens: Item[]): Mapa => ({ ...mapaVazio(), itens });
export const avisosDe = (m: Mapa) => analisar(m, new Malha(m));
export const andar = (m: Mapa, de: Ponto, para: Ponto) => testarTrajeto({ id: 't', de, para }, new Malha(m), m);
