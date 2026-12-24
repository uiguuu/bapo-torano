import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala, toldo } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, cesto, estante, freezer, geladeira, maquininha, registradora, vitrineBaixa } from '../mobiliario/balcoes.ts';
import { banqueta, conjunto, lixeira, prato, vaso, xicara } from '../mobiliario/mesas.ts';
import { boleira, cafeteira, doces, fornoDePao, paes, salgados } from '../mobiliario/padaria.ts';

const L = 12, P = 9, PORTA = { x: -2.2, largura: 1.8 };
export function padaria(): Modulo {
  const c = new Caneta(), madeira = '#8c4f2b', creme = '#fff3d4';
  laje(c, L, P, '#fbeccb'); xadrez(c, L, P, '#edb75c', 0.83);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: '#f8dca4', faixa: '#c8523a', moldura: madeira, rodape: '#6b3a22' } });
  folhasAbertas(c, madeira, PORTA, P); letreiro(c, 'PÃO DA HORA', P, { x: -0.6, y: 2.42, fundo: '#c8362a', letra: creme, borda: '#ffd45e' }); nomeNaFachada(c, 'PADARIA', creme, 2.6, P);
  tapete(c, 'capacho', '#7a3b22', 1.4, 0.7, PORTA.x, 3.75, '#e9b44c');

  c.em(-4.72, -3.85, 0, () => fornoDePao(c));
  for (const x of [-2.55, -0.15]) c.em(x, -4.09, 0, () => estante(c, 2.25, 1.62, madeira, '#a9683a', 4, (y, n) => paes(c, n === 0 ? 12 : 6, 2.0, y, 0.04, n === 0)));
  toldo(c, 4.7, -1.35, 2.02, P, '#c8362a', creme, 0.34);
  c.em(2.75, -3.9, 0, () => freezer(c, 1.5, '#f4f7f7', '#e8415a', ['#f08ab0', '#6b3a1e', '#fff3c4', '#7fd0a0', '#f08a2a']));
  c.em(4.72, -3.95, 0, () => geladeira(c, '#2f8f63', creme, 2, ['#d8352a', '#f08a2a', '#3f7fd0', '#fffdf4', '#2f7a4a', '#5b3216']));
  quadro(c, 1.3, 0.8, 2.75, 1.35, P, madeira, '#26332c', (z) => { for (let i = 0; i < 4; i++) c.p(i ? '#fff3d4' : '#ffd45e', i ? 0.55 : 0.8, i ? 0.045 : 0.08, 0.012, i ? 2.55 : 2.75, 1.95 - i * 0.14, z).p('#ffd45e', i ? 0.2 : 0.001, 0.045, 0.012, 3.15, 1.95 - i * 0.14, z); });

  c.em(-4.63, -1.95, 0, () => vitrineBaixa(c, 2.2, '#f4e3c4', madeira, (n, y, z) => (n ? doces(c, 2.0, y, z, 0.22) : salgados(c, 2.0, y, z, 0.24))));
  c.em(-2.38, -1.95, 0, () => vitrineBaixa(c, 2.2, '#f4e3c4', madeira, (n, y, z) => (n ? paes(c, 7, 2.0, y, z) : doces(c, 2.0, y, z, 0.24))));
  c.em(-0.2, -1.95, 0, () => balcao(c, 2.0, { corpo: madeira, tampo: '#efe6d6', painel: '#b06a3a' }, () => { cafeteira(c, -0.6, -0.06); registradora(c, 0.62, -0.05); maquininha(c, 0.3, 0.18); boleira(c, '#8a4a2a', '#5b2c16', 0.06, -0.08); }));

  const serve = () => { xicara(c, -0.2, 0.18); xicara(c, 0.22, -0.16); prato(c, '#d98a34', 0.2, 0.2); };
  c.em(3.95, -0.95, 0, () => conjunto(c, { mesa: '#fff3d4', toalha: '#c8523a', cadeira: madeira }, serve));
  c.em(4.15, 2.3, 0, () => conjunto(c, { mesa: '#fff3d4', toalha: '#2f8f63', cadeira: madeira }, () => { prato(c, '#e4b060', -0.2, 0.2); xicara(c, 0.2, 0.2); }));
  c.em(1.15, 1.75, 0, () => conjunto(c, { mesa: '#fff3d4', toalha: '#e9b44c', cadeira: madeira }, serve));
  c.em(-4.62, 3.95, 0, () => c.objeto('balcao-de-janela', 'mobiliario', () => { c.s(madeira, 2.1, 0.06, 0.38, 0, 0.88, 0); for (const x of [-0.9, 0.9]) c.p('#6b3a22', 0.07, 0.88, 0.3, x, 0, 0); xicara(c, -0.5, 0, 0.94); prato(c, '#d99a45', 0.4, 0, 0.94); }));
  for (const x of [-5.12, -4.12]) c.em(x, 3.4, 0, () => { banqueta(c, '#c8362a'); c.ponto(0, -0.62, 'sentar', 'Sentar na janela', 0, [0, 0.7, 0]); });
  for (const [i, z] of [[0, 0.1], [1, 0.95]] as const) c.em(-5.5, z, 1, () => cesto(c, i ? '#b8793f' : '#c98a4a', ['#d99a45', '#c98234', '#e4b060']));
  c.em(5.35, 3.85, 0, () => vaso(c, '#c4673a', 1.05)); c.em(1.15, -3.95, 0, () => lixeira(c, '#2f8f63'));

  c.ponto(-3.9, -2.8, 'atendente', 'Atender na vitrine', 0).ponto(0.35, -2.72, 'caixa', 'Ficar no caixa', 0).ponto(-4.75, -3.02, 'trabalhar', 'Tirar pão do forno', 180);
  c.ponto(-4.6, -1.1, 'cliente', 'Escolher salgado', 180).ponto(-2.4, -1.1, 'cliente', 'Escolher doce', 180).ponto(0.4, -1.1, 'pagar', 'Pagar', 180).ponto(0.4, -0.3, 'fila', 'Esperar na fila', 180).ponto(4.7, -3.1, 'pegar', 'Pegar bebida', 180).ponto(2.7, -3.1, 'pegar', 'Pegar sorvete', 180).ponto(-4.75, 0.5, 'pegar', 'Pegar pão no cesto', 270);
  return c.modulo({ id: 'padaria', nome: 'Padaria', largura: L, profundidade: P, categoria: 'Comida', descricao: 'Forno aceso, pães na estante, vitrine de salgados e café no balcão.' });
}
