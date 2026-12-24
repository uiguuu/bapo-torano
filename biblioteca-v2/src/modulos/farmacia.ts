import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, cesto, computador, estante, fileira, gondola, maquininha, registradora } from '../mobiliario/balcoes.ts';
import { cadeira, vaso } from '../mobiliario/mesas.ts';

const L = 10, P = 8, PORTA = { x: 1.6, largura: 1.8 }, VERDE = '#1fa37a', ESCURO = '#0f5f48', ROSA = '#ff7a8a';
const REMEDIOS = ['#ffffff', '#7fc8e8', '#ff9da8', '#a8e0b8', '#f6d060', '#c8b0e8'];
export function farmacia(): Modulo {
  const c = new Caneta();
  laje(c, L, P, '#f7f9f6'); placas(c, L, P, '#d5e3dc', 0.96);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: '#e4f5ee', faixa: VERDE, moldura: ESCURO, rodape: '#0b4535' } });
  folhasAbertas(c, ESCURO, PORTA, P); letreiro(c, 'FARMA BAPO', P, { x: 0.35, y: 2.42, altura: 0.42, fundo: VERDE, letra: '#ffffff', borda: '#ffffff' }); nomeNaFachada(c, 'FARMÁCIA', '#ffffff', -2.4, P, 0.19);
  const cruz = (w: number, z: number, cor: string) => c.p(cor, w, w * 0.34, 0.06, -3.4, 2.72 - w * 0.17, z).p(cor, w * 0.34, w, 0.06, -3.4, 2.72 - w * 0.5, z);
  c.objeto('cruz', 'estrutura', () => c.naParede('fundo', () => { cruz(0.92, -P / 2 + 0.23, '#ffffff'); cruz(0.74, -P / 2 + 0.26, '#e0342f'); }));
  tapete(c, 'caminho', '#bfe8d6', 1.7, 4.6, PORTA.x, 1.45); tapete(c, 'capacho', ESCURO, 1.4, 0.6, PORTA.x, 3.35, '#ffffff', 0.05);

  for (const x of [-3.55, -1.2, 1.15]) c.em(x, -3.6, 0, () => estante(c, 2.25, 1.75, '#ffffff', '#bfe0d2', 5, (y) => fileira(c, REMEDIOS, 9, 2.05, 0, y, 0.03, 0.2, 0.2)));
  c.em(-1.65, -1.95, 0, () => balcao(c, 5.0, { corpo: '#ffffff', tampo: VERDE, painel: '#d8f0e6', pe: ESCURO }, () => {
    computador(c, -1.6, 0); registradora(c, 1.9, -0.02, 0, ESCURO); maquininha(c, 1.5, 0.18); fileira(c, REMEDIOS, 5, 0.7, -0.6, 0, 0.1, 0.16, 0.14); c.p(ROSA, 0.14, 0.2, 0.14, 0.5, 0, 0.1).p('#ffffff', 0.08, 0.06, 0.08, 0.5, 0.2, 0.1).p('#c9a24a', 0.3, 0.04, 0.3, -2.15, 0, 0).p('#c9a24a', 0.04, 0.24, 0.04, -2.15, 0.04, 0).p('#c9a24a', 0.34, 0.03, 0.04, -2.15, 0.28, 0);
  }));
  for (const [i, x] of [-2.9, -0.65].entries()) c.em(x, 1.0, 1, () => gondola(c, 2.3, i ? ROSA : VERDE, i ? ['#ffb0c0', '#ffffff', '#c8b0e8', '#ffd45e', '#ff7a8a'] : ['#7fc8e8', '#ffffff', '#f08a2a', '#a8e0b8', '#2f63c9'], 0.95));
  c.em(4.57, -1.7, 3, () => { const cores = ['#ff7a8a', '#c8b0e8', '#ffd45e', '#7fc8e8', '#ffffff'], frasco = (y: number, z: number) => fileira(c, cores, 10, 2.2, 0, y, z, 0.2, 0.12, 0.09); estante(c, 2.4, 1.05, ROSA, '#ffd5dc', 3, (y) => frasco(y, 0.04)); c.objeto('perfumes', 'detalhe', () => { frasco(1.05, 0.07); frasco(1.05, -0.09); }); });
  c.em(4.45, 0.35, 3, () => c.objeto('balanca', 'mobiliario', () => { c.s('#e9edef', 0.5, 0.14, 0.56, 0, 0, 0.04).p('#2b2f38', 0.4, 0.02, 0.4, 0, 0.14, 0.08).p('#e9edef', 0.14, 1.1, 0.12, 0, 0.14, -0.2).p('#e0342f', 0.42, 0.42, 0.14, 0, 1.18, -0.2).p('#ffffff', 0.32, 0.32, 0.02, 0, 1.23, -0.12).p('#2b2f38', 0.03, 0.14, 0.01, 0, 1.37, -0.105); }));
  c.ponto(3.6, 0.35, 'olhar', 'Se pesar', 90);
  c.em(4.4, 2.4, 3, () => { c.objeto('medidor-de-pressao', 'mobiliario', () => { c.s('#ffffff', 0.5, 0.72, 0.5, 0.62, 0, 0).p(VERDE, 0.54, 0.04, 0.54, 0.62, 0.72, 0).p('#7fc8e8', 0.26, 0.2, 0.18, 0.62, 0.76, -0.1).p('#2b2f38', 0.12, 0.08, 0.24, 0.5, 0.76, 0.12); }); cadeira(c, VERDE); c.ponto(0, 0.62, 'sentar', 'Medir a pressão', 0, [0, 0.45, 0]); });
  for (const z of [0.3, 1.0, 1.7]) c.em(-4.5, z, 1, () => { cadeira(c, z === 1.0 ? ROSA : VERDE); c.ponto(0, 0.6, 'esperar', 'Esperar a receita', 0, [0, 0.45, 0]); });
  c.em(-4.4, 3.35, 0, () => vaso(c, '#ffffff', 1.1)); c.em(0.0, 3.2, 0, () => cesto(c, VERDE, ['#ff7a8a', '#ffffff', '#ffd45e'], 0.55));

  c.ponto(-3.2, -2.75, 'atendente', 'Ler a receita', 0).ponto(0.25, -2.75, 'caixa', 'Ficar no caixa', 0).ponto(-3.2, -1.2, 'cliente', 'Pedir remédio', 180).ponto(-1.7, -1.2, 'cliente', 'Tirar dúvida', 180).ponto(0.25, -1.2, 'pagar', 'Pagar', 180).ponto(1.2, -0.7, 'fila', 'Esperar na fila', 270).ponto(-1.77, 1.2, 'pegar', 'Pegar da gôndola', 90).ponto(3.8, -1.7, 'pegar', 'Escolher perfume', 90);
  return c.modulo({ id: 'farmacia', nome: 'Farmácia', largura: L, profundidade: P, categoria: 'Saúde', descricao: 'Balcão de receita, estantes de remédio, balança e medidor de pressão.' });
}
