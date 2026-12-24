import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, estante, gondola, maquininha } from '../mobiliario/balcoes.ts';
import { banqueta, lixeira } from '../mobiliario/mesas.ts';
import { andaime, betoneira, caixaDagua, canos, carrinhoDeMao, lataDeTinta, monte, mostruarioDePisos, paredeEmObra, pilhaDeTijolos, portasExpostas, sacosDeCimento, telhas } from '../mobiliario/obra.ts';
import { painelDeFerramentas } from '../mobiliario/oficina.ts';
import { cone } from '../mobiliario/posto.ts';
import { privada } from '../mobiliario/quarto.ts';
import { pia } from '../mobiliario/saude.ts';

const L = 20, P = 14, PORTA = { x: -6.0, largura: 2.0 }, PORTAO = { x: 5.4, largura: 3.6 }, LARANJA = '#ee7a24', ESCURO = '#3a3f4a', AMARELO = '#ffd23f';
export function construcao(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#f6e6c6', faixa: LARANJA, moldura: ESCURO, rodape: '#23262e' };
  laje(c, L, P, '#cdb48a'); c.objeto('piso-da-loja', 'estrutura', () => c.p('#e4e1d6', 10.4, 0.01, 13.6, -4.6, 0.03, 0)); c.em(0, 0, 0, () => placas(c, L, P, '#c4c0b2', 1.3, { x0: -9.8, x1: 0.6, z0: -6.8, z1: 6.8 }), 0.01);
  sala(c, { L, P, portas: [PORTA, PORTAO], tinta: t, vitrine: false }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'CONSTRUTORANO', P, { x: -3.6, y: 2.42, altura: 0.5, fundo: LARANJA, letra: '#fffdf4', borda: ESCURO }); nomeNaFachada(c, 'MATERIAL DE CONSTRUÇÃO', AMARELO, -1.6 + 0.35, P, 0.19);

  // loja: tintas e ferramentas na parede do fundo
  const TINTAS = ['#d8352a', '#2f63c9', '#ffd23f', '#2f9d50', '#e8408a', '#7c4fb0', '#fffdf4', '#2fb8b0'];
  for (const [i, x] of [-8.3, -5.6].entries()) c.em(x, -6.6, 0, () => estante(c, 2.5, 1.5, ESCURO, '#5a6570', 3, (y, n) => { for (let k = 0; k < 6; k++) lataDeTinta(c, TINTAS[(k + n * 3 + i) % 8], -0.98 + k * 0.39, 0.02, y, 0.125); })); c.objeto('painel-de-ferramentas', 'mobiliario', () => c.em(-2.3, -6.74, 0, () => painelDeFerramentas(c, 3.0, 1.15, '#f0c890')));
  c.em(-2.3, -6.5, 0, () => c.objeto('gavetas-de-parafuso', 'mobiliario', () => { c.s(ESCURO, 3.0, 0.9, 0.44, 0, 0, 0).p('#c98248', 3.06, 0.05, 0.5, 0, 0.9, 0); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) c.p(['#ee7a24', '#f2a052'][(i + j) % 2], 0.32, 0.22, 0.02, -1.3 + i * 0.372, 0.1 + j * 0.26, 0.225).p('#fffdf4', 0.12, 0.05, 0.012, -1.3 + i * 0.372, 0.2 + j * 0.26, 0.24); }));
  c.ponto(-8.3, -5.6, 'pegar', 'Escolher a tinta', 180).ponto(-5.6, -5.6, 'pegar', 'Comparar as cores', 180).ponto(-2.9, -5.6, 'pegar', 'Procurar o parafuso', 180).ponto(-1.5, -5.6, 'atendente', 'Achar a peça certa', 180);
  c.em(-6.9, -2.9, 0, () => gondola(c, 3.4, LARANJA, ['#ffd23f', '#fffdf4', '#2f63c9', '#d8352a', '#46505c'], 0.95)); c.em(-6.9, -0.5, 0, () => gondola(c, 3.4, ESCURO, ['#2fb8b0', '#fffdf4', '#ee7a24', '#8d949a', '#2f9d50'], 0.95)); c.ponto(-6.9, -1.7, 'pegar', 'Pegar lâmpada', 0).ponto(-6.0, 0.6, 'olhar', 'Comparar torneira', 180);
  c.em(-1.6, -2.7, 0, () => { balcao(c, 3.0, { corpo: LARANJA, tampo: '#e4c08a', painel: '#f79a52', pe: ESCURO }, () => { computador(c, -0.9, 0); maquininha(c, -0.3, 0.15); lataDeTinta(c, '#2f63c9', 0.5, 0, 0, 0.13); c.p('#ffd23f', 0.36, 0.06, 0.07, 1.05, 0, 0.08).p('#c3cad0', 0.1, 0.03, 0.1, 1.05, 0.06, 0.08); }); c.ponto(-0.6, -0.74, 'caixa', 'Fazer o orçamento', 0).ponto(-0.8, 0.85, 'pagar', 'Pagar o material', 180).ponto(0.6, 0.85, 'cliente', 'Pechinchar', 180); }); c.em(-3.6, -2.4, 0, () => banqueta(c, LARANJA, ESCURO));
  // banheiro de mostruário, pisos e portas
  tapete(c, 'piso-do-mostruario', '#9fd3e0', 3.4, 2.4, -1.5, 1.5, '#fffdf4', 0.05); c.em(-2.5, 0.9, 0, () => c.objeto('vaso-em-exposicao', 'mobiliario', () => c.em(0, 0, 0, () => louca(c, '#fffdf4')))); c.em(-1.5, 0.9, 0, () => c.objeto('vaso-em-exposicao', 'mobiliario', () => louca(c, '#ffc2cc'))); c.em(-0.4, 0.85, 0, () => pia(c, 0.8, '#c98248')); c.ponto(-1.5, 2.1, 'olhar', 'Sonhar com a reforma', 180);
  c.em(-9.45, 2.7, 1, () => mostruarioDePisos(c, 2.8)); c.ponto(-8.7, 2.7, 'olhar', 'Escolher o piso', 270); c.em(-1.6, 5.9, 2, () => portasExpostas(c, ['#a9683a', '#2f8f7a', '#8c2f3a', '#fff0c8', '#5a7fb0'])); c.ponto(-1.6, 5.2, 'olhar', 'Bater na porta', 0); c.em(-9.4, 6.2, 0, () => lixeira(c, LARANJA)); c.em(-4.0, 3.9, 1, () => carrinhoDeMao(c, '#2f9d50', '#8d949a'));

  // pátio
  divisoria(c, t, 5.0, 0.75, -4.2, true); divisoria(c, t, 5.4, 0.75, 4.0, true); c.objeto('marcas-de-pneu', 'detalhe', () => { for (const x of [4.6, 6.2]) for (let i = 0; i < 9; i++) c.p('#a98f66', 0.26, 0.006, 0.3, x, 0.031, 6.2 - i * 0.6); });
  c.em(2.1, -5.7, 0, () => monte(c, '#eecb86', '#e2b968', 2.2, 1.7)); c.em(4.7, -5.8, 0, () => monte(c, '#9aa0a4', '#b4babd', 2.0, 1.6, 'monte-de-brita')); c.em(7.0, -6.1, 0, () => pilhaDeTijolos(c, 6)); c.em(8.95, -6.1, 0, () => pilhaDeTijolos(c, 4, 1.12)); c.ponto(2.3, -4.4, 'trabalhar', 'Encher de areia', 180).ponto(7.4, -5.3, 'pegar', 'Carregar tijolo', 180);
  c.em(9.2, -3.9, 3, () => sacosDeCimento(c, 5)); c.em(9.2, -2.2, 3, () => sacosDeCimento(c, 3)); c.ponto(8.35, -3.1, 'trabalhar', 'Empilhar cimento', 90); c.em(9.15, 0.3, 3, () => canos(c, 2.9)); c.em(9.1, 2.9, 0, () => caixaDagua(c)); c.em(9.2, 4.6, 0, () => telhas(c)); c.ponto(8.2, 2.9, 'pegar', 'Medir a caixa d’água', 90);
  c.em(4.6, -1.7, 0, () => paredeEmObra(c, 3.2)); c.em(4.0, -2.55, 0, () => andaime(c, 1.9)); c.em(2.0, 0.4, 1, () => betoneira(c, AMARELO)); c.ponto(4.4, -0.95, 'trabalhar', 'Assentar tijolo', 180).ponto(6.6, -2.6, 'trabalhar', 'Conferir o prumo', 270); c.em(3.6, 2.1, 0, () => carrinhoDeMao(c, '#d8352a', '#b9b3a4')); for (const [x, z] of [[2.9, 6.1], [7.9, 5.9], [2.6, -3.3]]) c.em(x, z, 0, () => cone(c)); c.em(1.5, 5.0, 1, () => c.objeto('pilha-de-madeira', 'mobiliario', () => { for (let n = 0; n < 4; n++) for (let i = 0; i < 3; i++) c[n ? 'p' : 's'](['#d9a35c', '#c98a4a'][(n + i) % 2], 2.2 - (i % 2) * 0.1, 0.1, 0.22, 0, n * 0.12, -0.26 + i * 0.26); }));
  return c.modulo({ id: 'construcao', nome: 'Material de construção', largura: L, profundidade: P, categoria: 'Comércio', descricao: 'Loja de tintas, ferramentas e pisos com pátio de areia, tijolo, betoneira e parede em obra.' });
}
function louca(c: Caneta, cor: string): void { const antes = c.pontos.length; privada(c, cor, '#fffdf4'); c.pontos.length = antes; }
