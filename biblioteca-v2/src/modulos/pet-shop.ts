import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, vao, type Tinta } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, cesto, computador, estante, fileira, maquininha } from '../mobiliario/balcoes.ts';
import { relogio } from '../mobiliario/escritorio.ts';
import { lixeira, sofa, vaso } from '../mobiliario/mesas.ts';
import { aquarios, arranhador, banheiraDePet, cachorro, casinha, cercadinho, gaiola, gato, mesaDeTosa, pote, racao } from '../mobiliario/pet.ts';

const L = 15, P = 12, PORTA = { x: 0.4, largura: 2.0 }, ROXO = '#7a4fd0', ESCURO = '#3a2470', LIMA = '#b8e04a', LARANJA = '#ff8a3c', CREME = '#fff3dc';
export function petShop(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#ffe9c4', faixa: ROXO, moldura: ESCURO, rodape: '#221444' };
  laje(c, L, P, '#fff0d8'); xadrez(c, L, P, '#f6d9a8', 1.2, { x0: -7.3, x1: 2.9, z0: -5.8, z1: 5.8 }); c.objeto('piso-do-banho', 'estrutura', () => c.p('#9fdcec', 4.3, 0.01, 6.4, 5.15, 0.03, -2.6));
  sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P); letreiro(c, 'PATA AMIGA', P, { x: -2.0, y: 2.62, altura: 0.46, fundo: LARANJA, letra: '#ffffff', borda: ESCURO }); nomeNaFachada(c, 'BANHO E TOSA', LIMA, -3.9, P, 0.21); tapete(c, 'capacho', ESCURO, 1.4, 0.6, PORTA.x, 5.2, LARANJA, 0.05);
  c.objeto('pata-na-parede', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.24; for (const x of [2.15, -6.1]) { c.p(LARANJA, 0.4, 0.3, 0.05, x, 1.6, z).p(LARANJA, 0.3, 0.38, 0.05, x, 1.56, z); for (const [a, b] of [[-0.27, 1.92], [-0.1, 2.06], [0.1, 2.06], [0.27, 1.92]]) c.p(LARANJA, 0.13, 0.17, 0.05, x + a, b, z); } }));

  // peixes, pássaros e gatos no fundo
  c.em(-3.4, -5.45, 0, () => aquarios(c, 5, '#2b3a6a')); c.ponto(-4.6, -4.6, 'olhar', 'Ver os peixes', 180).ponto(-2.4, -4.6, 'pegar', 'Escolher um peixe', 180); for (const [i, x] of [-0.2, 0.65, 1.5].entries()) c.em(x, -5.3, 0, () => gaiola(c, ['#e9b44c', '#d8352a', '#2f9fd0'][i], ['#ffd23f', '#5fcf5a', '#ff8ac0'][i])); c.ponto(0.65, -4.4, 'olhar', 'Conversar com o periquito', 180);
  c.em(-6.9, -3.2, 1, () => { arranhador(c, '#e8408a'); c.em(-0.2, -0.06, 0, () => gato(c, '#f4a24a', '#c8702a', 1.06)); }); c.ponto(-6.1, -3.2, 'brincar', 'Brincar com o gato', 270); c.em(-6.6, -1.9, 1, () => gato(c, '#5a5f6a', '#3a3d45', 0.04));

  // cercado de filhotes
  c.em(-4.6, 0.6, 0, () => { cercadinho(c, 3.4, 2.6, ROXO); c.em(-0.9, -0.5, 1, () => cachorro(c, '#e8b06a', '#a9683a', '#d8352a', 0.05)); c.em(0.6, -0.7, 3, () => cachorro(c, '#fffdf4', '#3a3d45', '#2f63c9', 0.05)); c.em(1.1, 0.5, 2, () => cachorro(c, '#8c5a3a', '#5a3420', LIMA, 0.05)); c.objeto('potes', 'detalhe', () => { pote(c, '#d8352a', '#8a5a30', -1.3, 0.8); pote(c, '#2f63c9', '#8fd8f0', -0.95, 0.9); c.p('#e8415a', 0.16, 0.16, 0.16, 0.1, 0.052, -0.2); }); c.ponto(0, 0.6, 'brincar', 'Fazer carinho nos filhotes', 180).ponto(0.0, 1.85, 'olhar', 'Escolher um filhote', 180); });

  // ração, casinhas e brinquedos na frente
  c.em(-5.7, 5.3, 2, () => racao(c, 5, ['#d8352a', '#2f63c9', '#2f9d50', LARANJA])); c.ponto(-5.2, 4.3, 'pegar', 'Carregar a ração', 0); c.em(-3.3, 5.0, 2, () => casinha(c, '#f2c230', '#d8352a')); c.em(-2.1, 5.0, 2, () => casinha(c, '#8fd0f0', '#2f63c9')); c.em(-2.1, 3.9, 2, () => cachorro(c, '#c98a4a', '#8c5a2f', LARANJA, 0.04)); c.ponto(-3.3, 4.0, 'olhar', 'Medir a casinha', 0);
  c.em(-0.4, -0.9, 0, () => { estante(c, 2.2, 1.25, ROXO, '#d8c8ff', 3, (y, n) => { if (n === 1) for (let i = 0; i < 6; i++) c.p(['#e8415a', LIMA, '#2f9fd0'][i % 3], 0.15, 0.15, 0.15, -0.8 + i * 0.32, y, 0.05); else fileira(c, [LARANJA, '#2fb8b0', '#e8408a', '#ffd23f'], 7, 2.0, 0, y, 0.03, 0.27, 0.2); }); }); c.ponto(-0.8, -0.2, 'pegar', 'Pegar um brinquedo', 180); c.em(1.5, -0.9, 0, () => cesto(c, '#c98a4a', ['#fffdf4', '#ffe0b0', '#fffdf4', '#f4c890'])); c.ponto(1.5, -0.15, 'pegar', 'Escolher um ossinho', 180);

  // banho e tosa com meia parede
  divisoria(c, t, 3.6, 2.9, -3.9, true, true); vao(c, t, 2.9, -1.13, 1.5, true); c.em(5.15, 0.6, 0, () => divisoria(c, t, 4.5, 0, 0, false, true));
  c.em(4.3, -5.3, 0, () => banheiraDePet(c, '#2f9fd0', () => cachorro(c, '#f4f1e6', '#d9cfb8', '#e8408a'))); c.em(6.1, -5.3, 0, () => banheiraDePet(c, '#e8408a')); c.ponto(4.3, -4.45, 'limpar', 'Dar banho no totó', 180).ponto(6.1, -4.45, 'limpar', 'Lavar a banheira', 180);
  c.em(4.7, -2.2, 0, () => mesaDeTosa(c, ROXO, () => cachorro(c, '#ffb0cf', '#e8408a', LIMA))); c.ponto(4.7, -1.4, 'trabalhar', 'Tosar o poodle', 180); c.em(6.95, -1.8, 3, () => estante(c, 2.0, 1.3, '#ffffff', '#bfe8f4', 3, (y, n) => { if (n === 0) for (let i = 0; i < 3; i++) c.p(['#fffdf4', '#ff9dba', '#8fd8f0'][i], 0.5, 0.2, 0.24, -0.6 + i * 0.6, y, 0.02); else fileira(c, ['#e8408a', '#2f9fd0', LIMA, '#ffd23f'], 8, 1.8, 0, y, 0.03, 0.24, 0.12); })); c.ponto(6.2, -1.6, 'pegar', 'Pegar o xampu', 90);

  // caixa e espera
  c.em(4.7, 2.5, 0, () => { balcao(c, 2.8, { corpo: ROXO, tampo: CREME, painel: LARANJA, pe: ESCURO }, () => { computador(c, -0.8, 0); maquininha(c, -0.2, 0.15, 0, LIMA); c.p('#8fd0f0', 0.3, 0.26, 0.24, 0.7, 0, 0).p('#fffdf4', 0.32, 0.04, 0.26, 0.7, 0.26, 0).p('#d8a05a', 0.05, 0.05, 0.25, 0.62, 0.08, 0).p('#d8a05a', 0.05, 0.05, 0.25, 0.78, 0.15, 0); }); c.em(1.15, 0, 0, () => gato(c, '#fffdf4', '#c9c2b4', 0.94)); }); c.ponto(4.1, 1.6, 'caixa', 'Cobrar o banho', 0).ponto(5.3, 1.6, 'atendente', 'Marcar a tosa', 0).ponto(4.1, 3.4, 'pagar', 'Pagar o banho', 180).ponto(5.3, 3.4, 'cliente', 'Buscar o totó', 180);
  c.em(4.6, 5.3, 2, () => { sofa(c, 2.0, LARANJA, '#ffb27a', ESCURO); c.ponto(-0.3, 0.74, 'esperar', 'Esperar a tosa', 0, [-0.3, 0.47, 0.1]); }); c.em(3.1, 5.0, 2, () => cachorro(c, '#3a3d45', '#23262c', '#ffd23f', 0.04)); c.em(6.7, 5.3, 0, () => vaso(c, ROXO, 1.1)); c.em(1.95, 5.4, 0, () => lixeira(c, LIMA)); relogio(c, 5.2, 1.75, P, ROXO);
  return c.modulo({ id: 'pet-shop', nome: 'Pet shop', largura: L, profundidade: P, categoria: 'Comércio', descricao: 'Aquários, filhotes no cercado, pássaros, ração, casinhas e sala de banho e tosa.' });
}
