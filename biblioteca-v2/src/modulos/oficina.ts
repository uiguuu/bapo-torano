import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, estante, fileira } from '../mobiliario/balcoes.ts';
import { cadeira, lixeira } from '../mobiliario/mesas.ts';
import { balanceadora, bancada, carrinhoDeFerramentas, compressor, elevador, guincho, painelDeFerramentas, pilhaDePneus, tambor } from '../mobiliario/oficina.ts';
import { carro, moto } from '../mobiliario/veiculos.ts';
import { extintor } from '../mobiliario/diversos.ts';

const L = 14, P = 10, V1 = { x: -3.4, largura: 3.4 }, V2 = { x: 1.9, largura: 3.4 }, AZUL = '#27496d', LARANJA = '#f07a2a', AMARELO = '#f2c230';
export function oficina(): Modulo {
  const c = new Caneta();
  laje(c, L, P, '#b4b2aa'); placas(c, L, P, '#a19f97', 1.7);
  sala(c, { L, P, vitrine: false, portas: [V1, V2], tinta: { parede: '#d5dadd', faixa: AZUL, moldura: LARANJA, rodape: '#1a2f47' } });
  letreiro(c, 'AUTO TRANCO', P, { x: 0, y: 2.42, altura: 0.42, fundo: AZUL, letra: '#fff6dd', borda: LARANJA }); nomeNaFachada(c, 'OFICINA', '#fff6dd', 5.6, P, 0.2);
  for (const v of [V1, V2]) {
    tapete(c, 'vaga', '#8d8f90', 3.2, 5.6, v.x, -0.3, AMARELO);
    c.objeto('faixa-zebrada', 'detalhe', () => { for (let i = 0; i < 9; i++) c.p(i % 2 ? '#2b2f38' : AMARELO, 0.35, 0.008, 0.3, v.x - 1.4 + i * 0.35, 0.036, 3.9); });
  }
  c.objeto('mancha-de-oleo', 'detalhe', () => c.disco('#4a4c50', 0.5, 0.004, -3.1, 0.054, 1.5, 3).disco('#4a4c50', 0.24, 0.004, 2.5, 0.054, 2.0, 2));

  c.em(-3.4, -0.5, 1, () => { elevador(c, LARANJA, 1.42); carro(c, { cor: '#3aa08a', escura: '#1f5f52', altura: 1.5 }); });
  c.em(1.9, -0.35, 1, () => carro(c, { cor: '#e8dcc0', escura: '#a8977a', capo: true, semRoda: 3 }));
  c.objeto('roda-solta', 'detalhe', () => c.disco('#26272d', 0.31, 0.2, 0.55, 0, 1.95, 3).disco('#d5dbdf', 0.17, 0.02, 0.55, 0.2, 1.95)); c.objeto('macaco', 'detalhe', () => c.p('#d8352a', 0.3, 0.08, 0.3, 0.95, 0.05, 0.63).p('#c3cad0', 0.1, 0.12, 0.1, 0.95, 0.13, 0.63));

  c.em(-5.35, -4.4, 0, () => bancada(c, 2.4, AZUL, '#a9683a')); c.em(-5.35, -4.76, 0, () => painelDeFerramentas(c, 2.4, 1.2, '#e9d9b8'));
  c.em(-2.6, -4.4, 0, () => bancada(c, 2.2, '#d8432f', '#8d949a')); c.em(-2.6, -4.76, 0, () => painelDeFerramentas(c, 2.2, 1.2, '#e9d9b8'));
  c.em(-0.5, -4.4, 0, () => balanceadora(c, '#d8432f'));
  c.em(2.1, -4.57, 0, () => estante(c, 2.4, 1.62, LARANJA, '#8a8f96', 4, (y, n) => (n % 2 ? fileira(c, ['#d8352a', '#f2c230', '#2f63c9', '#2b2f38', '#2f9d50'], 8, 2.2, 0, y, 0.03, 0.25, 0.24) : fileira(c, ['#c98a4a', '#b8793f', '#d8a868'], 5, 2.2, 0, y, 0.03, 0.26, 0.28))));
  c.em(4.35, -4.5, 0, () => compressor(c, '#2f63c9')); c.em(5.6, -4.4, 0, () => tambor(c, '#2f8f63')); c.em(6.3, -4.4, 0, () => tambor(c, '#d8352a')); extintor(c, P, 3.6);
  quadro(c, 1.5, 0.8, 5.4, 1.35, P, '#2b2f38', '#fffdf4', (z) => { c.p('#d8352a', 1.3, 0.16, 0.01, 5.4, 1.9, z); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.p((i + j) % 4 ? '#c3cad0' : LARANJA, 0.2, 0.1, 0.01, 4.97 + i * 0.29, 1.46 + j * 0.14, z); });

  for (const [n, z] of [[5, 0.4], [4, 1.15], [3, 1.9]] as const) c.em(-6.4, z, 0, () => pilhaDePneus(c, n));
  c.em(-0.75, -1.2, 1, () => carrinhoDeFerramentas(c, '#d8352a')); c.em(5.0, -2.2, 0, () => guincho(c, AMARELO)); c.em(5.9, -0.2, 1, () => moto(c, '#d8432f'));
  c.em(5.55, 1.9, 0, () => balcao(c, 2.1, { corpo: AZUL, tampo: '#e9d9b8', painel: '#35608f' }, () => { computador(c, -0.3, -0.02); c.p('#f2c230', 0.26, 0.03, 0.2, 0.5, 0, 0.1).p('#fffdf4', 0.22, 0.02, 0.28, 0.12, 0, 0.12); }));
  for (const z of [3.35, 4.05]) c.em(6.45, z, 3, () => { cadeira(c, LARANJA); c.ponto(0, 0.6, 'esperar', 'Esperar o conserto', 0, [0, 0.45, 0]); });
  c.em(4.25, 4.45, 0, () => lixeira(c, '#2b2f38'));

  c.ponto(-3.4, -0.4, 'mecanico', 'Trabalhar embaixo do carro', 180).ponto(1.9, -2.6, 'mecanico', 'Mexer no motor', 0).ponto(3.15, 0.75, 'mecanico', 'Conferir a lateral', 270).ponto(0.45, 1.15, 'mecanico', 'Trocar a roda', 90).ponto(-5.4, -3.6, 'trabalhar', 'Usar a bancada', 180).ponto(-2.6, -3.6, 'trabalhar', 'Usar a morsa', 180).ponto(-0.4, -3.65, 'trabalhar', 'Balancear roda', 180).ponto(5.6, 1.2, 'caixa', 'Fazer o orçamento', 0).ponto(5.5, 2.65, 'cliente', 'Reclamar do preço', 180).ponto(-5.6, 1.15, 'pegar', 'Escolher pneu', 270).ponto(5.15, 0.1, 'olhar', 'Olhar a moto', 90);
  return c.modulo({ id: 'oficina', nome: 'Oficina mecânica', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Carro no elevador, outro de capô aberto, pneus, bancadas e balcão.' });
}
