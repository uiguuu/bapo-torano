import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { escrever } from '../estrutura/letras.ts';
import { letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, maquininha } from '../mobiliario/balcoes.ts';
import { cadeiraDeEscritorio } from '../mobiliario/escritorio.ts';
import { banco, cadeira, lixeira } from '../mobiliario/mesas.ts';
import { arbusto, bicicletaDeRua, cancela, carrinhoDeChurros, totemDeTicket } from '../mobiliario/praca.ts';
import { cone } from '../mobiliario/posto.ts';
import { painelDeChaves } from '../mobiliario/quarto.ts';
import { hidrante } from '../mobiliario/seguranca.ts';
import { carro, moto } from '../mobiliario/veiculos.ts';

const L = 20, P = 15, ENTRADA = { x: -6.4, largura: 3.6 }, SAIDA = { x: 6.4, largura: 3.6 }, PE = { x: 0, largura: 1.6 }, AZUL = '#2f63c9', ESCURO = '#23304f', AMARELO = '#ffd23f', BRANCO = '#f7f5ec';
export function estacionamento(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#d9dce4', faixa: AZUL, moldura: AMARELO, rodape: ESCURO };
  laje(c, L, P, '#6f747c'); placas(c, L, P, '#646971', 2.5); sala(c, { L, P, portas: [ENTRADA, PE, SAIDA], tinta: t, vitrine: false });
  letreiro(c, 'ESTACIONE AQUI', P, { x: -1.4, y: 2.42, altura: 0.46, fundo: AZUL, letra: BRANCO, borda: AMARELO }); nomeNaFachada(c, 'E', AMARELO, -2.9, P, 0.26); nomeNaFachada(c, 'E', AMARELO, 2.9, P, 0.26);
  c.objeto('placa-de-estacionar', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.26; c.roda('#d8352a', 0.56, 0.05, 7.6, 2.35, z, 'z', 5).roda(BRANCO, 0.45, 0.05, 7.6, 2.35, z + 0.01, 'z', 5); escrever(c, 'E', '#17181c', 0.5, 7.6, 2.1, z + 0.045, 0.02); }));

  // sete vagas no fundo com número na parede
  const carros = [{ cor: '#d8432f', escura: '#8f2a1f' }, { cor: '#3f7fd0', escura: '#254f8a' }, null, { cor: '#f4f1e6', escura: '#b9b3a4', bagageiro: true }, { cor: '#2f8f63', escura: '#1a5a3c' }, null, { cor: '#f2c230', escura: '#a8801a', taxi: true }];
  c.objeto('faixas-das-vagas', 'detalhe', () => { for (let i = 0; i <= 7; i++) c.p(BRANCO, 0.1, 0.008, 4.2, -9.45 + i * 2.7, 0.036, -5.0); });
  carros.forEach((o, i) => { const x = -8.1 + i * 2.7; c.objeto('numero-da-vaga', 'detalhe', () => c.naParede('fundo', () => { c.p(ESCURO, 0.6, 0.5, 0.04, x, 1.2, -P / 2 + 0.21); escrever(c, String(i + 1), AMARELO, 0.3, x, 1.3, -P / 2 + 0.235, 0.02); })); c.objeto('batente', 'detalhe', () => { for (let k = 0; k < 4; k++) c.p(k % 2 ? '#17181c' : AMARELO, 0.35, 0.09, 0.14, x - 0.525 + k * 0.35, 0.03, -6.98); }); if (o) c.em(x, -4.95, i % 2 ? 3 : 1, () => carro(c, o)); });
  c.objeto('vaga-reservada', 'detalhe', () => c.p('#2f7fd0', 2.4, 0.007, 4.0, -2.7, 0.0365, -5.0).p(BRANCO, 0.26, 0.007, 0.26, -2.85, 0.044, -5.9).p(BRANCO, 0.2, 0.007, 0.9, -2.85, 0.044, -5.2).p(BRANCO, 0.7, 0.0085, 0.2, -2.55, 0.044, -5.1).p(BRANCO, 0.2, 0.007, 0.7, -2.25, 0.044, -4.7).p(BRANCO, 0.9, 0.0085, 0.18, -2.7, 0.044, -4.3));
  c.ponto(-6.75, -4.4, 'olhar', 'Lembrar onde parou', 270).ponto(-1.35, -4.6, 'trabalhar', 'Orientar a manobra', 90).ponto(4.05, -5.2, 'pegar', 'Abrir o porta-malas', 270).ponto(6.75, -4.4, 'embarcar', 'Entrar no táxi', 90).ponto(5.4, -3.2, 'esperar', 'Esperar a vaga', 180);
  // setas e faixa de pedestre
  c.objeto('seta-no-chao', 'detalhe', () => { for (const [x, k] of [[-6.4, 1], [6.4, -1]] as const) for (const z0 of [4.6, 1.2]) { c.p(BRANCO, 0.24, 0.008, 0.9, x, 0.036, z0 + k * 0.2); for (let i = 0; i < 5; i++) c.p(BRANCO, 0.9 - i * 0.18, 0.008, 0.1, x, 0.036, z0 - k * (0.3 + i * 0.1)); } for (let i = 0; i < 6; i++) c.p(BRANCO, 1.5, 0.008, 0.3, 0, 0.036, 6.2 - i * 0.62); });
  // guarita com chaves
  c.em(-2.9, 2.2, 0, () => { tapete(c, 'ilha-da-guarita', '#c9ccd2', 3.2, 3.4, 0, 0, AMARELO); c.em(0, 0.9, 0, () => balcao(c, 2.4, { corpo: AZUL, tampo: BRANCO, painel: '#5a86e0', pe: ESCURO }, () => { computador(c, -0.6, 0); maquininha(c, 0.1, 0.15); c.p('#fffdf4', 0.3, 0.05, 0.2, 0.7, 0, 0); })); c.em(0.4, 0.1, 0, () => cadeiraDeEscritorio(c, ESCURO)); c.objeto('quadro-de-chaves', 'mobiliario', () => { c.s(ESCURO, 2.5, 1.05, 0.12, 0, 0, -1.35); painelDeChaves(c, 8, 3, 0, 0.12, 2.98, false); }); for (const k of [-1, 1]) c.objeto('parede-da-guarita', 'estrutura', () => c.s('#e4e6ec', 0.12, 0.9, 1.1, k * 1.25, 0, -0.8).p(AMARELO, 0.16, 0.06, 1.14, k * 1.25, 0.9, -0.8)); c.ponto(-0.5, 0.15, 'caixa', 'Cobrar a estadia', 0).ponto(-0.4, 1.75, 'pagar', 'Pagar o ticket', 180).ponto(0.6, 1.75, 'pegar', 'Buscar a chave', 180); });
  c.em(-8.6, 5.3, 0, () => cancela(c)); c.em(-4.35, 5.0, 0, () => totemDeTicket(c, AMARELO)); c.ponto(-4.35, 5.65, 'pegar', 'Tirar o ticket', 180); c.em(8.6, 5.3, 0, () => cancela(c)); c.em(4.35, 5.0, 0, () => totemDeTicket(c, AZUL)); c.em(6.4, 2.35, 1, () => carro(c, { cor: '#8a5fb0', escura: '#573a72' })); c.ponto(5.1, 3.1, 'vigiar', 'Liberar a saída', 90);
  // motos, bicicletas e churros
  tapete(c, 'bolsao-de-motos', '#5f646c', 2.6, 4.4, -8.4, 0.2, AMARELO); for (const [i, z] of [-1.2, 0.2, 1.6].entries()) c.em(-8.6, z, 0, () => moto(c, ['#d8352a', '#2f9d50', '#2b2f38'][i], i === 1 ? '#d8352a' : undefined)); c.ponto(-7.1, 0.9, 'trabalhar', 'Cobrir a moto', 270);
  c.em(2.7, 1.2, 0, () => carrinhoDeChurros(c, '#e8408a', '#fff3d0')); c.ponto(2.7, 0.45, 'atendente', 'Rechear o churro', 0).ponto(2.7, 2.05, 'comer', 'Comer churro', 180); c.em(2.3, 3.6, 2, () => { banco(c, 1.8, '#a9683a', ESCURO); c.ponto(0, 0.62, 'esperar', 'Esperar o manobrista', 0, [0, 0.47, 0]); }); for (const z of [-0.9, 0.4]) c.em(9.2, z, 1, () => bicicletaDeRua(c, z < 0 ? '#2fb8b0' : '#ff8a3c')); c.em(9.4, 2.6, 0, () => hidrante(c));
  c.em(-2.75, 6.95, 0, () => arbusto(c, 2.6)); c.em(2.75, 6.95, 0, () => arbusto(c, 2.6, '#fffdf4')); c.em(1.6, 5.2, 0, () => lixeira(c, '#2f9d50')); for (const [x, z] of [[-4.9, -1.9], [0.6, -1.9], [-8.9, 3.3]]) c.em(x, z, 0, () => cone(c)); c.em(-0.4, -1.2, 0, () => c.objeto('cadeira-do-flanelinha', 'mobiliario', () => cadeira(c, '#fffdf4'))); c.ponto(0.2, -0.9, 'vigiar', 'Olhar os carros', 180);
  return c.modulo({ id: 'estacionamento', nome: 'Estacionamento', largura: L, profundidade: P, categoria: 'Transporte', descricao: 'Sete vagas numeradas, entrada e saída com cancela, guarita de chaves, motos e churros.' });
}
