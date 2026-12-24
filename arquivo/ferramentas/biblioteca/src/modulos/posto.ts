import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { escrever } from '../estrutura/letras.ts';
import { folhasAbertas, letreiro, mureta, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador, estante, fileira, freezer, geladeira, gondola, maquininha } from '../mobiliario/balcoes.ts';
import { botijao, lixeira } from '../mobiliario/mesas.ts';
import { cafeteira, salgados } from '../mobiliario/padaria.ts';
import { bomba, calibrador, cobertura, coluna, cone, escova } from '../mobiliario/posto.ts';
import { tambor } from '../mobiliario/oficina.ts';
import { carro, moto } from '../mobiliario/veiculos.ts';

const L = 20, P = 14, AZUL = '#1d4f9c', AMARELO = '#ffc72e', BRANCO = '#f7f5ec', ENTRA = -6.6, SAI = 6.6;
export function posto(): Modulo {
  const c = new Caneta();
  const tinta: Tinta = { parede: BRANCO, faixa: AZUL, moldura: AMARELO, rodape: '#23303f' };
  laje(c, L, P, '#a9a8a2'); placas(c, L, P, '#97968f', 2.4, { x0: -9.9, x1: 9.9, z0: -1.9, z1: 6.9 });
  tapete(c, 'piso-da-pista', '#8b8c8c', 11, 6, 0, 1.6, AMARELO);
  // setas de entrada e saída
  c.objeto('seta-no-chao', 'detalhe', () => { for (const [x, k] of [[ENTRA, -1], [SAI, 1]] as const) { c.p(BRANCO, 0.26, 0.008, 1.0, x, 0.036, 5.0 - k * 0.2); for (let i = 0; i < 6; i++) c.p(BRANCO, 0.96 - i * 0.16, 0.008, 0.1, x, 0.036, 5.0 + k * (0.35 + i * 0.1)); } });

  // loja de conveniência
  c.em(-5.5, -4.5, 0, () => {
    const l = 9, p = 5, porta = { x: 2.4, largura: 1.6 };
    c.objeto('piso', 'estrutura', () => c.p('#fbf7ec', l - 0.02, 0.01, p - 0.02, 0, 0.03, 0)); xadrezAlto(c, l, p);
    sala(c, { L: l, P: p, portas: [porta], tinta, interna: true }); folhasAbertas(c, AMARELO, porta, p);
    letreiro(c, 'CONVENIÊNCIA', p, { x: 0, y: 2.42, fundo: AZUL, letra: BRANCO, borda: AMARELO });
    for (const [i, x] of [-0.35, 1.3, 2.95].entries()) c.em(x, -1.98, 0, () => geladeira(c, [AZUL, '#d8352a', '#2f8f63'][i], BRANCO, 2, ['#d8352a', '#2f7a4a', '#f08a2a', '#6fc0e6', '#f2c230', '#5b3216']));
    c.em(0.6, 0.45, 0, () => gondola(c, 2.2, AZUL, ['#f2c230', '#d8352a', '#f08a2a', '#2f9d50', '#7c4fb0', '#fffdf4'], 0.9));
    c.em(-3.0, 0.1, 1, () => balcao(c, 2.4, { corpo: AZUL, tampo: BRANCO, painel: '#2f6fc9' }, () => { computador(c, -0.5, 0); maquininha(c, -0.05, 0.12); cafeteira(c, 0.75, -0.02); salgados(c, 0.4, 0.0, 0.18, 0.14); }));
    c.em(-2.5, -2.1, 0, () => estante(c, 2.2, 1.45, '#cfd6dc', '#9fb1c4', 3, (y) => fileira(c, ['#d8352a', '#f2c230', '#2f63c9', '#fffdf4'], 8, 2.0, 0, y, 0.03, 0.28, 0.22)));
    c.ponto(-3.75, 0.1, 'caixa', 'Ficar no caixa', 90).ponto(-2.3, 0.6, 'pagar', 'Pagar na loja', 270).ponto(0.4, -1.1, 'pegar', 'Pegar bebida', 180).ponto(1.6, -1.1, 'pegar', 'Pegar bebida', 180).ponto(0.6, 1.45, 'pegar', 'Pegar salgadinho', 180);
  });
  c.em(-7.7, -1.55, 0, () => freezer(c, 1.5, BRANCO, '#3fb0d8', ['#dff2f8', '#bfe3ea', '#eef9fc'])); c.ponto(-7.7, -0.75, 'pegar', 'Pegar gelo', 180);
  c.em(-5.9, -1.65, 0, () => lixeira(c, '#2f9d50'));

  // muros baixos do fundo e das laterais
  c.em(4.45, -6.9, 0, () => mureta(c, 10.9, 0, 0, tinta, false)); c.em(9.9, -2.9, 1, () => mureta(c, 7.7, 0, 0, tinta, false));
  // bombas
  c.objeto('ilha', 'estrutura', () => c.s('#d9d6cc', 7.4, 0.14, 0.9, 0, 0, 1.6).p(AMARELO, 7.44, 0.06, 0.94, 0, 0.05, 1.6));
  for (const x of [-1.6, 1.6]) c.em(x, 1.6, 0, () => bomba(c, AZUL, AMARELO), 0.14);
  for (const x of [-3.2, 3.2]) c.em(x, 1.6, 0, () => coluna(c, BRANCO, AMARELO, 3.0));
  c.em(0, 1.6, 0, () => cobertura(c, 8.6, 3.3, 2.9, AZUL, AMARELO, BRANCO));
  c.em(0, 3.25, 0, () => c.objeto('letreiro', 'estrutura', () => escrever(c, 'POSTO DO TREVO', BRANCO, 0.24, 0, 3.055, 0.01)));
  c.em(-1.0, 3.62, 0, () => carro(c, { cor: '#d8432f', escura: '#8f2a1f' })); c.em(2.0, -0.42, 2, () => carro(c, { cor: '#f2c230', escura: '#a8801a', taxi: true }));
  c.objeto('mangueira', 'detalhe', () => c.p('#17181c', 0.04, 0.04, 0.44, -1.86, 0.68, 2.08).p('#17181c', 0.04, 0.3, 0.04, -1.86, 0.68, 2.3).p('#2f9d50', 0.07, 0.07, 0.56, -1.86, 0.95, 2.58));

  // lavagem e serviços
  tapete(c, 'piso-da-lavagem', '#6fb6d6', 4.4, 3.6, 7.1, -4.6, BRANCO); c.em(7.3, -4.6, 2, () => carro(c, { cor: '#3f7fd0', escura: '#254f8a' }));
  for (const z of [-6.2, -3.05]) c.em(8.3, z, 0, () => escova(c, '#d8352a', '#2f63c9'));
  c.objeto('espuma', 'detalhe', () => { for (const [x, y, z] of [[7.0, 1.23, -4.4], [7.7, 1.23, -4.9], [6.0, 0.77, -4.3], [8.7, 0.77, -4.8]]) c.p('#ffffff', 0.34, 0.09, 0.3, x, y, z).p('#ffffff', 0.2, 0.15, 0.18, x + 0.02, y, z + 0.02); });
  for (const x of [0.15, 0.6, 1.05]) c.em(x, -6.45, 0, () => botijao(c));
  c.em(2.6, -6.35, 0, () => calibrador(c)); c.em(3.7, -6.4, 0, () => tambor(c, '#d8352a')); c.em(4.35, -6.4, 0, () => tambor(c, '#2f8f63'));
  c.em(8.9, 0.4, 1, () => moto(c, '#d8352a', '#d8352a'));
  // canteiro da frente, com passagem de pedestre no meio
  for (const k of [-1, 1]) c.em(k * 2.55, 6.6, 0, () => canteiro(c, 3.3)); c.em(9.5, 6.6, 0, () => canteiro(c, 0.9));
  for (const x of [-4.05, 4.05]) c.em(x, 5.7, 0, () => cone(c));
  c.em(-9.4, 6.45, 0, () => c.objeto('totem-de-precos', 'estrutura', () => { c.s('#23303f', 1.0, 0.2, 0.5, 0, 0, 0).p(AZUL, 0.94, 2.3, 0.24, 0, 0.2, 0).p(AMARELO, 0.98, 0.5, 0.28, 0, 2.1, 0); escrever(c, 'TREVO', AZUL, 0.17, 0, 2.26, 0.15, 0.02); [['#2f9d50', '4,99'], ['#f2c230', '5,89'], ['#d8352a', '6,29']].forEach(([q, t], i) => { c.p('#17202b', 0.8, 0.4, 0.02, 0, 1.58 - i * 0.5, 0.13).p(q, 0.08, 0.38, 0.03, -0.38, 1.59 - i * 0.5, 0.135); escrever(c, t, '#fff6d8', 0.2, 0.05, 1.68 - i * 0.5, 0.145, 0.015); }); }));

  c.porta({ x: ENTRA, z: P / 2, largura: 4.6, lado: 'frente', tipo: 'veiculo' }).porta({ x: 0, z: P / 2, largura: 1.5, lado: 'frente', tipo: 'pedestre' }).porta({ x: SAI, z: P / 2, largura: 4.6, lado: 'frente', tipo: 'veiculo' });
  c.ponto(-1.1, 2.42, 'frentista', 'Abastecer o carro', 180).ponto(1.6, 0.78, 'frentista', 'Atender o táxi', 0).ponto(-3.4, 3.6, 'esperar', 'Esperar o tanque encher', 90).ponto(4.6, -0.4, 'esperar', 'Conversar na pista', 270).ponto(5.1, -3.4, 'trabalhar', 'Lavar o carro', 90).ponto(7.0, -2.5, 'trabalhar', 'Enxugar o carro', 180).ponto(8.0, 0.6, 'esperar', 'Subir na moto', 90).ponto(0.6, -5.7, 'pegar', 'Buscar botijão', 180);
  return c.modulo({ id: 'posto', nome: 'Posto de gasolina', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Pista com bombas, loja de conveniência, lavagem e calibrador.' });
}
function xadrezAlto(c: Caneta, l: number, p: number): void { c.em(0, 0, 0, () => xadrez(c, l, p, '#c9d9ea', 0.86), 0.01); }
function canteiro(c: Caneta, w: number): void {
  c.objeto('canteiro', 'estrutura', () => { c.s('#d9d6cc', w, 0.24, 0.6, 0, 0, 0).p('#6b4a30', w - 0.12, 0.02, 0.48, 0, 0.24, 0); c.p('#2f8f4e', w - 0.2, 0.2, 0.42, 0, 0.255, 0).p('#46ad5c', w - 0.5, 0.09, 0.26, 0, 0.455, -0.04); const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; c.p(['#ff6a8a', '#ffd45e', '#fffdf4'][i % 3], 0.09, 0.05, 0.09, x, i % 2 ? 0.545 : 0.455, i % 2 ? -0.04 : 0.15); } });
}
