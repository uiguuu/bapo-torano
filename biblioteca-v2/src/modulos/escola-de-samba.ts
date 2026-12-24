import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, geladeira, registradora } from '../mobiliario/balcoes.ts';
import { engradado } from '../mobiliario/bar.ts';
import { panela } from '../mobiliario/cozinha.ts';
import { banqueta, cadeira, conjunto, copo, garrafa, lixeira } from '../mobiliario/mesas.ts';
import { bandeirinhas, bau, caixaDeGuerra, caixaDeSom, carroAlegorico, estandarte, fantasia, mesaDeCostura, microfone, surdo } from '../mobiliario/samba.ts';

const L = 19, P = 14, PORTA = { x: 0.6, largura: 2.6 }, ROSA = '#e8408a', TURQUESA = '#1fb0a8', OURO = '#ffd23f', ROXO = '#5a2a80', CREME = '#fff6e0';
export function escolaDeSamba(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#ffe2ec', faixa: TURQUESA, moldura: ROXO, rodape: '#36164f' };
  laje(c, L, P, '#f1dfc2'); placas(c, L, P, '#dcc4a0', 1.3); sala(c, { L, P, portas: [PORTA], tinta: t, vitrine: false }); folhasAbertas(c, ROXO, PORTA, P);
  letreiro(c, 'UNIDOS DO TORANO', P, { x: -3.9, y: 2.44, altura: 0.46, fundo: ROSA, letra: CREME, borda: OURO }); nomeNaFachada(c, 'ESCOLA DE SAMBA', OURO, -5.2, P, 0.21); bandeirinhas(c, 8.6, 4.8, 2.0, P, [ROSA, OURO, TURQUESA, '#ff8a3c', ROXO]);
  // brasão da escola pintado no meio da quadra
  c.objeto('brasao-da-quadra', 'detalhe', () => { const y = 0.036, z = 0.3, x = -1.2; for (const [r, q, k] of [[2.7, OURO, 0], [2.5, TURQUESA, 1], [1.7, CREME, 2], [1.5, ROSA, 3]] as const) for (const [a, b, e] of [[0.97, 0.42, 0], [0.42, 0.97, 0.0012], [0.76, 0.74, 0.0024]]) c.p(q, 2 * r * a, 0.006 + e, 2 * r * b, x, y + k * 0.007, z); for (const [w, d] of [[2.1, 0.44], [0.44, 2.1]]) c.p(OURO, w, d > w ? 0.0066 : 0.0052, d, x, y + 0.03, z); c.p(CREME, 0.9, 0.006, 0.9, x, y + 0.038, z); });

  // palco da bateria, um degrau baixo
  c.objeto('palco', 'estrutura', () => { c.p(ROXO, 9.5, 0.09, 3.3, -4.5, 0.03, -5.1).p('#c98248', 9.4, 0.02, 3.2, -4.5, 0.12, -5.1); for (let i = 0; i < 16; i++) c.p(i % 2 ? OURO : ROSA, 0.2, 0.05, 0.02, -8.9 + i * 0.586, 0.05, -3.44); });
  c.em(0, 0, 0, () => { for (const [i, x] of [-8.2, -7.0, -5.8].entries()) c.em(x, -5.55, 0, () => surdo(c, [ROSA, TURQUESA, OURO][i], CREME)); for (const [i, x] of [-4.7, -3.7, -2.7].entries()) c.em(x, -5.4, 0, () => caixaDeGuerra(c, [TURQUESA, OURO, ROSA][i])); c.em(-4.2, -4.2, 0, () => microfone(c)); c.ponto(-4.2, -4.75, 'tocar', 'Puxar o samba-enredo', 0); for (const x of [-8.95, 0.0]) c.em(x, -4.0, 0, () => caixaDeSom(c, 1.3)); c.em(-0.9, -5.5, 0, () => c.objeto('mesa-de-pandeiros', 'mobiliario', () => { c.s('#8c4f2b', 1.3, 0.7, 0.6, 0, 0, 0).p(CREME, 1.36, 0.04, 0.66, 0, 0.7, 0); for (const x of [-0.42, 0, 0.42]) c.disco(OURO, 0.17, 0.05, x, 0.74, 0, 3).disco('#fffbee', 0.14, 0.01, x, 0.79, 0, 3); })); }, 0);
  c.ponto(-0.9, -6.2, 'tocar', 'Pegar o pandeiro', 0);

  // carro alegórico do tucano
  c.em(5.2, -5.15, 0, () => carroAlegorico(c, ROXO, ROSA, TURQUESA)); c.ponto(5.2, -3.4, 'trabalhar', 'Colar lantejoula no carro', 180).ponto(2.2, -4.2, 'trabalhar', 'Testar as luzes', 90); c.em(8.7, -4.6, 0, () => c.objeto('latas-de-tinta', 'detalhe', () => { for (const [i, z] of [-0.4, 0, 0.4].entries()) c.disco('#c3cad0', 0.15, 0.26, 0, 0, z, 2, true).disco([ROSA, OURO, TURQUESA][i], 0.13, 0.012, 0, 0.26, z); }));
  // porta-bandeira, passistas e plateia
  c.em(-4.7, -1.2, 0, () => estandarte(c, TURQUESA, ROSA, CREME)); c.ponto(-4.05, -1.0, 'dancar', 'Girar com a bandeira', 0).ponto(-2.6, 0.2, 'dancar', 'Sambar no pé', 90).ponto(-1.2, -1.2, 'dancar', 'Sambar no pé', 0).ponto(0.3, 0.3, 'dancar', 'Sambar no pé', 270).ponto(-1.2, 1.9, 'dancar', 'Puxar a ala', 180).ponto(1.6, -1.6, 'dancar', 'Ensaiar o mestre-sala', 270); tapete(c, 'marca-da-ala', OURO, 0.5, 0.5, 1.6, -1.6);

  // ateliê
  tapete(c, 'piso-do-atelie', '#f7c6dc', 4.4, 5.0, -7.0, 3.9, ROSA); c.em(-8.7, 3.2, 1, () => mesaDeCostura(c, ROSA)); c.em(-7.95, 3.2, 3, () => cadeira(c, OURO)); c.ponto(-7.9, 3.9, 'trabalhar', 'Costurar a fantasia', 270, [-7.95, 0.45, 3.2]);
  for (const [i, z] of [1.2, 2.55].entries()) c.em(-5.4, z, 0, () => fantasia(c, [TURQUESA, ROSA][i], [ROSA, OURO][i])); c.em(-5.4, 3.9, 0, () => fantasia(c, ROXO, TURQUESA)); c.em(-7.4, 6.35, 2, () => bau(c, '#8c4f2b', [ROSA, OURO, TURQUESA, CREME, ROXO])); c.ponto(-7.4, 5.55, 'trocar', 'Provar a cabeça', 0); c.em(-5.7, 6.4, 0, () => c.objeto('rolos-de-tecido', 'mobiliario', () => { c.s('#8c4f2b', 1.0, 0.3, 0.44, 0, 0, 0); for (let i = 0; i < 4; i++) c.p([OURO, TURQUESA, '#ff8a3c', ROXO][i], 0.17, 0.75 + (i % 2) * 0.16, 0.17, -0.34 + i * 0.23, 0.2, 0); }));

  // bar da quadra
  c.em(7.6, -0.6, 3, () => { balcao(c, 3.2, { corpo: ROSA, tampo: CREME, painel: '#f46aa8', pe: ROXO }, () => { registradora(c, 1.1, 0, 0, ROXO); panela(c, -0.9, 0, 0, '#3a3d45', '#3a2018', 0.24); panela(c, -0.3, 0, 0, '#8d949a', '#fffdf4', 0.17); for (let i = 0; i < 3; i++) garrafa(c, ['#7a4318', '#2f7a4a', '#c98a2a'][i], 0.25 + i * 0.16, 0.05); }); c.ponto(-0.9, -0.72, 'cozinhar', 'Servir a feijoada', 0).ponto(1.0, -0.72, 'caixa', 'Vender ficha', 0).ponto(-0.9, 0.95, 'cliente', 'Pedir feijoada', 180); for (const x of [0.1, 0.9]) { c.em(x, 0.78, 0, () => banqueta(c, OURO, ROXO)); } c.ponto(0.5, 1.3, 'beber', 'Beber no balcão', 180, [0.1, 0.7, 0.78]); });
  c.em(8.95, 2.6, 3, () => geladeira(c, OURO, ROXO, 2, ['#7a4318', '#2f7a4a', '#d8352a', '#f08a2a'])); c.em(8.8, 1.45, 3, () => engradado(c, TURQUESA, 2));
  ([[4.9, 1.6], [4.6, 4.7], [7.3, 4.9]] as const).forEach(([x, z], i) => c.em(x, z, 0, () => conjunto(c, { mesa: CREME, toalha: [ROSA, TURQUESA, OURO][i], cadeira: [OURO, ROSA, TURQUESA][i], lados: [[0, 1, 2], [1, 2, 3], [0, 1, 3]][i], uso: i ? 'comer' : 'assistir', nome: i ? 'Comer feijoada' : 'Ver o ensaio' }, () => { garrafa(c, '#7a4318', 0, 0); copo(c, '#f7b733', 0.2, 0.12); copo(c, '#f7b733', -0.2, -0.1); }))); c.em(2.6, 6.3, 0, () => lixeira(c, TURQUESA)); c.em(-0.0 - 1.6, 6.2, 0, () => caixaDeSom(c, 0.7));
  return c.modulo({ id: 'escola-de-samba', nome: 'Escola de samba', largura: L, profundidade: P, categoria: 'Cultura e fé', descricao: 'Quadra com bateria no palco, carro alegórico do tucano, ateliê de fantasias e feijoada.' });
}
