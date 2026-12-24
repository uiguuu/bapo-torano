import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, toldo, type Tinta } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, freezer, geladeira, maquininha, registradora } from '../mobiliario/balcoes.ts';
import { lousa } from '../mobiliario/cozinha.ts';
import { mesaRedonda } from '../mobiliario/festa.ts';
import { banqueta, cadeira, lixeira, sofa, vaso } from '../mobiliario/mesas.ts';
import { casquinhaGigante, casquinhas, coberturas, maquinaDeExpresso, mesinhaComGuardaSol, milkShake, picoleDeParede, taca, vitrineDeSorvete } from '../mobiliario/sorvete.ts';

const L = 14, P = 11, PORTA = { x: 0.6, largura: 2.2 }, ROSA = '#ff7fb0', MENTA = '#7fe0c4', CHOCO = '#5a2f1e', CREME = '#fff6e0', CEREJA = '#d8203a', AZUL = '#5ac8f0';
const SABORES = ['#ff9dba', '#6b3a1e', '#fff3c4', '#8fe0b0', '#7a3a9a', '#ffb04a', '#5ac8f0', '#d8203a', '#c98a4a', '#f4f1e6', '#b8e04a', '#e8408a', '#3f2416', '#ffd23f'];
export function sorveteria(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: CREME, faixa: ROSA, moldura: CHOCO, rodape: '#3a1c12' };
  laje(c, L, P, '#fffaf0'); xadrez(c, L, P, MENTA, 0.95); sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, CHOCO, PORTA, P); letreiro(c, 'GELADINHO', P, { x: -1.6, y: 2.66, altura: 0.5, fundo: ROSA, letra: '#ffffff', borda: CHOCO }); nomeNaFachada(c, 'DUAS BOLAS', CREME, -3.6, P, 0.22); tapete(c, 'capacho', CHOCO, 1.5, 0.6, PORTA.x, 4.75, ROSA, 0.05);
  toldo(c, 5.6, -2.4, 2.36, P, '#ffffff', ROSA); picoleDeParede(c, '#ff9dba', CHOCO, 2.35, 1.35, P); picoleDeParede(c, '#ffd23f', '#e8743a', 3.15, 1.5, P); picoleDeParede(c, '#8fe0b0', '#2f8f63', 3.95, 1.35, P); lousa(c, 1.7, 0.95, -5.6, 1.2, P, ['#fffdf4', '#ff9dba', '#7fe0c4']);

  // balcão de sorvete e bancada de trás
  c.em(-2.6, -2.5, 0, () => vitrineDeSorvete(c, 5.0, '#ffffff', ROSA, SABORES)); c.ponto(-4.2, -3.4, 'atendente', 'Montar a casquinha', 0).ponto(-1.6, -3.4, 'atendente', 'Servir duas bolas', 0).ponto(-4.0, -1.55, 'cliente', 'Provar um sabor', 180).ponto(-2.5, -1.55, 'olhar', 'Escolher o sabor', 180).ponto(-1.0, -1.55, 'fila', 'Esperar na fila', 180);
  c.em(-2.9, -5.05, 0, () => balcao(c, 3.0, { corpo: MENTA, tampo: '#ffffff', painel: '#a8f0dc', pe: CHOCO, prof: 0.5, nome: 'bancada' }, () => { casquinhas(c, 6, -1.0, 0); milkShake(c, '#ff9dba', -0.25, 0); milkShake(c, '#6b3a1e', -0.05, 0.05); coberturas(c, [CEREJA, '#ffd23f', CHOCO, AZUL, '#8fe0b0'], 0.85, 0); })); c.ponto(-3.5, -4.25, 'cozinhar', 'Bater o milk-shake', 180); c.em(-0.75, -5.05, 0, () => maquinaDeExpresso(c, ROSA)); c.ponto(-0.75, -4.2, 'trabalhar', 'Tirar o sorvete expresso', 180); c.em(-6.3, -3.1, 1, () => geladeira(c, AZUL, '#ffffff', 2, ['#ff9dba', '#8fe0b0', '#ffd23f', '#7a3a9a', '#fffdf4']));
  c.em(0.95, -2.5, 0, () => balcao(c, 1.5, { corpo: ROSA, tampo: '#ffffff', painel: '#ffa8ca', pe: CHOCO }, () => { registradora(c, 0.3, 0, 0, CHOCO); maquininha(c, -0.1, 0.15, 0, MENTA); taca(c, '#ff9dba', '#6b3a1e', -0.5, 0); })); c.ponto(0.95, -3.3, 'caixa', 'Cobrar o sorvete', 0).ponto(0.95, -1.55, 'pagar', 'Pagar o sorvete', 180);

  // canto do açaí e picolés
  tapete(c, 'canto-do-acai', '#c9a0e8', 3.8, 2.9, 4.9, -3.9, '#5a2a7a'); c.em(4.7, -4.95, 0, () => balcao(c, 3.2, { corpo: '#5a2a7a', tampo: '#ffffff', painel: '#7a3a9a', pe: '#2a1240', prof: 0.55, nome: 'balcao-de-acai' }, () => { for (let i = 0; i < 3; i++) c.disco('#fffdf4', 0.13, 0.08, -1.2 + i * 0.36, 0, 0.05).disco('#4a1f5e', 0.115, 0.04, -1.2 + i * 0.36, 0.07, 0.05).p('#ffd23f', 0.07, 0.03, 0.1, -1.23 + i * 0.36, 0.11, 0.05).p(CEREJA, 0.06, 0.03, 0.06, -1.15 + i * 0.36, 0.11, 0.04); coberturas(c, ['#ffd23f', '#c98a4a', CEREJA, '#8fe0b0', '#fffdf4', '#6b3a1e'], 0.65, 0); })); c.ponto(4.1, -4.1, 'pegar', 'Montar o açaí', 180).ponto(5.4, -4.1, 'pegar', 'Exagerar na cobertura', 180); c.em(6.4, -2.0, 3, () => freezer(c, 1.7, '#ffffff', CEREJA, SABORES)); c.ponto(5.5, -2.0, 'pegar', 'Escolher um picolé', 90);

  // mesinhas
  c.em(-4.6, 1.2, 0, () => mesaRedonda(c, '#ffffff', ROSA, MENTA, () => { taca(c, '#ff9dba', '#fff3c4', -0.15, 0.1); taca(c, '#6b3a1e', '#8fe0b0', 0.2, -0.12); }, [0, 1, 2, 3], 'Tomar sundae')); c.em(-1.6, 1.3, 0, () => mesaRedonda(c, '#ffffff', MENTA, ROSA, () => { milkShake(c, '#ff9dba', 0.1, 0.1); taca(c, '#7a3a9a', '#ffb04a', -0.16, -0.08); }, [0, 1, 3], 'Dividir a taça'));
  c.em(4.4, 1.1, 0, () => mesinhaComGuardaSol(c, ROSA, '#ffffff', MENTA, (q) => cadeira(c, q), () => { taca(c, '#5ac8f0', '#ff9dba', 0, 0.2); }));
  c.em(-5.0, 4.75, 2, () => { sofa(c, 2.4, CHOCO, ROSA, '#2a120a'); c.ponto(-0.5, 0.75, 'sentar', 'Descansar da caminhada', 0, [-0.5, 0.47, 0.1]); }); c.em(-2.4, 4.45, 0, () => casquinhaGigante(c, [ROSA, CREME])); c.ponto(-1.7, 3.7, 'olhar', 'Tirar foto com a casquinha', 315);
  c.em(4.3, 4.75, 0, () => { balcao(c, 3.4, { corpo: MENTA, tampo: '#ffffff', painel: '#ffffff', pe: CHOCO, prof: 0.36, nome: 'balcao-da-janela' }, () => { milkShake(c, '#fff3c4', -1.0, 0); taca(c, '#d8203a', '#fff3c4', 0.2, 0); }); for (const [i, x] of [-1.2, -0.4, 0.4, 1.2].entries()) { c.em(x, -0.62, 0, () => banqueta(c, i % 2 ? ROSA : CEREJA)); if (i % 2 === 0) c.ponto(x, -1.15, 'comer', 'Tomar sorvete na janela', 0, [x, 0.7, -0.62]); } });
  c.em(2.3, 4.7, 0, () => vaso(c, ROSA, 1.1)); c.em(-1.2, 4.9, 0, () => lixeira(c, MENTA)); c.em(6.45, 2.6, 0, () => vaso(c, CHOCO, 1.2));
  return c.modulo({ id: 'sorveteria', nome: 'Sorveteria', largura: L, profundidade: P, categoria: 'Comida', descricao: 'Vitrine de sabores, casquinha gigante, açaí com cobertura, picolés e mesinhas.' });
}
