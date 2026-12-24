import * as T from 'three';
import type { Cores, Tipo } from '../../sim/receitas/tipos.ts';
import type { Molde } from '../malha.ts';
import { BRANCO, INOX, PRETO } from './comum.ts';

/** Um símbolo ao lado do letreiro, para dar para saber o que é o lugar mesmo com o mapa inteiro na tela. */
type Marca = (m: Molde, x: number, y: number, z: number, c: Cores) => void;
const cruz = (m: Molde, x: number, y: number, z: number, cor: string, fundo: string) => { m.caixa(fundo, 0.86, 0.86, 0.12, x, y + 0.4, z).caixa(cor, 0.64, 0.22, 0.16, x, y + 0.4, z).caixa(cor, 0.22, 0.64, 0.16, x, y + 0.4, z); };
const MARCAS: Record<Tipo, Marca> = {
  bar: (m, x, y, z) => { m.tubo('#ffc94a', 0.24, 0.22, 0.56, x, y + 0.32, z, 0, 0, 0, 10).tubo(BRANCO, 0.27, 0.25, 0.18, x, y + 0.68, z, 0, 0, 0, 10).caixa('#ffe28a', 0.1, 0.36, 0.1, x - 0.34, y + 0.34, z).caixa('#ffe28a', 0.16, 0.08, 0.1, x - 0.28, y + 0.5, z).caixa('#ffe28a', 0.16, 0.08, 0.1, x - 0.28, y + 0.18, z); },
  padaria: (m, x, y, z) => { for (let i = 0; i < 4; i++) m.bola(i % 2 ? '#c67c33' : '#d99a4e', 0.2, x - 0.32 + i * 0.21, y + 0.22 + i * 0.13, z, 1, 1, 0.8); },
  mercado: (m, x, y, z, c) => { m.caixa(c.detalhe, 0.8, 0.36, 0.2, x, y + 0.42, z).caixa(INOX, 0.1, 0.36, 0.1, x - 0.44, y + 0.62, z).caixa(INOX, 0.62, 0.05, 0.1, x, y + 0.16, z); for (const s of [-1, 1]) m.tubo(PRETO, 0.09, 0.09, 0.1, x + s * 0.25, y + 0.05, z, Math.PI / 2, 0, 0, 10); m.bola('#d8432f', 0.13, x - 0.14, y + 0.66, z).bola('#8fbf4a', 0.13, x + 0.14, y + 0.66, z); },
  farmacia: (m, x, y, z) => cruz(m, x, y, z, '#1f9d55', BRANCO), saude: (m, x, y, z) => cruz(m, x, y, z, '#d8432f', BRANCO),
  barbearia: (m, x, y, z) => { m.tubo(BRANCO, 0.17, 0.17, 0.72, x, y + 0.4, z, 0, 0, 0, 10); for (let i = 0; i < 4; i++) m.tubo(i % 2 ? '#2f63c9' : '#d8432f', 0.18, 0.18, 0.08, x, y + 0.14 + i * 0.18, z, 0.35, 0, 0.35, 10); m.bola(INOX, 0.19, x, y + 0.82, z).tubo(INOX, 0.2, 0.2, 0.07, x, y + 0.03, z, 0, 0, 0, 10); },
  restaurante: (m, x, y, z) => { m.tubo(BRANCO, 0.36, 0.36, 0.08, x, y + 0.42, z, Math.PI / 2, 0, 0, 16).caixa(INOX, 0.07, 0.7, 0.08, x - 0.12, y + 0.42, z + 0.06).caixa(INOX, 0.07, 0.7, 0.08, x + 0.12, y + 0.42, z + 0.06).caixa(INOX, 0.2, 0.2, 0.08, x - 0.12, y + 0.7, z + 0.06); },
  igreja: (m, x, y, z, c) => { m.caixa(c.parede, 1.05, 2.4, 1, x - 0.1, y + 0.2, z - 0.1).caixa(PRETO, 0.5, 0.7, 0.06, x - 0.1, y + 0.8, z + 0.41).tubo('#e9b44c', 0.09, 0.2, 0.3, x - 0.1, y + 0.76, z + 0.42, 0, 0, 0, 10); m.por(new T.ConeGeometry(0.86, 1, 4), c.barra, x - 0.1, y + 1.9, z - 0.1, 0, Math.PI / 4, 0).caixa('#e9b44c', 0.09, 0.62, 0.09, x - 0.1, y + 2.6, z - 0.1).caixa('#e9b44c', 0.36, 0.09, 0.09, x - 0.1, y + 2.66, z - 0.1); },
  cinema: (m, x, y, z, c) => { m.tubo(PRETO, 0.44, 0.44, 0.12, x, y + 0.42, z, Math.PI / 2, 0, 0, 18); for (let i = 0; i < 5; i++) { const a = i * 1.257; m.tubo(c.detalhe, 0.11, 0.11, 0.14, x + Math.cos(a) * 0.26, y + 0.42 + Math.sin(a) * 0.26, z, Math.PI / 2, 0, 0, 10); } m.tubo(c.detalhe, 0.07, 0.07, 0.14, x, y + 0.42, z, Math.PI / 2, 0, 0, 8); },
  samba: (m, x, y, z, c) => { m.tubo(c.barra, 0.36, 0.36, 0.4, x, y + 0.32, z, 0, 0, 0, 14).tubo('#fbf6e8', 0.34, 0.34, 0.05, x, y + 0.54, z, 0, 0, 0, 14).tubo(c.detalhe, 0.38, 0.38, 0.06, x, y + 0.14, z, 0, 0, 0, 14).tubo(c.detalhe, 0.38, 0.38, 0.06, x, y + 0.5, z, 0, 0, 0, 14); for (const s of [-1, 1]) m.caixa('#f5e2c0', 0.06, 0.7, 0.06, x + s * 0.16, y + 0.82, z, 0, 0, s * 0.6); },
  academia: (m, x, y, z, c) => { m.caixa(INOX, 0.9, 0.09, 0.09, x, y + 0.4, z); for (const s of [-1, 1]) m.tubo(PRETO, 0.32, 0.32, 0.12, x + s * 0.28, y + 0.4, z, 0, 0, Math.PI / 2, 14).tubo(c.detalhe, 0.22, 0.22, 0.12, x + s * 0.4, y + 0.4, z, 0, 0, Math.PI / 2, 14); },
  oficina: (m, x, y, z) => { m.tubo(PRETO, 0.42, 0.42, 0.24, x, y + 0.42, z, Math.PI / 2, 0, 0, 18).tubo('#d8dde2', 0.24, 0.24, 0.26, x, y + 0.42, z, Math.PI / 2, 0, 0, 12).tubo(PRETO, 0.08, 0.08, 0.28, x, y + 0.42, z, Math.PI / 2, 0, 0, 8); },
};
export const marca = (m: Molde, tipo: Tipo, c: Cores, x: number, y: number, z: number): void => MARCAS[tipo](m, x, y, z, c);
