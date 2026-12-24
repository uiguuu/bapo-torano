import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { vaso } from '../mobiliario/mesas.ts';
import { altar, bancoDeIgreja, confessionario, cruz, flores, harmonio, piaBatismal, pulpito, santo, velario, vitral } from '../mobiliario/templo.ts';

const L = 13, P = 16, PORTA = { x: 0, largura: 2.4 }, CEU = '#8fbdd8', OURO = '#e9b44c', MADEIRA = '#a9683a', ESCURA = '#6b3a22';
export function igreja(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#fbf3df', faixa: CEU, moldura: '#5a7f9c', rodape: '#38566e' };
  laje(c, L, P, '#efe2c8'); xadrez(c, L, P, '#d9b996', 1.05, { x0: -6.3, x1: 6.3, z0: -4.3, z1: 7.8 });
  sala(c, { L, P, portas: [PORTA], tinta: t, vitrine: false, alto: 2.9 }); folhasAbertas(c, ESCURA, PORTA, P);
  letreiro(c, 'SÃO TORANO', P, { x: 0, y: 2.72, altura: 0.36, fundo: '#fffdf4', letra: '#5a7f9c', borda: OURO }); nomeNaFachada(c, 'CAPELA', '#fffdf4', -3.8, P, 0.22);
  // torre do sino, em cima da parede do fundo
  c.objeto('torre-do-sino', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.32, x = -4.9; for (const k of [-1, 1]) c.p('#fbf3df', 0.16, 0.56, 0.4, x + k * 0.5, 2.9, z); c.p('#c8623a', 1.3, 0.06, 0.52, x, 3.44, z).p('#d9774c', 0.8, 0.07, 0.44, x, 3.5, z).p(OURO, 0.36, 0.2, 0.26, x, 3.08, z).p('#c9942e', 0.46, 0.06, 0.32, x, 3.03, z).p(OURO, 0.2, 0.1, 0.18, x, 3.28, z).p('#7a4a26', 0.08, 0.06, 0.08, x, 3.38, z); }));

  // presbitério, um degrau baixo que se sobe andando
  c.objeto('degrau-do-altar', 'estrutura', () => c.p('#d8c8aa', 12.5, 0.08, 3.2, 0, 0.03, -6.15).p('#efe6d6', 12.4, 0.02, 3.1, 0, 0.11, -6.15)); tapete(c, 'passadeira', '#a83a48', 1.5, 11.2, 0, 1.6, OURO); tapete(c, 'tapete-do-altar', '#a83a48', 4.2, 2.2, 0, -5.9, OURO, 0.13);
  const CORES = ['#e8415a', '#2f8fd0', '#ffd23f', '#2fae7a', '#8a5fd0', '#ff9a3c']; for (const x of [-3.4, -2.2, 2.2, 3.4]) vitral(c, x, 1.12, P, x < 0 ? CORES : [...CORES].reverse());
  c.objeto('cruz-do-altar', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.24; c.p('#f6e4b4', 1.7, 1.55, 0.03, 0, 1.08, z - 0.03).p(OURO, 1.8, 0.06, 0.05, 0, 1.03, z - 0.02); cruz(c, 0, 1.16, z + 0.05, 1.36, ESCURA); }));
  c.em(0, -6.2, 0, () => altar(c)); c.ponto(0, -7.0, 'trabalhar', 'Celebrar a missa', 0).ponto(1.7, -6.1, 'trabalhar', 'Ajudar no altar', 270); c.em(-2.9, -5.6, 0, () => pulpito(c, MADEIRA)); c.em(4.9, -7.2, 0, () => harmonio(c, MADEIRA));
  c.em(-5.4, -7.3, 0, () => santo(c, '#2f63c9', '#fffdf4')); c.em(2.75, -7.35, 0, () => santo(c, '#7a4a26', '#a9683a')); c.em(-4.4, -7.35, 0, () => c.objeto('arranjo-de-flores', 'detalhe', () => { c.s('#d8c8aa', 0.36, 0.5, 0.36, 0, 0, 0); flores(c, 0, 0, 0.5, ['#ffffff', '#ffd45e', '#ff9da8']); }));
  // coral
  c.em(5.75, -5.5, 3, () => { bancoDeIgreja(c, 1.7, MADEIRA, ESCURA); c.ponto(0, 0.64, 'tocar', 'Cantar no coral', 0, [0, 0.46, 0]); });

  // nave: cinco fileiras de cada lado
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) c.em(k * 2.75, -2.6 + i * 1.5, 2, () => { bancoDeIgreja(c, 3.7, MADEIRA, ESCURA); c.ponto(k * 0.9, 0.7, i % 2 ? 'sentar' : 'rezar', i % 2 ? 'Assistir à missa' : 'Fazer uma oração', 0, [k * 0.9, 0.46, 0]); if (i < 2) c.ponto(k * -0.9, 0.7, 'rezar', 'Rezar baixinho', 0, [k * -0.9, 0.46, 0]); });
  // laterais e entrada
  c.em(-5.9, -3.2, 1, () => confessionario(c, MADEIRA, '#8c2f3a')); c.em(5.95, 0.0, 3, () => velario(c)); c.em(5.6, -3.1, 0, () => piaBatismal(c)); c.ponto(4.9, -3.2, 'esperar', 'Batizar o afilhado', 90);
  c.em(-5.6, 6.6, 1, () => { c.objeto('mesa-de-folhetos', 'mobiliario', () => { c.s(MADEIRA, 1.5, 0.76, 0.6, 0, 0, 0).p('#fffdf4', 1.56, 0.02, 0.66, 0, 0.76, 0); for (let i = 0; i < 4; i++) c.p(['#8fbdd8', '#ffd45e', '#ff9da8', '#a8e0b8'][i], 0.22, 0.05 + (i % 2) * 0.04, 0.3, -0.52 + i * 0.3, 0.78, 0.05); c.p(ESCURA, 0.2, 0.2, 0.2, 0.62, 0.78, -0.08).p('#17181c', 0.1, 0.004, 0.02, 0.62, 0.98, -0.08); }); c.ponto(0, 0.72, 'pegar', 'Pegar o folheto', 180); });
  c.em(4.6, 6.6, 0, () => c.objeto('barraca-da-quermesse', 'mobiliario', () => { c.s(MADEIRA, 2.0, 0.78, 0.7, 0, 0, 0); for (let i = 0; i < 6; i++) c.p(i % 2 ? '#fffdf4' : '#d8352a', 0.34, 0.34, 0.02, -0.83 + i * 0.332, 0.44, 0.36); c.p('#e4c48a', 2.08, 0.05, 0.78, 0, 0.78, 0); for (let i = 0; i < 6; i++) c.p(['#ffd23f', '#d99a45', '#6b3a1e'][i % 3], 0.18, 0.1, 0.18, -0.8 + i * 0.3, 0.83, (i % 2 ? 0.12 : -0.12)); c.disco('#c8362a', 0.15, 0.2, 0.86, 0.83, 0); })); c.ponto(4.6, 5.9, 'atendente', 'Vender bolo da quermesse', 0).ponto(4.0, 7.35, 'comer', 'Comprar bolo de milho', 180);
  for (const x of [-1.75, 1.75]) c.em(x, 7.3, 0, () => piaBentinha(c)); c.ponto(-2.0, 6.5, 'rezar', 'Se benzer na entrada', 90); c.em(-3.2, 7.4, 0, () => vaso(c, '#fffdf4', 1.0));
  return c.modulo({ id: 'igreja', nome: 'Igreja', largura: L, profundidade: P, categoria: 'Cultura e fé', descricao: 'Nave com dez bancos, altar, vitrais, confessionário, harmônio, velas e bolo da quermesse.' });
}
function piaBentinha(c: Caneta): void { c.objeto('pia-de-agua-benta', 'mobiliario', () => c.disco('#d8c8aa', 0.12, 0.66, 0, 0, 0, 2, true).disco('#efe6d6', 0.2, 0.12, 0, 0.66, 0, 3).disco('#8fd0f0', 0.14, 0.01, 0, 0.78, 0, 2)); }
