import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tabuas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, geladeira } from '../mobiliario/balcoes.ts';
import { panela, fogao, piaIndustrial } from '../mobiliario/cozinha.ts';
import { quadroDeAvisos, relogio, telefone } from '../mobiliario/escritorio.ts';
import { armarios, estanteDeHalteres, supino } from '../mobiliario/ginastica.ts';
import { cadeira, copo, mesa, prato, sofa, vaso } from '../mobiliario/mesas.ts';
import { cone } from '../mobiliario/posto.ts';
import { cama, comoda, tv } from '../mobiliario/quarto.ts';
import { ambulancia } from '../mobiliario/saude.ts';
import { caminhaoDeBombeiros, hidrante, mangueiras, posteDeDescida, sino, uniformes } from '../mobiliario/seguranca.ts';

const L = 18, P = 13, PORTA = { x: 5.6, largura: 1.8 }, G1 = { x: -6.3, largura: 3.4 }, G2 = { x: -1.8, largura: 3.2 }, VERMELHO = '#c8302a', ESCURO = '#6e1a1a', AMARELO = '#ffd23f';
export function bombeiros(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#f4dfc0', faixa: VERMELHO, moldura: ESCURO, rodape: '#3f1010' };
  laje(c, L, P, '#b9b6ae'); placas(c, L, P, '#a5a29a', 1.5, { x0: -8.8, x1: 1.2, z0: -6.3, z1: 6.3 }); tabuas(c, L, P, ['#b87a4a', '#c48856'], 0.45, { x0: 1.4, x1: 8.8, z0: -6.3, z1: 6.3 });
  sala(c, { L, P, portas: [G1, G2, PORTA], tinta: t, vitrine: false }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'BOMBEIROS', P, { x: -3.6, y: 2.4, altura: 0.5, fundo: VERMELHO, letra: '#fffdf4', borda: AMARELO }); nomeNaFachada(c, 'FOGO 193', AMARELO, 2.9, P, 0.2);

  // garagem com as vagas pintadas
  tapete(c, 'vaga-do-caminhao', '#c9c5ba', 3.2, 7.4, -6.3, 2.5, AMARELO); tapete(c, 'vaga-do-resgate', '#c9c5ba', 3.0, 7.4, -1.8, 2.5, AMARELO);
  c.objeto('faixa-de-seguranca', 'detalhe', () => { for (let i = 0; i < 20; i++) c.p(i % 2 ? AMARELO : '#2b2f38', 0.46, 0.01, 0.2, -8.5 + i * 0.49, 0.035, -1.75); });
  c.em(-6.3, 2.0, 3, () => caminhaoDeBombeiros(c)); c.em(-1.8, 2.6, 3, () => ambulancia(c));
  c.ponto(-4.75, 3.4, 'trabalhar', 'Conferir a escada', 270).ponto(-4.6, 0.6, 'limpar', 'Polir o caminhão', 270).ponto(-0.35, 1.8, 'medicar', 'Repor os curativos', 270);
  c.em(-7.0, -6.0, 0, () => uniformes(c, 5)); c.ponto(-7.6, -5.2, 'trocar', 'Vestir o uniforme', 180).ponto(-6.2, -5.2, 'trocar', 'Calçar as botas', 180);
  mangueiras(c, 3, -3.6, 1.55, P); c.em(-3.6, -5.95, 0, () => c.objeto('caixa-de-mangueira', 'mobiliario', () => { c.s('#8c4f2b', 2.4, 0.5, 0.56, 0, 0, 0).p('#a9683a', 2.46, 0.05, 0.6, 0, 0.5, 0); for (let i = 0; i < 3; i++) c.disco('#d8352a', 0.24, 0.1, -0.8 + i * 0.8, 0.55, 0, 3).disco('#f2e6c8', 0.14, 0.02, -0.8 + i * 0.8, 0.65, 0); })); c.ponto(-3.6, -5.2, 'pegar', 'Enrolar a mangueira', 180);
  sino(c, -1.6, 1.4, P); c.ponto(-1.6, -5.4, 'trabalhar', 'Tocar o sino', 180); c.em(-0.1, -4.9, 0, () => posteDeDescida(c)); c.em(-8.3, -2.6, 1, () => hidrante(c)); c.em(-4.1, 5.6, 0, () => cone(c)); c.em(-4.1, -1.2, 0, () => cone(c));
  c.objeto('cachorro-mascote', 'detalhe', () => c.em(-2.6, -3.1, 3, () => { const B = '#fbf7ec', N = '#2b2f38'; c.s(B, 0.26, 0.22, 0.52, 0, 0.2, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) c.p(B, 0.08, 0.2, 0.08, x * 0.08, 0, z * 0.19); c.p(B, 0.24, 0.22, 0.24, 0, 0.36, 0.32).p(B, 0.14, 0.1, 0.12, 0, 0.36, 0.48).p(N, 0.06, 0.05, 0.03, 0, 0.43, 0.545).p(N, 0.06, 0.16, 0.12, -0.14, 0.42, 0.3).p(N, 0.06, 0.16, 0.12, 0.14, 0.42, 0.3).p(N, 0.1, 0.02, 0.12, 0.05, 0.42, -0.1).p(N, 0.012, 0.1, 0.12, 0.131, 0.28, 0.1).p('#d8352a', 0.27, 0.05, 0.1, 0, 0.36, 0.2).p(B, 0.05, 0.2, 0.05, 0, 0.38, -0.27); }));

  // alojamento
  divisoria(c, t, 2.3, 1.3, -5.15, true); divisoria(c, t, 4.6, 1.3, -0.1, true); divisoria(c, t, 2.7, 1.3, 4.95, true); divisoria(c, t, 5.2, 6.2, -2.2);
  for (const [i, x] of [2.6, 4.7, 6.8].entries()) c.em(x, -5.15, 0, () => { cama(c, 0.95, '#8c4f2b', ['#c8302a', '#2f63c9', '#2f8f63'][i], '#fffdf4'); }); c.em(8.45, -4.9, 3, () => armarios(c, 2.2, [VERMELHO, AMARELO, '#2f63c9']));  c.ponto(7.75, -3.1, 'trocar', 'Abrir o armário', 90); quadroDeAvisos(c, 1.6, 0.9, 3.7, 1.35, P); relogio(c, 5.75, 1.8, P);
  // cozinha e mesa comprida
  c.em(4.7, -1.65, 0, () => { c.em(0, 0, 0, () => fogao(c, 1.7)); }); c.em(6.6, -1.7, 0, () => piaIndustrial(c, 1.6)); c.em(8.3, -1.55, 3, () => geladeira(c, '#f4f7f7', VERMELHO, 1, ['#d8352a', '#2f9d50', '#f2c230', '#6fc0e6'])); c.ponto(4.5, -0.9, 'cozinhar', 'Fazer o sopão', 180).ponto(6.5, -0.95, 'limpar', 'Lavar a louça', 180);
  c.em(5.4, 1.2, 0, () => { mesa(c, '#a9683a', VERMELHO, 3.0, 0.9); c.objeto('almoco', 'detalhe', () => c.em(0, 0, 0, () => { for (const x of [-1, 0, 1]) for (const z of [-0.28, 0.28]) { prato(c, ['#5a2f1c', '#e8a23a', '#5fae3f'][x + 1], x, z); copo(c, '#f08a2a', x + 0.25, z); } panela(c, 0.5, 0, 0, '#8d949a', '#d8602a'); }, 0.742)); for (const x of [-1, 0, 1]) { c.em(x, -0.7, 0, () => cadeira(c, '#ffd23f')); c.em(x, 0.7, 2, () => cadeira(c, '#ffd23f')); } c.ponto(-0.5, -0.8, 'comer', 'Almoçar com a equipe', 0, [-1, 0.45, -0.7]).ponto(0.5, -0.8, 'comer', 'Almoçar com a equipe', 0, [0, 0.45, -0.7]).ponto(-0.5, 0.8, 'comer', 'Almoçar com a equipe', 180, [-1, 0.45, 0.7]).ponto(0.5, 0.8, 'comer', 'Almoçar com a equipe', 180, [1, 0.45, 0.7]); });
  // recepção, TV e ginástica
  c.em(2.7, 5.1, 1, () => { balcao(c, 1.7, { corpo: VERMELHO, tampo: '#fffdf4', painel: '#e0564a', pe: ESCURO }, () => { computador(c, 0.35, 0); telefone(c, -0.4, 0.05); }); c.ponto(0, -0.72, 'atendente', 'Atender a emergência', 0).ponto(0, 0.85, 'cliente', 'Avisar do gato na árvore', 180); });
  c.em(8.2, 4.4, 3, () => { sofa(c, 2.1, '#7a3b22', '#a9582f'); for (const x of [-0.4, 0.4]) c.ponto(x, 0.72, 'assistir', 'Ver TV no plantão', 0, [x, 0.47, 0.1]); }); c.em(8.35, 6.0, 0, () => vaso(c, '#c4673a', 1.0));
  c.em(8.5, 2.35, 3, () => comoda(c, 0.9, '#6b3a22', '#a9683a', () => tv(c, 0.8)));
  c.em(3.2, 3.2, 1, () => supino(c, VERMELHO, AMARELO)); c.em(1.75, 0.6, 1, () => estanteDeHalteres(c, 1.5, ESCURO, [VERMELHO, AMARELO])); c.ponto(2.45, 0.9, 'treinar', 'Levantar peso', 270);
  return c.modulo({ id: 'bombeiros', nome: 'Corpo de Bombeiros', largura: L, profundidade: P, categoria: 'Segurança', descricao: 'Caminhão com escada, resgate, uniformes, poste de descida, alojamento, cozinha e academia.' });
}
