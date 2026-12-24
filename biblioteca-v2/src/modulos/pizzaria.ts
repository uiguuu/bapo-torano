import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, estante, geladeira, registradora } from '../mobiliario/balcoes.ts';
import { garrafasNaPrateleira } from '../mobiliario/bar.ts';
import { fornoALenha, pizza } from '../mobiliario/diversos.ts';
import { conjunto, copo, garrafa, vaso } from '../mobiliario/mesas.ts';

const L = 12, P = 9, PORTA = { x: -1.3, largura: 1.8 }, VERDE = '#2f6b3f', TIJOLO = '#b5532f', CREME = '#f7ead0', VERMELHO = '#c8322a';
export function pizzaria(): Modulo {
  const c = new Caneta(), madeira = '#5f3520';
  laje(c, L, P, '#d98a5a'); xadrez(c, L, P, '#c4673a', 0.7);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: CREME, faixa: VERDE, moldura: madeira, rodape: '#3a2015' } }); tijolos(c);
  folhasAbertas(c, madeira, PORTA, P); letreiro(c, 'FORNO DA NONNA', P, { x: 1.8, y: 2.42, altura: 0.4, fundo: VERDE, letra: CREME, borda: VERMELHO }); nomeNaFachada(c, 'PIZZARIA', CREME, 2.8, P, 0.2);
  tapete(c, 'piso-da-cozinha', '#efe6d6', 5.3, 3.3, -3.13, -2.65); tapete(c, 'capacho', VERDE, 1.4, 0.6, PORTA.x, 3.8, CREME);

  c.em(-4.45, -3.25, 0, () => fornoALenha(c));
  c.em(-1.75, -3.95, 0, () => c.objeto('mesa-de-preparo', 'mobiliario', () => { c.s('#d5dbdf', 2.4, 0.07, 0.62, 0, 0.83, 0).p('#aab3ba', 2.2, 0.04, 0.5, 0, 0.26, 0); for (const x of [-1.1, 1.1]) for (const z of [-0.24, 0.24]) c.p('#aab3ba', 0.06, 0.83, 0.06, x, 0, z); c.p('#b8793f', 0.5, 0.2, 0.36, -0.6, 0.3, 0).p('#ffffff', 0.4, 0.26, 0.34, 0.5, 0.3, 0); [['#c8322a', -0.95], ['#f6dfa0', -0.72], ['#2f8f4e', -0.49], ['#5a2f1c', -0.26]].forEach(([q, x]) => c.p('#aab3ba', 0.2, 0.1, 0.2, x as number, 0.9, -0.16).p(q as string, 0.16, 0.02, 0.16, x as number, 1.0, -0.16)); pizza(c, 0.35, 0.02, 0.9, 0.22, 1); c.disco('#f7ead0', 0.18, 0.05, 0.9, 0.9, 0.02, 3); }));
  c.em(-3.15, -1.1, 0, () => balcao(c, 5.1, { corpo: TIJOLO, tampo: '#efe6d6', painel: '#c9683f' }, () => { pizza(c, -1.9, 0, 0, 0.24, 0); pizza(c, -1.25, 0.02, 0, 0.24, 2); for (let i = 0; i < 4; i++) c.p(i % 2 ? '#f4e3c4' : '#e8d0a0', 0.5, 0.07, 0.5, -0.3, i * 0.07, 0); c.p(VERMELHO, 0.2, 0.004, 0.2, -0.3, 0.28, 0); registradora(c, 2.05, -0.02); garrafa(c, '#5b7a2a', 0.5, 0.05); garrafa(c, '#8f2a1f', 0.68, -0.02); }));
  c.em(1.2, -4.09, 0, () => estante(c, 2.3, 1.7, madeira, '#c98a5a', 4, (y) => c.em(0, 0.07, 0, () => garrafasNaPrateleira(c, 2.0, ['#6f9a34', '#a8323a', '#3f7a4a', '#7a2a52']), y)));
  c.em(3.35, -3.95, 0, () => geladeira(c, VERMELHO, CREME, 2, ['#5b3216', '#d8352a', '#2f7a4a', '#f08a2a', '#fffdf4']));
  quadro(c, 1.2, 0.8, 5.05, 1.35, P, madeira, '#26332c', (z) => { c.em(5.05, z, 0, () => { c.roda('#e8a23a', 0.2, 0.012, -0.28, 1.75, 0, 'z').roda('#f2c24a', 0.15, 0.012, -0.28, 1.75, 0.006, 'z'); for (let i = 0; i < 4; i++) c.p(i ? '#fff3d4' : '#ffd45e', i ? 0.4 : 0.5, 0.05, 0.012, 0.22, 1.95 - i * 0.13, 0); }); });

  const mesas = [[1.95, -1.35, 0], [4.65, -1.45, 1], [1.95, 1.95, 2], [4.65, 1.9, 0], [-4.35, 1.75, 1]] as const;
  for (const [x, z, t] of mesas) c.em(x, z, 0, () => conjunto(c, { mesa: madeira, toalha: '#fff6ea', cadeira: VERDE, uso: 'comer', nome: 'Sentar para comer' }, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.p(VERMELHO, 0.129, 0.004, 0.129, -0.1935 + i * 0.129, 0.012, -0.1935 + j * 0.129); pizza(c, 0, 0, 0.017, 0.2, t); copo(c, '#8f2a3f', 0.32, 0.3, 0, '#a83a50'); copo(c, '#8f2a3f', -0.32, -0.3, 0, '#a83a50'); }));
  c.em(5.35, 3.9, 0, () => vaso(c, TIJOLO, 1.1)); c.em(-5.35, 3.85, 0, () => vaso(c, TIJOLO, 1.0));
  c.objeto('lenha', 'mobiliario', () => { for (let n = 0; n < 3; n++) for (let i = 0; i < 4 - n; i++) c[n ? 'p' : 's'](['#8a5a30', '#a56b3a', '#74481f'][(i + n) % 3], 0.8, 0.13, 0.14, -0.0 - 5.3, n * 0.14, 0.12 - 0.24 + i * 0.16 + n * 0.08); });

  c.ponto(-4.45, -2.05, 'cozinhar', 'Assar pizza', 180).ponto(-1.6, -3.2, 'cozinhar', 'Abrir a massa', 180).ponto(-1.2, -1.8, 'caixa', 'Ficar no caixa', 0).ponto(-3.0, -1.8, 'atendente', 'Entregar o pedido', 0).ponto(-1.2, -0.35, 'pagar', 'Pagar', 180).ponto(-2.8, -0.35, 'cliente', 'Buscar pizza', 180).ponto(-1.3, 0.6, 'fila', 'Esperar mesa', 180).ponto(3.35, -3.15, 'pegar', 'Pegar refrigerante', 180).ponto(1.2, -3.3, 'olhar', 'Escolher vinho', 180);
  return c.modulo({ id: 'pizzaria', nome: 'Pizzaria', largura: L, profundidade: P, categoria: 'Comida', descricao: 'Forno a lenha aceso, balcão de retirada e mesas de toalha xadrez.' });
}
/** Tijolos aparentes soltos na parede creme. */
function tijolos(c: Caneta): void { c.objeto('tijolo-aparente', 'detalhe', () => c.naParede('fundo', () => { for (let i = 0; i < 30; i++) c.p(['#c9683f', '#b5532f', '#d9845a'][i % 3], 0.34, 0.12, 0.014, -2.9 + ((i * 1.37) % 8.4), 1.1 + ((i * 5) % 7) * 0.17, -P / 2 + 0.187); })); }
