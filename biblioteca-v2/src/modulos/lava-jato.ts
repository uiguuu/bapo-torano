import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, estante, fileira, geladeira, maquininha } from '../mobiliario/balcoes.ts';
import { televisao } from '../mobiliario/bar.ts';
import { aspirador, baldes, espuma, lavadora, portico, varal } from '../mobiliario/lavagem.ts';
import { banco, lixeira, vaso } from '../mobiliario/mesas.ts';
import { cafeteira } from '../mobiliario/padaria.ts';
import { cone, escova } from '../mobiliario/posto.ts';
import { carro, moto } from '../mobiliario/veiculos.ts';

const L = 19, P = 12, ENTRADA = { x: -6.9, largura: 3.6 }, SAIDA = { x: 1.6, largura: 3.6 }, PE = { x: 6.6, largura: 1.7 }, CIANO = '#1fa8c8', ESCURO = '#144a6a', AMARELO = '#ffd23f', ROSA = '#ff5a8a';
export function lavaJato(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#dff3f8', faixa: CIANO, moldura: ESCURO, rodape: '#0c2f45' };
  laje(c, L, P, '#b4bcc0'); placas(c, L, P, '#9fa8ad', 1.4, { x0: -9.3, x1: 3.9, z0: -5.8, z1: 5.8 }); sala(c, { L, P, portas: [ENTRADA, SAIDA, PE], tinta: t, vitrine: false });
  letreiro(c, 'LAVA-JATO BOLHA', P, { x: -3.0, y: 2.44, altura: 0.46, fundo: CIANO, letra: '#ffffff', borda: AMARELO }); nomeNaFachada(c, 'LAVOU TÁ NOVO', AMARELO, -2.65, P, 0.17);
  c.objeto('bolhas-do-letreiro', 'detalhe', () => c.naParede('fundo', () => { for (const [x, y, r] of [[1.0, 2.9, 0.26], [1.55, 2.55, 0.17], [1.5, 3.2, 0.12], [-7.0, 2.9, 0.22], [-7.45, 2.55, 0.14]]) c.roda('#bfeaf6', r, 0.08, x, y, -P / 2 + 0.26, 'z', 4).p('#ffffff', r * 0.4, r * 0.4, 0.03, x - r * 0.3, y + r * 0.2, -P / 2 + 0.31); }));

  // três boxes: lavar, ensaboar e secar
  const BOX = [[-6.9, '#4fb4d4'], [-2.6, '#6fc4a8'], [1.7, '#e8b84a']] as const;
  BOX.forEach(([x, cor], i) => { tapete(c, 'piso-do-box', cor, 3.7, 4.6, x, -3.2, '#ffffff'); c.objeto('ralo', 'detalhe', () => { for (let k = 0; k < 5; k++) c.p('#46505c', 0.7, 0.008, 0.05, x, 0.055, -0.95 + k * 0.1); }); if (i) divisoria(c, t, 4.0, x - 2.15, -3.8, true); });
  c.em(-6.9, -3.35, 3, () => carro(c, { cor: '#d8432f', escura: '#8f2a1f' })); c.em(-6.9, -2.1, 0, () => portico(c, 2.5, ESCURO, AMARELO)); for (const k of [-1, 1]) c.em(-6.9 + k * 1.35, -4.3, 0, () => escova(c, CIANO, ROSA)); c.ponto(-8.7, -3.2, 'limpar', 'Ligar as escovas', 90);
  c.em(-2.6, -3.35, 3, () => carro(c, { cor: '#2f63c9', escura: '#1c3f86' })); espuma(c, [[-2.6, 0.78, -2.0], [-2.95, 0.78, -2.3], [-2.2, 0.78, -2.35], [-2.65, 1.24, -3.4], [-2.3, 1.24, -3.8], [-2.95, 1.24, -3.9], [-2.6, 0.78, -4.85]]); c.em(-0.85, -1.7, 3, () => lavadora(c, AMARELO)); c.em(-4.4, -5.3, 0, () => baldes(c, ['#d8352a', '#2f63c9'])); c.ponto(-1.3, -3.2, 'limpar', 'Esfregar a lataria', 270).ponto(-3.9, -2.4, 'limpar', 'Jogar espuma', 90);
  c.em(1.7, -3.35, 3, () => carro(c, { cor: '#f2c230', escura: '#a8801a', taxi: true })); c.em(3.45, -4.6, 0, () => aspirador(c, '#d8352a')); c.ponto(0.35, -2.9, 'limpar', 'Encerar a porta', 90).ponto(3.05, -2.2, 'limpar', 'Secar com flanela', 270); c.objeto('brilho', 'detalhe', () => { for (const [x, y, z] of [[1.3, 1.45, -3.6], [2.3, 1.0, -1.9]]) c.p('#ffffff', 0.05, 0.26, 0.05, x, y, z).p('#ffffff', 0.22, 0.05, 0.052, x, y + 0.105, z); });
  // pátio
  c.objeto('seta-no-chao', 'detalhe', () => { for (const [x, k] of [[-6.9, 1], [1.6, -1]] as const) { c.p('#ffffff', 0.26, 0.008, 1.0, x, 0.036, 3.4 + k * 0.2); for (let i = 0; i < 6; i++) c.p('#ffffff', 0.96 - i * 0.16, 0.008, 0.1, x, 0.036, 3.4 - k * (0.35 + i * 0.1)); } c.p('#8fd0e0', 1.3, 0.006, 0.8, -5.2, 0.036, 1.0).p('#8fd0e0', 0.8, 0.0075, 1.2, -5.3, 0.036, 1.1).p('#8fd0e0', 0.9, 0.006, 0.5, -1.4, 0.036, 0.6); });
  c.em(-2.65, 4.95, 0, () => varal(c, 3.0, [ROSA, '#ffffff', AMARELO, CIANO, '#ff9a4a'])); c.ponto(-2.65, 4.2, 'trabalhar', 'Estender as flanelas', 0); c.em(-3.6, 2.0, 0, () => moto(c, '#d8352a')); c.em(-2.2, 1.6, 0, () => baldes(c, ['#2f9d50', AMARELO, '#d8352a'])); c.ponto(-3.6, 2.75, 'limpar', 'Lavar a moto', 180); for (const [x, z] of [[-8.9, 1.4], [-4.75, 3.6], [-0.7, 3.2], [3.3, 0.6]]) c.em(x, z, 0, () => cone(c));

  // sala de espera
  c.objeto('piso-da-espera', 'estrutura', () => c.p('#fff3d8', 5.1, 0.012, 11.5, 6.7, 0.03, 0)); divisoria(c, t, 4.6, 4.1, -3.45, true, true); divisoria(c, t, 4.0, 4.1, 3.75, true, true); tapete(c, 'tapete-da-espera', ROSA, 3.0, 2.6, 7.2, 2.3, AMARELO, 0.05);
  c.em(6.6, -3.7, 0, () => balcao(c, 3.2, { corpo: ESCURO, tampo: '#ffffff', painel: CIANO, pe: '#0c2f45' }, () => { computador(c, -0.9, 0); maquininha(c, -0.35, 0.15); cafeteira(c, 0.85, 0); })); c.em(5.4, -5.65, 0, () => estante(c, 2.0, 1.4, '#ffffff', '#bfe3ea', 3, (y) => fileira(c, [CIANO, ROSA, AMARELO, '#2f9d50', '#ffffff'], 9, 1.8, 0, y, 0.03, 0.28, 0.16))); c.em(8.3, -5.5, 0, () => geladeira(c, CIANO, '#ffffff', 2, ['#6fc0e6', '#d8352a', '#2f9d50', '#f2c230'])); c.em(7.0, -P / 2 + 0.26, 0, () => televisao(c, 1.2, 1.35)); c.ponto(5.9, -4.6, 'caixa', 'Anotar a placa', 0).ponto(5.7, -2.85, 'pagar', 'Escolher a lavagem', 180).ponto(7.4, -2.85, 'beber', 'Tomar um cafezinho', 180);
  for (const z of [1.2, 3.6]) c.em(9.05, z, 3, () => { banco(c, 2.0, CIANO, ESCURO); for (const x of [-0.5, 0.5]) c.ponto(x, 0.62, 'esperar', 'Esperar o carro', 0, [x, 0.47, 0]); }); c.em(6.7, 1.8, 0, () => c.objeto('mesa-de-revistas', 'mobiliario', () => { c.s('#ffffff', 0.9, 0.36, 0.6, 0, 0, 0).p(AMARELO, 0.96, 0.04, 0.66, 0, 0.36, 0); for (const [i, x] of [-0.25, 0.05, 0.28].entries()) c.p([ROSA, CIANO, '#2f9d50'][i], 0.2, 0.025, 0.28, x, 0.4, (i - 1) * 0.08); })); c.em(8.95, 5.4, 0, () => vaso(c, AMARELO, 1.15)); c.em(4.7, 5.4, 0, () => vaso(c, AMARELO, 1.0)); c.em(4.6, -0.4, 0, () => lixeira(c, ROSA));
  return c.modulo({ id: 'lava-jato', nome: 'Lava-jato', largura: L, profundidade: P, categoria: 'Transporte', descricao: 'Boxes de escova, espuma e secagem, varal de flanelas e sala de espera com café.' });
}
