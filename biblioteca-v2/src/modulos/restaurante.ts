import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, toldo, type Tinta } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador, geladeira, maquininha } from '../mobiliario/balcoes.ts';
import { cafeteira, doces } from '../mobiliario/padaria.ts';
import { vitrineBaixa } from '../mobiliario/balcoes.ts';
import { balancaDePrato, bufe, churrasqueira, fogao, lousa, piaIndustrial, pilhaDePratos, refresqueira } from '../mobiliario/cozinha.ts';
import { conjunto, copo, lixeira, prato, vaso } from '../mobiliario/mesas.ts';

const L = 15, P = 12, PORTA = { x: 2.4, largura: 1.9 }, VERDE = '#2f7a4a', ESCURO = '#1c4a30', TERRA = '#c8623a';
export function restaurante(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#f8e3b8', faixa: VERDE, moldura: ESCURO, rodape: '#12301f' };
  laje(c, L, P, '#e9cfa6'); xadrez(c, L, P, '#d9a878', 1.0, { x0: -7.3, x1: 7.3, z0: -3.25, z1: 5.8 }); c.objeto('piso-da-cozinha', 'estrutura', () => c.p('#f4f4ec', 14.5, 0.012, 2.5, 0, 0.03, -4.55));
  sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'COMIDA A QUILO', P, { x: 0.6, y: 2.44, altura: 0.42, fundo: TERRA, letra: '#fff3d4', borda: '#ffd45e' }); nomeNaFachada(c, 'RESTAURANTE', '#ffd45e', -3.6, P, 0.2);
  toldo(c, 4.6, 4.7, 2.2, P, VERDE, '#fff3d4');

  // cozinha aberta: churrasco, fogão e pia
  c.em(-5.6, -5.35, 0, () => churrasqueira(c, 2.7)); c.em(-2.3, -5.4, 0, () => fogao(c, 2.4)); c.em(0.4, -5.45, 0, () => piaIndustrial(c, 2.0)); lousa(c, 1.5, 1.0, 0.4, 1.3, P);
  c.em(3.1, -5.4, 0, () => geladeira(c, VERDE, '#fff3d4', 2, ['#d8352a', '#2f7a4a', '#f08a2a', '#6fc0e6', '#5b3216'])); c.em(4.8, -5.4, 0, () => geladeira(c, TERRA, '#fff3d4', 2, ['#f2c230', '#5b3216', '#d8352a', '#2f7a4a']));
  c.ponto(-5.6, -4.55, 'cozinhar', 'Virar os espetos', 180).ponto(-2.7, -4.6, 'cozinhar', 'Mexer o feijão', 180).ponto(0.4, -4.7, 'limpar', 'Lavar a louça', 180);
  c.em(-3.5, -3.25, 0, () => balcao(c, 6.6, { corpo: '#a9683a', tampo: '#efe6d6', painel: '#8c4f2b', pe: '#3a2216' }, () => { for (const x of [-2.8, -2.5]) pilhaDePratos(c, 6, x, 0); for (let i = 0; i < 4; i++) c.p('#c98a4a', 0.44, 0.03, 0.3, -1.6, i * 0.035, 0); c.p('#7a4a26', 0.7, 0.05, 0.4, 0, 0, 0).p('#8a3b22', 0.44, 0.13, 0.2, 0, 0.05, 0).p('#fff3d0', 0.06, 0.136, 0.212, 0.14, 0.05, 0).p('#c3cad0', 0.04, 0.02, 0.4, 0.4, 0.05, 0); refresqueira(c, ['#f2c230', '#c8303a', '#f08a2a'], 1.6, 0); for (let i = 0; i < 4; i++) copo(c, '#f2c230', 2.4 + i * 0.12, 0.05); }));
  c.ponto(-3.5, -4.0, 'atendente', 'Cortar a picanha', 0).ponto(-3.5, -2.45, 'cliente', 'Pedir ao churrasqueiro', 180).ponto(-1.9, -2.45, 'pegar', 'Servir o suco', 180);
  // bufês
  c.em(-4.6, -1.0, 0, () => bufe(c, 3.8, VERDE, '#efe6d6')); c.em(-0.1, -1.0, 0, () => bufe(c, 2.8, TERRA, '#efe6d6', [['#5fae3f', '#d8352a'], ['#d8352a', '#fffdf4'], ['#f08a2a', '#f6c85a'], ['#8a3f6a', '#c96a9a'], ['#a8d86a', '#fffdf4']]));
  c.ponto(-5.6, 0.0, 'pegar', 'Montar o prato', 180).ponto(-4.0, 0.0, 'pegar', 'Pegar arroz e feijão', 180).ponto(-0.6, 0.0, 'pegar', 'Pegar salada', 180).ponto(0.5, 0.0, 'pegar', 'Pegar farofa', 180).ponto(-4.8, -2.1, 'pegar', 'Montar o prato', 0);
  // balança, caixa e sobremesa
  c.em(3.3, -0.9, 0, () => balcao(c, 1.8, { corpo: VERDE, tampo: '#efe6d6', painel: '#3f9a60', pe: ESCURO }, () => { balancaDePrato(c, -0.35, 0); computador(c, 0.45, 0); })); c.ponto(3.0, -1.65, 'atendente', 'Pesar o prato', 0).ponto(3.0, -0.05, 'fila', 'Pesar o prato', 180).ponto(4.2, 0.0, 'fila', 'Esperar na balança', 270);
  c.em(6.7, -1.5, 3, () => { balcao(c, 2.2, { corpo: TERRA, tampo: '#efe6d6', painel: '#dd8058', pe: '#3a2216' }, () => { computador(c, -0.6, 0); maquininha(c, -0.15, 0.15); cafeteira(c, 0.62, 0); }); c.ponto(-0.5, 0.86, 'pagar', 'Pagar a comanda', 180).ponto(0.7, 0.86, 'beber', 'Tomar um cafezinho', 180); }); c.em(6.7, -3.6, 3, () => { vitrineBaixa(c, 1.5, '#fff3d4', TERRA, (_, y, z) => doces(c, 1.3, y, z, 0.24)); c.ponto(0, 0.85, 'pegar', 'Escolher o pudim', 180); });

  // mesas
  ([[-6.0, 2.0, [0, 1, 2, 3]], [-3.5, 2.0, [0, 2, 3]], [-1.0, 2.0, [0, 1, 2]], [-4.8, 4.45, [0, 1, 3]], [-2.0, 4.45, [0, 1, 3]], [5.6, 1.9, [0, 1, 2, 3]], [5.6, 4.4, [0, 1, 3]]] as const).forEach(([x, z, lados], i) => c.em(x, z, 0, () => conjunto(c, { mesa: '#a9683a', toalha: i % 2 ? '#fffdf4' : '#d8352a', cadeira: i % 2 ? '#8c4f2b' : VERDE, lados: [...lados], uso: 'comer', nome: 'Almoçar' }, () => { prato(c, '#5a2f1c', -0.2, 0.15); prato(c, '#e8a23a', 0.2, -0.17); copo(c, '#f08a2a', 0.24, 0.12); c.p('#5fae3f', 0.08, 0.02, 0.06, -0.24, 0.066, 0.15); })));
  tapete(c, 'capacho', ESCURO, 1.6, 0.7, PORTA.x, 5.2, '#ffd45e', 0.05); c.em(0.55, 5.35, 0, () => vaso(c, TERRA, 1.15)); c.em(7.0, 5.45, 0, () => vaso(c, TERRA, 1.15)); c.em(-7.0, 5.45, 0, () => lixeira(c, VERDE)); c.em(-7.0, 0.35, 0, () => vaso(c, '#fffdf4', 1.05));
  c.ponto(2.4, 3.2, 'esperar', 'Procurar mesa', 270);
  return c.modulo({ id: 'restaurante', nome: 'Restaurante por quilo', largura: L, profundidade: P, categoria: 'Comida', descricao: 'Bufê quente e frio, churrasqueira, balança, sucos, sobremesa e mesas para o almoço.' });
}
