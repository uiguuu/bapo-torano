import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, tabuas, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador } from '../mobiliario/balcoes.ts';
import { cafeteira, paes } from '../mobiliario/padaria.ts';
import { refresqueira } from '../mobiliario/cozinha.ts';
import { abajur, telefone } from '../mobiliario/escritorio.ts';
import { conjunto, prato, sofa, vaso, xicara } from '../mobiliario/mesas.ts';
import { boia, espreguicadeira, guardaSol, piscina } from '../mobiliario/piscina.ts';
import { cama, carrinhoDeMalas, chuveiro, comoda, criadoMudo, guardaRoupa, mala, painelDeChaves, privada, tv } from '../mobiliario/quarto.ts';
import { pia } from '../mobiliario/saude.ts';
import { quadro } from '../estrutura/paredes.ts';

const L = 19, P = 14, PORTA = { x: -2.6, largura: 2.0 }, CORAL = '#e8704a', ESCURO = '#17505a', TURQUESA = '#2f9fa0', MADEIRA = '#a9683a';
export function hotel(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#fbe3c0', faixa: TURQUESA, moldura: ESCURO, rodape: '#0d3239' };
  laje(c, L, P, '#e9d3a8'); xadrez(c, L, P, '#d8b27c', 0.92, { x0: -9.3, x1: 2.6, z0: -1.4, z1: 6.8 }); tabuas(c, L, P, ['#b87a4a', '#c48856'], 0.45, { x0: -9.3, x1: 4.2, z0: -6.8, z1: -1.6 });
  sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'HOTEL MIRANTE', P, { x: -1.4, y: 2.42, altura: 0.46, fundo: ESCURO, letra: '#ffd45e', borda: CORAL }); nomeNaFachada(c, 'HOTEL', '#fff3d0', -6.6, P, 0.22);

  // três quartos no fundo
  divisoria(c, t, 5.0, -4.6, -4.2, true); divisoria(c, t, 5.0, 0.4, -4.2, true); for (const [x, w] of [[-7.7, 3.2], [-2.9, 3.2], [2.0, 3.0]]) divisoria(c, t, w, x, -1.65);
  // quarto 1: casal
  c.em(-7.4, -5.75, 0, () => cama(c, 1.6, MADEIRA, CORAL, '#ffd45e')); for (const x of [-8.65, -6.15]) c.em(x, -6.5, 0, () => criadoMudo(c, MADEIRA, () => abajur(c, 0, 0))); quadro(c, 1.2, 0.6, -7.4, 1.35, P, MADEIRA, '#8fd0e8', (z) => c.p('#2f9d50', 1.1, 0.16, 0.012, -7.4, 1.4, z).p('#ffd45e', 0.16, 0.16, 0.012, -7.1, 1.7, z)); c.em(-9.0, -3.2, 1, () => comoda(c, 1.3, MADEIRA, '#e4b478', () => tv(c, 0.9))); c.em(-5.0, -5.4, 3, () => guardaRoupa(c, 1.5, MADEIRA, '#e4b478', 1.4));
  // quarto 2: duas camas
  c.em(-3.6, -5.75, 0, () => cama(c, 0.95, '#8c4f2b', TURQUESA, '#fffdf4')); c.em(-1.55, -5.75, 0, () => cama(c, 0.95, '#8c4f2b', '#ffc24a', '#fffdf4')); c.em(-2.55, -6.5, 0, () => criadoMudo(c, '#8c4f2b', () => abajur(c, 0, 0, 0, '#ff9da8'))); c.em(0.0, -5.6, 3, () => guardaRoupa(c, 1.3, '#8c4f2b', '#d9a35c', 1.4)); quadro(c, 0.8, 0.8, -2.55, 1.25, P, '#8c4f2b', '#ffd9a0', (z) => c.p(CORAL, 0.3, 0.3, 0.012, -2.55, 1.5, z)); c.objeto('mala', 'detalhe', () => mala(c, '#7c4fb0', -4.15, -3.0));
  // suíte com banheiro
  c.em(2.2, -5.75, 0, () => cama(c, 1.7, '#6b3a22', '#7c4fb0', '#ffd45e', -1)); for (const x of [0.85, 3.45]) c.em(x, -6.5, 0, () => criadoMudo(c, '#6b3a22', () => abajur(c, 0, 0, 0, '#fffdf4', '#e9b44c'))); divisoria(c, t, 3.0, 4.2, -5.2, true); c.objeto('piso-do-banheiro', 'estrutura', () => c.p('#dff0ef', 4.9, 0.012, 5.0, 6.85, 0.03, -4.3)); quadro(c, 1.4, 0.7, 2.2, 1.3, P, '#e9b44c', '#fff3d0', (z) => c.p('#e8415a', 0.24, 0.24, 0.012, 1.9, 1.55, z).p('#7c4fb0', 0.24, 0.24, 0.012, 2.4, 1.6, z).p('#2f9d50', 0.9, 0.06, 0.012, 2.2, 1.45, z));
  c.em(5.0, -6.3, 0, () => chuveiro(c, '#7fd0c8')); c.em(6.4, -6.4, 0, () => privada(c)); c.em(8.1, -6.35, 0, () => pia(c, 1.4, MADEIRA)); c.ponto(8.1, -5.6, 'banheiro', 'Escovar os dentes', 180).ponto(5.05, -5.35, 'banheiro', 'Tomar banho', 180); divisoria(c, t, 5.1, 6.75, -1.65, false, true);
  c.em(8.5, -3.4, 3, () => c.objeto('banheira', 'mobiliario', () => { c.s('#ffffff', 2.0, 0.5, 0.95, 0, 0.06, 0).p('#e9b44c', 1.8, 0.06, 0.8, 0, 0, 0).p('#8fd8ee', 1.74, 0.012, 0.7, 0, 0.56, 0).p('#c3cad0', 0.05, 0.24, 0.05, -0.86, 0.56, 0).p('#c3cad0', 0.2, 0.04, 0.05, -0.78, 0.78, 0); for (let i = 0; i < 6; i++) c.p('#ffffff', 0.24, 0.07 + (i % 3) * 0.03, 0.22, 0.05 + (i % 3) * 0.26, 0.572, i < 3 ? -0.16 : 0.14); })); c.ponto(7.6, -3.0, 'banheiro', 'Encher a banheira', 90);

  // recepção e saguão
  painelDeChaves(c, 9, 2, -7.6, 0.28, 2 * 1.75, false); c.em(-7.2, 0.35, 0, () => { balcao(c, 3.4, { corpo: MADEIRA, tampo: '#efe6d6', painel: '#c98248', pe: '#3a2216' }, () => { computador(c, -0.8, 0); telefone(c, 0.9, 0.02, 0, '#2b2f38'); c.disco('#e9b44c', 0.07, 0.05, 0.1, 0, 0.16).p('#e9b44c', 0.03, 0.03, 0.03, 0.1, 0.05, 0.16).p('#8c2f3a', 0.36, 0.04, 0.26, 0.45, 0, 0.05).p('#fffdf4', 0.32, 0.012, 0.22, 0.45, 0.04, 0.05); }); });
  c.ponto(-8.0, -0.5, 'atendente', 'Entregar a chave', 0).ponto(-6.6, -0.5, 'atendente', 'Fazer a reserva', 0).ponto(-8.0, 1.15, 'cliente', 'Pedir um quarto', 180).ponto(-6.4, 1.15, 'pagar', 'Fechar a conta', 180);
  c.em(-4.2, 1.7, 1, () => carrinhoDeMalas(c)); c.ponto(-4.2, 0.6, 'trabalhar', 'Levar as malas', 0);
  tapete(c, 'tapete-do-saguao', CORAL, 4.6, 2.9, -6.6, 4.35, '#ffd45e'); c.em(-8.7, 4.3, 1, () => { sofa(c, 2.3, TURQUESA, '#5fc4c0'); c.ponto(-0.4, 0.75, 'esperar', 'Esperar o táxi', 0, [-0.4, 0.47, 0.1]); }); c.em(-6.6, 6.35, 2, () => { sofa(c, 2.3, TURQUESA, '#5fc4c0'); c.ponto(0.4, 0.78, 'sentar', 'Ler o jornal', 0, [0.4, 0.47, 0.1]); }); c.em(-6.5, 4.1, 0, () => c.objeto('mesa-de-centro', 'mobiliario', () => { c.s('#6b3a22', 1.1, 0.34, 0.7, 0, 0, 0).p('#e4b478', 1.2, 0.05, 0.8, 0, 0.34, 0).p('#fffdf4', 0.3, 0.02, 0.22, -0.25, 0.39, 0.05); xicara(c, 0.25, 0.1, 0.39); }));
  c.em(-8.9, 6.4, 0, () => vaso(c, CORAL, 1.2)); c.em(-4.4, 6.4, 0, () => vaso(c, CORAL, 1.2)); c.em(-9.0, 2.3, 0, () => vaso(c, '#fffdf4', 1.1)); tapete(c, 'capacho', ESCURO, 1.6, 0.7, PORTA.x, 6.2, '#ffd45e', 0.05);
  // café da manhã
  c.em(1.2, -0.95, 0, () => balcao(c, 2.8, { corpo: '#fffdf4', tampo: CORAL, painel: '#ffe3cc', pe: ESCURO }, () => { cafeteira(c, -0.95, 0); refresqueira(c, ['#f08a2a', '#e8415a'], -0.25, 0); paes(c, 5, 1.0, 0, 0.1); c.p('#ffd23f', 0.3, 0.08, 0.2, 1.15, 0, 0.1); })); c.ponto(0.6, -0.1, 'pegar', 'Pegar o café da manhã', 180).ponto(1.8, -0.1, 'pegar', 'Pegar pão de queijo', 180);
  for (const [i, z] of [1.9, 4.6].entries()) c.em(1.1, z, 0, () => conjunto(c, { mesa: MADEIRA, toalha: '#fffdf4', cadeira: i ? CORAL : TURQUESA, lados: i ? [0, 1, 2] : [0, 1, 3], uso: 'comer', nome: 'Tomar café da manhã' }, () => { prato(c, '#d99a45', -0.2, 0.12); xicara(c, 0.18, -0.1); }));

  // piscina ao lado
  c.objeto('deque-da-piscina', 'estrutura', () => c.p('#efe0bd', 6.3, 0.012, 8.2, 6.1, 0.03, 2.65)); divisoria(c, t, 3.4, 2.85, 4.95, true); divisoria(c, t, 1.4, 2.85, -0.85, true); c.em(6.2, 1.35, 0, () => piscina(c, 5.0, 3.6)); boia(c, '#e8415a', 5.2, 0.9); boia(c, '#ffd23f', 7.2, 1.9);
  for (const [i, x] of [4.5, 6.2, 7.9].entries()) c.em(x, 5.1, 2, () => espreguicadeira(c, [CORAL, '#ffd45e', TURQUESA][i])); for (const x of [5.35 + 0.0]) c.em(x, 6.0, 0, () => guardaSol(c, CORAL, '#fffdf4')); c.em(9.0, 6.4, 0, () => vaso(c, '#c4673a', 1.3)); c.ponto(3.35, 1.5, 'olhar', 'Molhar o pé', 90);
  return c.modulo({ id: 'hotel', nome: 'Hotel', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Recepção com chaves, três quartos, um deles com banheira, café da manhã e piscina.' });
}
