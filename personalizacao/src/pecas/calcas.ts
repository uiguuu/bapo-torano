import { peca } from './kit/montar.ts';
import { calca, saia } from './kit/roupa.ts';
import type { Peca } from './tipos.ts';

const LADO_DE_FORA = (l: number) => l === 1 || l === 4; // as duas laterais: a perna é a mesma forma dos dois lados

export const CALCAS: Peca[] = [
  peca('calca', 'bermuda', 'Bermuda', { Tecido: '#c9a36a', Cós: '#7a5a30' }, calca({ ate: -0.105, folga: 0.022, abre: 0.02, cos: 2 })),
  peca('calca', 'comprida', 'Calça', { Tecido: '#3b4260', Cinto: '#8c5a2b' }, calca({ ate: -0.18, abre: 0.01, cos: 2 })),
  peca('calca', 'jeans', 'Jeans dobrado', { Jeans: '#3f74b5', Barra: '#bcd6ee' }, calca({ ate: -0.15, folga: 0.016, abre: 0.014, cortes: [-0.105], cor: (y) => (y < -0.105 ? 2 : 1) })),
  peca('calca', 'esporte', 'Short de esporte', { Tecido: '#fff4e0', Listra: '#2f9e5b' }, calca({ ate: -0.075, folga: 0.024, abre: 0.03, cor: (y, l) => (y < 0.2 && LADO_DE_FORA(l) ? 2 : 1) })),
  peca('calca', 'refletiva', 'Calça de serviço', { Tecido: '#f2662a', Faixas: '#e6f56a' }, calca({ ate: -0.18, folga: 0.018, abre: 0.014, cortes: [-0.12, -0.075], cor: (y) => (y > -0.12 && y < -0.075 ? 2 : 1) })),
  peca('calca', 'pijama', 'Calça de pijama', { Tecido: '#9fd0e8', Listras: '#fdfbf4' }, calca({ ate: -0.17, folga: 0.02, abre: 0.02, cor: (_y, l) => (l % 2 ? 2 : 1) })),
  peca('calca', 'saia', 'Saia rodada', { Tecido: '#7b3fa0', Barra: '#ffd45e' }, [saia(0.2, 0.11, (a) => (a <= 1 ? 2 : 1), 0.02)]),
];
