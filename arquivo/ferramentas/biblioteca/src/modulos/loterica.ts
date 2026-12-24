import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { escrever } from '../estrutura/letras.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, maquininha } from '../mobiliario/balcoes.ts';
import { cordaDeFila } from '../mobiliario/diversos.ts';
import { banco, lixeira } from '../mobiliario/mesas.ts';

const L = 9, P = 7, PORTA = { x: -2.6, largura: 1.7 }, ROXO = '#6a2f8f', AMARELO = '#ffcf33', ROSA = '#e8417a';
const SORTE = ['#d8352a', '#2f9d50', '#2f63c9', '#f08a2a', '#7c4fb0', '#1fa3a0'];
export function loterica(): Modulo {
  const c = new Caneta();
  laje(c, L, P, '#efe9f3'); placas(c, L, P, '#d6cce0', 0.86);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: '#fff0b8', faixa: ROXO, moldura: '#43195e', rodape: '#2d1040' } });
  folhasAbertas(c, '#43195e', PORTA, P); letreiro(c, 'SORTE GRANDE', P, { x: 0, y: 2.42, altura: 0.42, fundo: ROXO, letra: AMARELO, borda: AMARELO }); nomeNaFachada(c, 'LOTÉRICA', AMARELO, 1.7, P, 0.19);
  tapete(c, 'caminho-da-fila', '#d9b8ea', 5.9, 2.9, -1.1, 0.55, ROXO);

  // painel do sorteio
  quadro(c, 5.0, 0.95, -1.0, 1.2, P, '#43195e', '#ffffff', (z) => ['07', '13', '22', '34', '45', '58'].forEach((n, i) => { const x = -3.05 + i * 0.82; c.em(x, z, 0, () => { c.roda(SORTE[i], 0.31, 0.02, 0, 1.675, 0.005, 'z', 2); escrever(c, n, '#ffffff', 0.24, 0, 1.555, 0.022, 0.015); }); }));
  // guichês
  c.em(-1.0, -1.75, 0, () => {
    balcao(c, 6.4, { corpo: ROXO, tampo: AMARELO, painel: '#8a4fb0', pe: '#2d1040' }, () => { for (const x of [-2.4, -0.8, 0.8, 2.4]) { computador(c, x + 0.3, 0.0); maquininha(c, x - 0.3, 0.22, 0, ROSA); } });
    c.objeto('guiche', 'estrutura', () => { for (let i = 0; i <= 4; i++) c.p('#43195e', 0.07, 0.62, 0.36, -3.2 + i * 1.6 + (i === 0 ? 0.035 : i === 4 ? -0.035 : 0), 0.94, 0.06); c.p('#43195e', 6.4, 0.07, 0.1, 0, 1.56, 0.2); for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6; c.vidro(1.5, 0.42, 0.02, x, 1.14, 0.2).p(AMARELO, 0.3, 0.26, 0.05, x, 1.63, 0.2); escrever(c, String(i + 1), ROXO, 0.18, x, 1.67, 0.23, 0.02); } });
  });
  ['Registrar aposta', 'Pagar prêmio', 'Receber conta', 'Atender'].forEach((n, i) => c.ponto(-3.4 + i * 1.6, -2.55, 'atendente', n, 0).ponto(-3.4 + i * 1.6, -0.95, 'cliente', 'Fazer a aposta', 180));
  // fila em zigue-zague
  c.em(-0.55, -0.15, 0, () => cordaDeFila(c, 4.2, ROSA)); c.em(-1.5, 0.95, 0, () => cordaDeFila(c, 4.4, ROSA));
  c.ponto(-1.9, 0.4, 'fila', 'Esperar na fila', 270).ponto(-0.4, 0.4, 'fila', 'Esperar na fila', 270).ponto(1.1, 0.4, 'fila', 'Esperar na fila', 270).ponto(1.25, 1.5, 'fila', 'Entrar na fila', 180);
  // mesas de preencher volante
  for (const [i, z] of [-0.3, 1.3].entries()) c.em(3.9, z, 3, () => { c.objeto('mesa-de-aposta', 'mobiliario', () => { c.s(ROXO, 1.2, 0.06, 0.6, 0, 0.92, 0).p('#43195e', 0.9, 0.92, 0.12, 0, 0, 0).p('#43195e', 1.0, 0.05, 0.5, 0, 0, 0); for (const x of [-0.38, 0, 0.38]) c.p(['#ffffff', '#ffd5e4', '#d8f0c8'][Math.round(x * 3) + 1], 0.24, 0.012, 0.32, x, 0.98, 0.06).p(SORTE[(i + Math.round(x * 3) + 1) % 6], 0.24, 0.006, 0.07, x, 0.992, -0.06).p('#2f63c9', 0.02, 0.02, 0.16, x + 0.17, 0.98, 0.1); }); c.ponto(-0.25, 0.68, 'apostar', 'Preencher o volante', 180); });
  c.em(3.75, -2.95, 0, () => c.objeto('caixa-eletronico', 'mobiliario', () => { c.s('#2f63c9', 0.8, 1.45, 0.62, 0, 0, 0).p('#ffffff', 0.7, 0.18, 0.02, 0, 1.22, 0.32).p('#17202b', 0.46, 0.3, 0.02, 0, 0.86, 0.32).p('#7fe0d0', 0.38, 0.22, 0.01, 0, 0.9, 0.334).p('#c3cad0', 0.5, 0.05, 0.18, 0, 0.74, 0.38).p('#17202b', 0.4, 0.05, 0.02, 0, 0.5, 0.32).p(AMARELO, 0.86, 0.07, 0.66, 0, 1.45, 0); })); c.ponto(3.75, -2.25, 'pegar', 'Sacar dinheiro', 180);
  c.em(1.6, 2.95, 2, () => { banco(c, 2.0, AMARELO, '#43195e'); for (const x of [-0.5, 0.5]) c.ponto(x, 0.6, 'esperar', 'Conferir o bilhete', 0, [x, 0.47, 0]); });
  c.em(3.95, 2.95, 0, () => lixeira(c, ROSA));
  // globo de bolinhas
  c.em(-4.0, 2.95, 0, () => c.objeto('globo-da-sorte', 'detalhe', () => { c.s('#43195e', 0.46, 0.7, 0.46, 0, 0, 0).p(AMARELO, 0.52, 0.05, 0.52, 0, 0.7, 0); for (let n = 0; n < 4; n++) for (let i = 0; i < 4; i++) c.p(SORTE[(n * 3 + i) % 6], 0.13, 0.12, 0.13, (i % 2 ? 0.08 : -0.08) * (n % 3 ? 1.3 : 0.9), 0.78 + n * 0.12, (i < 2 ? 0.08 : -0.08) * (n % 3 ? 1.3 : 0.9)); c.p('#c9a24a', 0.42, 0.03, 0.42, 0, 1.27, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) c.p('#c9a24a', 0.025, 0.52, 0.025, x * 0.2, 0.75, z * 0.2); }));
  return c.modulo({ id: 'loterica', nome: 'Lotérica', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Quatro guichês, fila com corda, mesas de aposta e o painel do sorteio.' });
}
