import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { escrever } from '../estrutura/letras.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, vao, type Tinta } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador, freezer, registradora, vitrineBaixa } from '../mobiliario/balcoes.ts';
import { fliperama } from '../mobiliario/bar.ts';
import { baldeDePipoca, cartaz, cortina, pipoqueira, poltronas, projetor, refrigerante, telaDeCinema } from '../mobiliario/cinema.ts';
import { cordaDeFila } from '../mobiliario/diversos.ts';
import { lixeira, sofa, vaso } from '../mobiliario/mesas.ts';

const L = 16, P = 14, PORTA = { x: 0, largura: 2.4 }, VINHO = '#8c1f3f', NOITE = '#3a1430', OURO = '#ffcf4a';
export function cinema(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#e8b07a', faixa: VINHO, moldura: NOITE, rodape: '#1f0a1a' };
  laje(c, L, P, '#5a2440'); c.objeto('piso-da-bilheteria', 'estrutura', () => c.p('#f0d6a8', 15.6, 0.01, 4.95, 0, 0.03, 4.3)); c.em(0, 0, 0, () => xadrez(c, L, P, '#c8455a', 0.82, { x0: -7.8, x1: 7.8, z0: 1.9, z1: 6.8 }), 0.01);
  sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, NOITE, PORTA, P);
  letreiro(c, 'CINE BAPO', P, { x: 0, y: 2.62, altura: 0.5, fundo: '#d8352a', letra: '#fff6d8', borda: OURO }); nomeNaFachada(c, 'HOJE: O TRANCO 3', OURO, -4.4, P, 0.17);
  c.objeto('luzes-do-letreiro', 'detalhe', () => c.naParede('fundo', () => { for (let i = 0; i < 14; i++) c.p(i % 2 ? '#fff6d8' : '#ffd23f', 0.09, 0.09, 0.05, -2.0 + i * 0.308, 3.39, -P / 2 + 0.31); }));

  // sala escura
  telaDeCinema(c, 8.6, 1.86, 0, 0.66, P); for (const k of [-1, 1]) cortina(c, 1.3, 2.05, k * 5.05, 0.52, P, '#d8353f', '#a81f30'); c.objeto('palco-da-tela', 'estrutura', () => c.s('#2a1024', 11.6, 0.3, 0.5, 0, 0, -6.5).p(OURO, 11.62, 0.05, 0.03, 0, 0.24, -6.245));
  for (const k of [-1, 1]) { c.em(k * 6.7, -6.2, 0, () => c.objeto('caixa-de-som', 'mobiliario', () => { c.s('#23262f', 0.7, 1.3, 0.5, 0, 0, 0); for (const y of [0.34, 0.9]) c.roda('#4a4f5a', 0.23, 0.03, 0, y, 0.265, 'z', 3).roda('#17181c', 0.15, 0.03, 0, y, 0.28, 'z', 3); })); }
  tapete(c, 'passadeira-do-meio', '#c8303a', 1.5, 6.2, 0, -1.7, OURO); tapete(c, 'luz-do-corredor', '#ffd23f', 0.06, 5.6, -0.9, -1.8); tapete(c, 'luz-do-corredor', '#ffd23f', 0.06, 5.6, 0.9, -1.8);
  for (let f = 0; f < 4; f++) for (const k of [-1, 1]) c.em(k * 3.95, -4.1 + f * 1.45, 2, () => poltronas(c, 8, f === 3 ? '#e8a23a' : '#d8353f', f === 3 ? '#c9832a' : '#a81f30'));
  c.em(0, 0.35, 2, () => projetor(c));
  // parede baixa entre a sala e a bilheteria
  divisoria(c, t, 4.6, -5.5, 1.75); divisoria(c, t, 1.4, -0.0, 1.75); divisoria(c, t, 4.6, 5.5, 1.75); vao(c, t, -1.95, 1.75, 1.9 - 0.24); vao(c, t, 1.95, 1.75, 1.9 - 0.24);
  // cartazes
  for (const [i, x] of [-7.2, -6.3, 6.3, 7.2].entries()) c.em(x, 2.15, 0, () => cartaz(c, i)); c.ponto(6.75, 2.75, 'olhar', 'Ver os cartazes', 180);

  // bombonière
  c.em(-4.6, 3.35, 0, () => { balcao(c, 2.6, { corpo: '#d8352a', tampo: '#fff3d0', painel: '#f0564a', pe: NOITE }, () => { registradora(c, 0.9, 0, 0, NOITE); for (let i = 0; i < 4; i++) baldeDePipoca(c, -1.05 + i * 0.24, i % 2 ? 0.1 : -0.06); for (let i = 0; i < 3; i++) refrigerante(c, 0.1 + i * 0.16, 0.08, 0, ['#2f63c9', '#d8352a', '#2f9d50'][i]); }); }); c.em(-7.1, 3.9, 1, () => vitrineBaixa(c, 1.8, '#fff3d0', '#d8352a', (_, y, z) => { for (let i = 0; i < 6; i++) c.p(['#7c4fb0', '#ffd23f', '#e8415a', '#2fb8b0', '#6b3a1e', '#ff8a3c'][(i + Math.round(y * 5)) % 6], 0.2, 0.09, 0.24, -0.68 + i * 0.27, y, z); })); c.ponto(-6.2, 3.9, 'pegar', 'Escolher uma bala', 270);
  c.em(-2.85, 2.55, 0, () => pipoqueira(c)); c.ponto(-5.3, 2.6, 'atendente', 'Encher o balde de pipoca', 0).ponto(-4.1, 2.6, 'caixa', 'Cobrar a pipoca', 0).ponto(-5.0, 4.15, 'cliente', 'Comprar pipoca', 180).ponto(-3.9, 4.2, 'fila', 'Esperar na fila', 180);
  c.em(-5.6, 6.35, 2, () => { sofa(c, 2.2, '#7c2f6a', '#a84f92', NOITE); c.ponto(0, 0.75, 'esperar', 'Esperar a sessão', 0, [0, 0.47, 0.1]); });
  // bilheteria
  c.em(4.4, 3.5, 0, () => { balcao(c, 2.4, { corpo: NOITE, tampo: OURO, painel: '#6a2a58', pe: '#1f0a1a' }, () => { computador(c, -0.6, 0); computador(c, 0.6, 0); for (const x of [-0.2, 0.2]) c.p('#fff3d0', 0.16, 0.04, 0.08, x, 0, 0.18).p('#d8352a', 0.05, 0.046, 0.09, x, 0, 0.18); }); c.objeto('placa-da-bilheteria', 'estrutura', () => { for (const k of [-1, 1]) c.p(OURO, 0.05, 0.5, 0.05, k * 1.1, 0.94, 0.1); c.p('#d8352a', 2.3, 0.3, 0.06, 0, 1.42, 0.1); escrever(c, 'INGRESSOS', '#fff6d8', 0.15, 0, 1.49, 0.135, 0.015); }); });
  c.ponto(3.8, 2.75, 'atendente', 'Vender ingresso', 0).ponto(5.0, 2.75, 'atendente', 'Vender ingresso', 0).ponto(3.8, 4.35, 'pagar', 'Comprar ingresso', 180).ponto(5.0, 4.35, 'pagar', 'Comprar ingresso', 180).ponto(3.8, 5.6, 'fila', 'Esperar na fila', 180); c.em(3.0, 5.0, 1, () => cordaDeFila(c, 1.5, '#d8352a')); c.em(5.75, 5.0, 1, () => cordaDeFila(c, 1.5, '#d8352a'));
  c.em(7.35, 4.2, 3, () => fliperama(c, '#5b3fb0', '#e8415a', '#1f3f8f')); c.em(7.35, 5.3, 3, () => fliperama(c, '#1f8f8a', OURO, '#3a1f6a')); c.em(1.9, 6.4, 0, () => lixeira(c, '#d8352a')); c.em(-2.1, 6.4, 0, () => vaso(c, OURO, 1.1)); c.em(-7.2, 5.5, 1, () => freezer(c, 1.1, '#fff3d0', '#e8415a', ['#f08ab0', '#6b3a1e', '#fff3c4', '#7fd0a0']));
  c.ponto(0, 3.3, 'vigiar', 'Rasgar o ingresso', 0);
  return c.modulo({ id: 'cinema', nome: 'Cinema', largura: L, profundidade: P, categoria: 'Lazer', descricao: 'Sala com 64 poltronas, tela e projetor, pipoca, bilheteria, cartazes e fliperama.' });
}
