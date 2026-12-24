import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, maquininha, registradora } from '../mobiliario/balcoes.ts';
import { fliperama } from '../mobiliario/bar.ts';
import { cadeiraDeBarbeiro, espelho, lavatorio, poste } from '../mobiliario/barbearia.ts';
import { sofa, vaso } from '../mobiliario/mesas.ts';

const L = 9, P = 7, PORTA = { x: 2.2, largura: 1.6 }, PETROLEO = '#17404a', COBRE = '#c9783a', VERMELHO = '#b8322a';
export function barbearia(): Modulo {
  const c = new Caneta();
  laje(c, L, P, '#f4efe2'); xadrez(c, L, P, '#2f3a40', 0.72);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: '#d9a441', faixa: PETROLEO, moldura: '#3a2218', rodape: '#1a1412' } });
  folhasAbertas(c, '#3a2218', PORTA, P); letreiro(c, 'NAVALHA', P, { x: -1.0, y: 2.42, altura: 0.44, fundo: PETROLEO, letra: '#fff3d4', borda: COBRE }); nomeNaFachada(c, 'BARBEARIA', '#fff3d4', -1.6, P, 0.2);
  tapete(c, 'tapete', VERMELHO, 2.5, 2.3, -2.6, 1.75, '#e9b44c');

  c.em(-1.0, -3.08, 0, () => c.objeto('bancada-de-espelhos', 'mobiliario', () => {
    c.s('#5a3220', 5.7, 0.2, 0.42, 0, 0.62, 0).p('#efe6d6', 5.76, 0.05, 0.46, 0, 0.82, 0); for (const x of [-2.6, -0.95, 0.95, 2.6]) c.p('#3a2218', 0.1, 0.62, 0.36, x, 0, 0);
    for (const x of [-1.9, 0, 1.9]) c.p('#7fc8e8', 0.07, 0.18, 0.07, x - 0.5, 0.87, 0).p('#b8322a', 0.07, 0.14, 0.07, x - 0.38, 0.87, 0.04).p('#fffdf4', 0.09, 0.1, 0.09, x + 0.42, 0.87, 0).p('#2b2f38', 0.05, 0.05, 0.18, x + 0.2, 0.87, 0.06).p('#c9a24a', 0.07, 0.2, 0.07, x + 0.56, 0.87, -0.04);
  }));
  for (const [i, x] of [-2.9, -1.0, 0.9].entries()) {
    c.em(x, -3.275, 0, () => espelho(c, 1.15, 1.2, 1.02, '#3a2218'));
    c.em(x, -1.6, 2, () => cadeiraDeBarbeiro(c, [VERMELHO, PETROLEO, VERMELHO][i], '#e8dcc0'));
    c.ponto(x + 0.82, -1.5, 'trabalhar', 'Cortar cabelo', 270).ponto(x, -0.75, 'sentar', 'Sentar para o corte', 180, [x, 0.59, -1.6]);
  }
  c.em(3.45, -2.62, 0, () => lavatorio(c, '#ffffff', PETROLEO)); c.ponto(2.75, -2.1, 'trabalhar', 'Lavar cabelo', 90);
  quadro(c, 0.8, 0.95, 3.3, 1.25, P, '#3a2218', '#f4e3c4', (z) => c.p('#3a2218', 0.34, 0.36, 0.01, 3.3, 1.5, z).p('#d98a5a', 0.24, 0.22, 0.012, 3.3, 1.56, z + 0.004).p('#3a2218', 0.24, 0.1, 0.012, 3.3, 1.54, z + 0.012).p(VERMELHO, 0.5, 0.08, 0.01, 3.3, 2.0, z));
  c.em(3.2, 0.35, 3, () => balcao(c, 1.5, { corpo: PETROLEO, tampo: '#5a3220', painel: COBRE, prof: 0.5 }, () => { registradora(c, -0.35, -0.02, 0, COBRE); maquininha(c, 0.1, 0.1); c.p('#fffdf4', 0.1, 0.16, 0.1, 0.5, 0, 0).p('#b8322a', 0.03, 0.12, 0.03, 0.5, 0.16, 0); }));
  c.ponto(3.92, 0.35, 'caixa', 'Ficar no caixa', 270).ponto(2.45, 0.35, 'pagar', 'Pagar', 90);
  c.em(-3.85, 1.75, 1, () => { sofa(c, 2.1, '#7a3b22', '#a9582f'); for (const x of [-0.5, 0.5]) c.ponto(x, 0.72, 'esperar', 'Esperar a vez', 0, [x, 0.47, 0.1]); });
  c.em(-2.2, 1.75, 1, () => c.objeto('mesa-de-centro', 'mobiliario', () => c.s('#5a3220', 1.0, 0.06, 0.5, 0, 0.34, 0).p('#3a2218', 0.8, 0.34, 0.08, 0, 0, 0).p('#e8415a', 0.24, 0.015, 0.3, -0.25, 0.4, 0.02).p('#3f8fd0', 0.24, 0.015, 0.3, 0.05, 0.4, -0.02).p('#fffdf4', 0.16, 0.006, 0.08, 0.05, 0.415, 0.05).p('#ffffff', 0.09, 0.08, 0.09, 0.36, 0.4, 0)));
  c.em(-3.9, -0.15, 1, () => fliperama(c, '#5b3fb0', '#e8415a', '#1f3f8f'));
  c.em(0.75, 2.95, 0, () => poste(c)); c.em(3.95, 2.9, 0, () => vaso(c, COBRE, 1.15));
  c.ponto(0.3, 0.6, 'olhar', 'Palpitar no corte', 180).ponto(-0.9, 2.4, 'esperar', 'Esperar em pé', 180);
  return c.modulo({ id: 'barbearia', nome: 'Barbearia', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Três cadeiras no espelho, lavatório, sofá de espera e fliperama.' });
}
