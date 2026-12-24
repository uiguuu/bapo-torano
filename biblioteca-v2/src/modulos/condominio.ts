import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, tabuas, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador, estante, fileira } from '../mobiliario/balcoes.ts';
import { churrasqueira, fogao, piaIndustrial } from '../mobiliario/cozinha.ts';
import { cadeiraDeEscritorio, quadroDeAvisos, telefone } from '../mobiliario/escritorio.ts';
import { conjunto, garrafa, prato, sofa, vaso } from '../mobiliario/mesas.ts';
import { arbusto, balanco, bicicletaDeRua, caixaDeAreia, caixasDeCorreio, escorregador, gangorra } from '../mobiliario/praca.ts';
import { cama, chuveiro, comoda, guardaRoupa, privada, tv } from '../mobiliario/quarto.ts';

const L = 21, P = 16, PORTA = { x: 0, largura: 2.2 }, TIJOLO = '#c8604a', ESCURO = '#4a2f3a', MENTA = '#8fc8a8';
export function condominio(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#f8e6cc', faixa: TIJOLO, moldura: ESCURO, rodape: '#2e1c24' };
  laje(c, L, P, '#8fbf6a'); sala(c, { L, P, portas: [PORTA], tinta: t, vitrine: false }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'EDIFÍCIO BOA VISTA', P, { x: 0, y: 2.44, altura: 0.42, fundo: ESCURO, letra: '#ffe2a8', borda: '#e9b44c' }); nomeNaFachada(c, 'CONDOMÍNIO', '#ffe2a8', -5.6, P, 0.2);
  c.objeto('piso-do-predio', 'estrutura', () => c.p('#e4d3b4', 20.6, 0.01, 8.0, 0, 0.03, -3.8).p('#dccaa8', 3.2, 0.01, 7.6, 0, 0.03, 4.0)); c.em(0, 0, 0, () => { tabuas(c, L, P, ['#b87a4a', '#c48856'], 0.5, { x0: -10.2, x1: -2.2, z0: -7.7, z1: 0.1 }); tabuas(c, L, P, ['#a8805a', '#b48c66'], 0.5, { x0: 2.2, x1: 10.2, z0: -7.7, z1: 0.1 }); }, 0.01); c.em(0, 0, 0, () => xadrez(c, L, P, '#c8604a', 0.6, { x0: -1.8, x1: 1.8, z0: -7.6, z1: 0.0 }), 0.01);

  // saguão com elevador e escada
  for (const k of [-1, 1]) { divisoria(c, t, 4.9, k * 2.1, -5.35, true); divisoria(c, t, 1.2, k * 2.1, -0.65, true); divisoria(c, t, 7.9, k * 6.2, 0.15); }
  c.objeto('elevador-social', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.22, x = -0.95; c.p('#8d949a', 1.3, 1.9, 0.06, x, 0.04, z).p('#dfe4e6', 0.5, 1.72, 0.04, x - 0.26, 0.04, z + 0.03).p('#dfe4e6', 0.5, 1.72, 0.04, x + 0.26, 0.04, z + 0.03).p('#17181c', 0.5, 0.18, 0.03, x, 2.0, z).p('#ff6a4a', 0.12, 0.1, 0.02, x, 2.04, z + 0.02).p('#e9b44c', 0.1, 0.2, 0.03, x + 0.82, 1.0, z); })); c.ponto(-0.95, -7.1, 'esperar', 'Esperar o elevador', 180);
  c.em(1.3, -6.2, 0, () => c.objeto('escada', 'estrutura', () => { for (let i = 0; i < 6; i++) c.s(i % 2 ? '#d9c39a' : '#e8d6b0', 1.2, 0.18 * (i + 1), 0.42, 0, 0, 0.9 - i * 0.42); }));
  // apartamento 101
  c.em(-9.0, -6.6, 0, () => cama(c, 1.5, '#8c4f2b', '#2f8fa8', '#ffd45e')); c.em(-7.3, -7.45, 0, () => comoda(c, 1.2, '#8c4f2b', '#d9a35c', () => { c.p('#ff9da8', 0.2, 0.26, 0.04, -0.3, 0, 0).p('#fffdf4', 0.14, 0.2, 0.012, -0.3, 0.03, 0.026); })); divisoria(c, t, 2.8, -6.3, -6.35, true); divisoria(c, t, 2.4, -9.0, -4.0);
  c.objeto('piso-do-banheiro', 'estrutura', () => c.p('#d8ecec', 3.9, 0.012, 2.6, -4.2, 0.046, -6.4)); c.em(-5.6, -7.2, 0, () => chuveiro(c, '#8fd0c8')); c.em(-4.0, -7.35, 0, () => privada(c)); c.em(-2.6, -7.2, 3, () => comoda(c, 0.7, '#fffdf4', '#d8ecec', () => c.disco('#ffffff', 0.18, 0.08, 0, 0, 0).disco('#8fd0f0', 0.13, 0.012, 0, 0.08, 0))); divisoria(c, t, 2.2, -5.1, -4.75);
  c.em(-9.85, -1.9, 1, () => sofa(c, 2.2, '#e8a23a', '#f6c46a')); c.ponto(-9.1, -1.6, 'assistir', 'Ver a novela', 90, [-9.75, 0.47, -1.6]); c.em(-6.9, -1.9, 3, () => comoda(c, 1.3, '#6b3a22', '#a9683a', () => tv(c, 0.95))); tapete(c, 'tapete-da-sala', '#d8352a', 1.7, 2.2, -8.35, -1.9, '#ffd45e', 0.052); c.em(-3.8, -0.45, 2, () => fogao(c, 0.9)); c.em(-5.2, -0.45, 2, () => piaIndustrial(c, 1.4)); c.ponto(-3.8, -1.25, 'cozinhar', 'Fritar um ovo', 0).ponto(-5.2, -1.25, 'limpar', 'Lavar a louça', 0); c.em(-6.3, -0.45, 2, () => geladeiraDeCasa(c, '#fffdf4'));
  // apartamento 102
  c.em(9.2, -6.6, 0, () => cama(c, 1.0, '#5a7fb0', '#e8408a', '#fffdf4', -1)); c.em(7.0, -6.6, 0, () => cama(c, 1.0, '#5a7fb0', '#2fb8b0', '#fffdf4', -1)); c.em(8.1, -7.45, 0, () => c.objeto('brinquedos', 'detalhe', () => c.p('#d8352a', 0.2, 0.2, 0.2, -0.2, 0.04, 0).p('#ffd23f', 0.2, 0.2, 0.2, 0.05, 0.04, 0.05).p('#2f63c9', 0.2, 0.2, 0.2, -0.08, 0.24, 0.02))); divisoria(c, t, 2.6, 5.7, -6.45, true); divisoria(c, t, 2.6, 8.95, -4.6); c.em(5.0, -7.4, 0, () => guardaRoupa(c, 1.2, '#7a5a8a', '#d8c0e0', 1.4)); c.em(3.4, -7.55, 0, () => estante(c, 1.7, 1.25, '#7a5a8a', '#b89ac8', 3, (y) => fileira(c, ['#d8352a', '#2f63c9', '#ffd23f', '#2f9d50', '#fffdf4'], 9, 1.5, 0, y, 0.03, 0.25, 0.2))); c.ponto(3.4, -6.8, 'pegar', 'Escolher um livro', 180);
  c.em(7.9, -2.4, 0, () => conjunto(c, { mesa: '#fffdf4', toalha: '#8fc8a8', cadeira: '#e8408a', lados: [0, 1, 3], uso: 'comer', nome: 'Jantar em família' }, () => { prato(c, '#c8562a', -0.18, 0.1); prato(c, '#5fae3f', 0.2, -0.1); })); c.em(2.6, -4.3, 1, () => sofa(c, 1.8, '#5a8f7a', '#8fc8a8')); c.ponto(3.4, -4.3, 'sentar', 'Tirar uma soneca', 90, [2.7, 0.47, -4.3]); c.em(4.2, -0.45, 2, () => fogao(c, 0.9)); c.em(5.5, -0.45, 2, () => geladeiraDeCasa(c, '#ff9da8')); c.ponto(4.2, -1.25, 'cozinhar', 'Fazer brigadeiro', 0);

  // portaria
  c.em(2.0, 3.6, 3, () => { balcao(c, 1.8, { corpo: ESCURO, tampo: '#e9b44c', painel: '#6a4a58', pe: '#2e1c24' }, () => { computador(c, 0.4, 0); telefone(c, -0.45, 0); }); c.em(0.2, -0.75, 0, () => cadeiraDeEscritorio(c, '#2b2f38')); c.ponto(-0.6, -0.72, 'atendente', 'Interfonar para o morador', 0).ponto(0, 0.88, 'cliente', 'Deixar encomenda', 180); }); c.em(-2.1, 3.4, 1, () => caixasDeCorreio(c, 5, TIJOLO)); c.ponto(-1.45, 3.4, 'pegar', 'Pegar as cartas', 270); quadroDeAvisos(c, 1.3, 0.9, 1.25, 1.35, P); for (const x of [-1.45, 1.45]) c.em(x, 0.6, 0, () => vaso(c, '#c4673a', 1.1));
  // parquinho
  tapete(c, 'piso-do-parquinho', '#e8c27a', 7.4, 5.8, -6.3, 4.4, '#ffe2a8', 0.034); c.em(-9.0, 4.0, 0, () => escorregador(c, '#2f63c9', '#ffd23f')); c.em(-5.9, 2.5, 0, () => balanco(c, '#d8352a', '#ffd23f')); c.em(-6.6, 4.9, 0, () => gangorra(c, '#2f9d50', '#e8408a')); c.em(-4.0, 5.4, 0, () => caixaDeAreia(c, 1.9, 1.5)); c.ponto(-4.0, 4.3, 'brincar', 'Fazer castelo de areia', 0); c.em(-7.2, 7.2, 0, () => arbusto(c, 4.6)); c.em(-2.9, 7.2, 0, () => arbusto(c, 2.0, '#fffdf4'));
  // churrasco e bicicletas
  c.em(9.55, 2.7, 3, () => c.objeto('churrasqueira', 'mobiliario', () => churrasqueiraBaixa(c))); c.ponto(8.7, 2.7, 'cozinhar', 'Cuidar da linguiça', 90); c.em(6.4, 3.2, 0, () => conjunto(c, { mesa: '#a9683a', toalha: '#fffdf4', cadeira: '#a9683a', uso: 'comer', nome: 'Churrasco dos vizinhos' }, () => { garrafa(c, '#7a4318', 0, 0); prato(c, '#8a3b22', 0.22, 0.16); prato(c, '#c8562a', -0.2, -0.16); })); for (const [i, x] of [4.4, 5.8, 7.2].entries()) c.em(x, 6.0, 0, () => bicicletaDeRua(c, ['#d8352a', '#2f63c9', '#2f9d50'][i])); c.ponto(5.1, 5.3, 'pegar', 'Pegar a bicicleta', 0); c.em(5.8, 7.2, 0, () => arbusto(c, 4.4, '#ffd45e')); c.em(9.3, 6.4, 0, () => vaso(c, MENTA, 1.4));
  return c.modulo({ id: 'condominio', nome: 'Condomínio', largura: L, profundidade: P, categoria: 'Moradia', descricao: 'Portaria, saguão com elevador, dois apartamentos mobiliados, parquinho, churrasco e bicicletas.' });
}
function geladeiraDeCasa(c: Caneta, cor: string): void { c.objeto('geladeira-de-casa', 'mobiliario', () => c.s(cor, 0.66, 1.3, 0.6, 0, 0.05, 0).p('#2b2f38', 0.6, 0.05, 0.54, 0, 0, 0).p('#c3cad0', 0.67, 0.02, 0.61, 0, 0.92, 0).p('#c3cad0', 0.04, 0.24, 0.04, -0.24, 0.6, 0.31).p('#c3cad0', 0.04, 0.2, 0.04, -0.24, 1.0, 0.31).p('#ffd45e', 0.1, 0.1, 0.012, 0.1, 1.12, 0.306).p('#d8352a', 0.08, 0.08, 0.012, 0.0, 0.76, 0.306)); }
function churrasqueiraBaixa(c: Caneta): void { churrasqueira(c, 1.6); }
