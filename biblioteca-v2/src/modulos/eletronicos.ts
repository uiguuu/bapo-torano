import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, estante, maquininha } from '../mobiliario/balcoes.ts';
import { geladeiraNova, maquinaDeLavar, mesaDeCelulares, microOndas, paredeDeTvs, ventilador, videogame } from '../mobiliario/eletro.ts';
import { cadeira, lixeira, sofa, vaso } from '../mobiliario/mesas.ts';
import { caixaDeSom } from '../mobiliario/samba.ts';
import { luminariaDeMesa, plaquinha } from '../mobiliario/seguranca.ts';

const L = 15, P = 12, PORTA = { x: 1.0, largura: 2.2 }, INDIGO = '#3a3fb0', ESCURO = '#1f2260', LARANJA = '#ff7a2e', AMARELO = '#ffd23f', GELO = '#eef2fb';
export function eletronicos(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#dfe4fa', faixa: INDIGO, moldura: ESCURO, rodape: '#12143e' };
  laje(c, L, P, '#f1f3f8'); placas(c, L, P, '#d3d8e8', 1.2); sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'ELETRO TRECO', P, { x: 0, y: 2.62, altura: 0.44, fundo: LARANJA, letra: '#ffffff', borda: ESCURO }); nomeNaFachada(c, 'EM 12 VEZES', AMARELO, -3.6, P, 0.21); tapete(c, 'caminho', AMARELO, 1.8, 7.6, PORTA.x, 1.95); tapete(c, 'capacho', ESCURO, 1.5, 0.6, PORTA.x, 5.3, LARANJA, 0.05);

  // televisões na parede e o sofá de teste
  paredeDeTvs(c, P, [[-5.9, 1.3, 1.7], [-3.9, 1.3, 1.7], [-1.9, 1.3, 1.7], [0.1, 1.3, 1.7], [2.0, 1.45, 1.4]]); c.em(-2.9, -5.6, 0, () => c.objeto('rack-de-aparelhos', 'mobiliario', () => { c.s(ESCURO, 7.6, 0.44, 0.46, 0, 0, 0).p(LARANJA, 7.64, 0.04, 0.5, 0, 0.44, 0); for (let i = 0; i < 8; i++) c.p(['#23262f', '#c3cad0', '#46505c'][i % 3], 0.5, 0.1 + (i % 2) * 0.08, 0.3, -3.3 + i * 0.94, 0.48, 0).p('#7dff9a', 0.06, 0.03, 0.012, -3.15 + i * 0.94, 0.52, 0.155); }));
  for (const x of [-5.0, -1.8]) c.em(x, -3.5, 2, () => { sofa(c, 2.1, INDIGO, '#6a70e0', ESCURO); c.ponto(0.4, 0.74, 'assistir', 'Ver o jogo na vitrine', 0, [0.4, 0.47, 0.1]); });
  // eletrodomésticos na direita
  tapete(c, 'piso-da-linha-branca', '#c9d4f4', 2.4, 6.4, 6.0, -2.5, INDIGO); ['#f4f7f8', '#ff9da8', '#46505c'].forEach((q, i) => c.em(6.95, -5.0 + i * 0.95, 3, () => geladeiraNova(c, q, i === 2 ? '#c3cad0' : '#46505c'))); [0, 1, 2].forEach((i) => c.em(6.98, -2.05 + i * 0.85, 3, () => maquinaDeLavar(c, i === 1 ? '#c3cad0' : '#f4f7f8'))); c.em(3.9, -5.55, 0, () => estante(c, 2.2, 1.3, '#ffffff', '#c9d4f4', 3, (y, n) => { for (let i = 0; i < 3; i++) microOndas(c, -0.7 + i * 0.7, 0.02, y, ['#f4f7f8', '#d8352a', '#46505c'][(i + n) % 3]); })); c.ponto(5.9, -4.4, 'olhar', 'Abrir a geladeira', 90).ponto(5.95, -1.2, 'olhar', 'Comparar lavadoras', 90).ponto(3.9, -4.7, 'pegar', 'Escolher o micro-ondas', 180);
  // mesas de celular e notebook
  c.em(-5.2, -0.6, 0, () => { mesaDeCelulares(c, 2.6, INDIGO); c.ponto(-0.6, 0.8, 'olhar', 'Testar o celular', 180).ponto(0.7, -0.8, 'atendente', 'Mostrar a câmera', 0); }); c.em(-1.7, -0.6, 0, () => { mesaDeCelulares(c, 2.6, LARANJA, true); c.ponto(-0.5, 0.8, 'olhar', 'Digitar no notebook', 180).ponto(0.7, 0.8, 'pegar', 'Pedir desconto', 180); });
  // videogame
  tapete(c, 'tapete-do-videogame', '#7a4fd0', 3.6, 3.4, -5.3, 3.6, AMARELO); c.em(-5.3, 2.5, 0, () => videogame(c, LARANJA)); c.em(-7.0, 2.4, 0, () => caixaDeSom(c, 1.25)); c.em(-3.6, 2.4, 0, () => caixaDeSom(c, 0.7));
  // caixa e assistência
  c.em(4.7, 1.7, 0, () => { balcao(c, 3.4, { corpo: INDIGO, tampo: GELO, painel: '#5a60d0', pe: ESCURO }, () => { computador(c, -1.0, 0); maquininha(c, -0.45, 0.15, 0, LARANJA); luminariaDeMesa(c, 0.45, -0.12); c.p('#2f9d50', 0.4, 0.03, 0.28, 1.0, 0, 0.05).p('#ffd45e', 0.08, 0.04, 0.08, 0.92, 0.03, 0.05).p('#23262c', 0.1, 0.03, 0.06, 1.08, 0.03, 0.1).p('#d8352a', 0.04, 0.04, 0.24, 1.36, 0, 0.05); }); c.ponto(-0.8, -0.75, 'caixa', 'Fechar o carnê', 0).ponto(0.9, -0.75, 'trabalhar', 'Soldar a plaquinha', 0).ponto(-0.8, 0.86, 'pagar', 'Parcelar em 12 vezes', 180).ponto(0.8, 0.86, 'cliente', 'Reclamar da garantia', 180); });
  for (const [i, x] of [4.0, 4.8, 5.6].entries()) c.em(x, 5.2, 2, () => { cadeira(c, i % 2 ? LARANJA : INDIGO); if (i !== 1) c.ponto(0, 0.6, 'esperar', 'Esperar o conserto', 0, [0, 0.45, 0]); }); for (const [i, z] of [2.9, 3.7, 4.5].entries()) c.em(7.0, z, 3, () => ventilador(c, [LARANJA, INDIGO, '#2f9d50'][i])); c.em(2.75, 5.35, 0, () => vaso(c, LARANJA, 1.1)); c.em(-0.6, 5.4, 0, () => lixeira(c, INDIGO)); c.em(-1.6, 3.4, 0, () => plaquinha(c, 'OFERTA', '#d8352a', '#ffffff', 0.95, 1.0)); c.em(-1.6, 4.3, 0, () => c.objeto('caixas-em-oferta', 'mobiliario', () => { c.s('#d9a35c', 1.3, 0.5, 0.8, 0, 0, 0).p('#c98a4a', 0.12, 0.505, 0.81, 0, 0, 0).p('#d9a35c', 0.8, 0.4, 0.6, -0.1, 0.505, 0).p(LARANJA, 0.4, 0.2, 0.012, -0.1, 0.6, 0.305).p('#3a3fb0', 0.3, 0.24, 0.012, -0.36, 0.12, 0.405).p('#3a3fb0', 0.3, 0.24, 0.012, 0.36, 0.12, 0.405); }));
  return c.modulo({ id: 'eletronicos', nome: 'Loja de eletrônicos', largura: L, profundidade: P, categoria: 'Comércio', descricao: 'Parede de TVs, celulares, notebooks, linha branca, videogame para testar e assistência.' });
}
