import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { escrever } from '../estrutura/letras.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { caixote, estante, fileira, geladeira, gondola, vitrineBaixa } from '../mobiliario/balcoes.ts';
import { banca, carrinhoDeCompras, checkout } from '../mobiliario/diversos.ts';

const L = 16, P = 12, ENTRA = { x: -5.2, largura: 2.4 }, SAI = { x: 5.4, largura: 2.4 };
const MERCEARIA = ['#d8352a', '#f2c230', '#2f63c9', '#f4f1e6', '#2f9d50', '#f08a2a'], LIMPEZA = ['#3f8fd0', '#7fd0a0', '#f08ab0', '#7c4fb0', '#fffdf4', '#f2c230'];
const BEBIDAS = ['#2f7a4a', '#d8352a', '#f08a2a', '#5b3216', '#6fc0e6', '#fffdf4'];
export function supermercado(): Modulo {
  const c = new Caneta(), verde = '#1f8f5a', amarelo = '#ffd23f';
  laje(c, L, P, '#f5f1e6'); placas(c, L, P, '#d9d3c2', 1.3);
  sala(c, { L, P, portas: [ENTRA, SAI], tinta: { parede: '#f7ecca', faixa: verde, moldura: '#14613d', rodape: '#0f4a2e' } });
  folhasAbertas(c, '#14613d', ENTRA, P); folhasAbertas(c, '#14613d', SAI, P);
  letreiro(c, 'MERCADO BAIRRO BOM', P, { x: -0.8, altura: 0.42, y: 2.42, fundo: verde, letra: '#fffdf4', borda: amarelo }); nomeNaFachada(c, 'MERCADO', '#fffdf4', 0, P, 0.24);
  tapete(c, 'capacho', '#2f3640', 2.0, 0.8, ENTRA.x, 5.1, amarelo); tapete(c, 'capacho', '#2f3640', 2.0, 0.8, SAI.x, 5.1, amarelo);
  tapete(c, 'faixa-de-setor', '#cfe8c4', 3.4, 7.0, -6.05, -1.6);

  // fundo: açougue, frios e bebidas geladas
  const carne = (y: number, z: number) => fileira(c, ['#c8323a', '#e0565a', '#a82630', '#f0a0a0'], 8, 2.6, 0, y, z, 0.09, 0.24, 0.05), frios = (y: number, z: number) => fileira(c, ['#f2c24a', '#f6dfa0', '#f0a0a0', '#fffdf4'], 7, 2.6, 0, y, z, 0.12, 0.22, 0.06);
  c.em(-3.05, -4.65, 0, () => vitrineBaixa(c, 2.8, '#f4f7f7', '#c8362a', (_n, y, z) => carne(y, z)));
  c.em(-0.2, -4.65, 0, () => vitrineBaixa(c, 2.8, '#f4f7f7', '#2f63c9', (_n, y, z) => frios(y, z)));
  quadro(c, 1.9, 0.46, -3.05, 1.62, P, '#8f2a1f', '#d8352a', (z) => escrever(c, 'CARNES', '#fffdf4', 0.22, -3.05, 1.74, z)); quadro(c, 1.9, 0.46, -0.2, 1.62, P, '#1d3f80', '#2f63c9', (z) => escrever(c, 'FRIOS', '#fffdf4', 0.22, -0.2, 1.74, z));
  c.objeto('ganchos', 'detalhe', () => c.naParede('fundo', () => { for (let i = 0; i < 4; i++) c.p('#c3cad0', 0.03, 0.12, 0.03, -3.8 + i * 0.5, 1.5, -5.7).p(i % 2 ? '#a82630' : '#c8523a', 0.17, 0.34, 0.12, -3.8 + i * 0.5, 1.16, -5.7); }));
  for (const [i, x] of [3.2, 4.85, 6.5].entries()) c.em(x, -5.48, 0, () => geladeira(c, ['#d8352a', '#f4f7f7', '#2f63c9'][i], ['#fff3d4', verde, '#fff3d4'][i], 2, BEBIDAS));

  // corredores
  for (const [i, x] of [-3.2, -1.0, 1.2, 3.4].entries()) c.em(x, -1.15, 1, () => gondola(c, 3.8, ['#c8362a', '#f08a2a', '#2f63c9', '#1f8f5a'][i], i < 2 ? MERCEARIA : i === 2 ? LIMPEZA : BEBIDAS));
  // hortifruti
  c.em(-7.3, -3.3, 1, () => banca(c, 2.4, '#a9683a', ['#d8352a', '#f08a2a', '#5fae3f', '#f2c230', '#7c2f8f', '#e8a23a', '#2f8f4e', '#c8523a']));
  c.em(-7.3, -0.7, 1, () => banca(c, 2.4, '#a9683a', ['#2f8f4e', '#e8623a', '#8a5a30', '#8fc04a', '#f2c230', '#d8352a', '#f7e6b8', '#6aa84a']));
  c.em(-5.15, -1.7, 1, () => c.objeto('ilha-de-caixotes', 'mobiliario', () => { caixote(c, '#c98a4a', ['#f2c230', '#e8c040'], 0.8, 0.6); c.em(0.85, 0, 0, () => caixote(c, '#b8793f', ['#5fae3f', '#2f8f4e'], 0.8, 0.6)); c.em(-0.85, 0, 0, () => caixote(c, '#b8793f', ['#d8352a', '#e8623a'], 0.8, 0.6)); }));
  // parede direita e ilha de oferta
  for (const [i, z] of [-3.0, -0.3].entries()) c.em(7.58, z, 3, () => { estante(c, 2.5, 1.0, i ? '#2f63c9' : '#c8362a', '#c9c2b0', 2, (y) => fileira(c, i ? LIMPEZA : MERCEARIA, 6, 2.3, 0, y, 0.03, 0.32, 0.24)); c.objeto('produtos', 'detalhe', () => fileira(c, i ? LIMPEZA : MERCEARIA, 9, 2.4, 0, 1.0, 0, 0.3, 0.24)); });
  c.em(5.5, -1.5, 0, () => c.objeto('piramide-de-latas', 'mobiliario', () => { c.s('#d8352a', 1.1, 0.2, 1.1, 0, 0, 0); for (let n = 0; n < 4; n++) { const q = 4 - n, l = 0.24; for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) if (i === 0 || j === 0 || i === q - 1 || j === q - 1) c.p((i + j + n) % 2 ? '#f2c230' : '#d8352a', 0.2, 0.22, 0.2, (i - (q - 1) / 2) * l, 0.2 + n * 0.23, (j - (q - 1) / 2) * l); } c.p(amarelo, 0.5, 0.3, 0.03, 0, 1.12, 0.0); }));
  // frente
  for (const [i, x] of [-1.7, 0.6, 2.9].entries()) c.em(x, 3.3, 0, () => { checkout(c, verde, ['#d8352a', '#f08a2a', '#2f63c9'][i]); c.ponto(-0.68, 0.3, 'caixa', `Ficar no caixa ${i + 1}`, 90).ponto(0.68, 0.45, 'pagar', `Pagar no caixa ${i + 1}`, 270).ponto(0.68, -1.3, 'fila', `Fila do caixa ${i + 1}`, 0); });
  for (const z of [2.5, 3.35, 4.2]) c.em(-7.35, z, 0, () => carrinhoDeCompras(c, '#d8352a'));
  c.em(5.7, 1.3, 1, () => carrinhoDeCompras(c, '#d8352a', ['#f2c230', '#2f9d50', '#d8352a', '#fffdf4', '#2f63c9']));
  c.em(7.45, 3.3, 3, () => c.objeto('maquina-de-bolinhas', 'detalhe', () => { for (const x of [-0.4, 0.4]) c.s('#d8352a', 0.4, 0.62, 0.4, x, 0, 0).p('#fff3d4', 0.36, 0.34, 0.36, x, 0.62, 0).p('#d8352a', 0.42, 0.08, 0.42, x, 0.96, 0).p('#7fd0e6', 0.38, 0.1, 0.38, x, 0.68, 0).p('#f2c230', 0.385, 0.08, 0.385, x, 0.82, 0); }));

  c.ponto(-3.0, -5.4, 'atendente', 'Atender no açougue', 0).ponto(-0.2, -5.4, 'atendente', 'Atender nos frios', 0).ponto(-3.0, -3.75, 'cliente', 'Pedir carne', 180).ponto(-0.2, -3.75, 'cliente', 'Pedir frios', 180);
  for (const x of [-2.1, 0.1, 2.3]) c.ponto(x, -1.9, 'pegar', 'Pegar da gôndola', 90).ponto(x, 0.1, 'pegar', 'Pegar da gôndola', 270);
  c.ponto(-6.3, -3.3, 'pegar', 'Escolher fruta', 270).ponto(-6.3, -0.7, 'pegar', 'Escolher verdura', 270).ponto(4.85, -4.6, 'pegar', 'Pegar bebida', 180).ponto(6.5, -4.6, 'pegar', 'Pegar bebida', 180).ponto(6.8, -0.3, 'pegar', 'Pegar da estante', 90).ponto(5.5, -0.5, 'olhar', 'Olhar a oferta', 180).ponto(-6.5, 3.35, 'pegar', 'Pegar carrinho', 270).ponto(6.75, 3.3, 'olhar', 'Comprar bolinha', 90);
  return c.modulo({ id: 'supermercado', nome: 'Supermercado', largura: L, profundidade: P, categoria: 'Comércio', descricao: 'Quatro corredores, hortifruti, açougue, geladeiras e três caixas.' });
}
