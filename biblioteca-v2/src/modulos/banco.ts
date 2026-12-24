import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { barrasDeOuro, detectorDeMetais, guiches, painelDeSenha, porquinho, portaDeCofre, sacosDeDinheiro, terminalDeSaque } from '../mobiliario/agencia.ts';
import { balcao, computador, estante } from '../mobiliario/balcoes.ts';
import { cordaDeFila } from '../mobiliario/diversos.ts';
import { arquivoDeAco, atendimento, impressora, papeis, relogio, telefone } from '../mobiliario/escritorio.ts';
import { banco as assento, cadeira, lixeira, vaso } from '../mobiliario/mesas.ts';
import { grade } from '../mobiliario/seguranca.ts';

const L = 16, P = 12, PORTA = { x: -1.6, largura: 2.0 }, VERDE = '#1f6f5a', ESCURO = '#0f3f34', LIMAO = '#c8e04a', CREME = '#fbf6e6';
export function agenciaBancaria(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#eef3dc', faixa: VERDE, moldura: ESCURO, rodape: '#0a2b24' };
  laje(c, L, P, '#e9e6da'); placas(c, L, P, '#cfccbd', 1.2); sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'BANCO CENTAVO', P, { x: -1.8, y: 2.42, altura: 0.46, fundo: VERDE, letra: LIMAO, borda: LIMAO }); nomeNaFachada(c, 'ABERTO 10-16', LIMAO, 4.0, P, 0.18);

  // guichês e fila
  c.em(-3.0, -3.0, 0, () => { balcao(c, 7.2, { corpo: VERDE, tampo: CREME, painel: '#2f8a70', pe: ESCURO }, () => { for (const x of [-2.7, -0.9, 0.9, 2.7]) { computador(c, x + 0.35, 0); c.p('#8fd06a', 0.2, 0.06, 0.11, x - 0.3, 0, 0.05).p('#fffdf4', 0.05, 0.068, 0.125, x - 0.3, 0, 0.05); } }); guiches(c, 7.2, 4, ESCURO, LIMAO, ESCURO); });
  ['Contar dinheiro', 'Pagar aposentadoria', 'Trocar moedas', 'Abrir conta'].forEach((n, i) => c.ponto(-5.7 + i * 1.8, -3.9, 'atendente', n, 0).ponto(-5.7 + i * 1.8, -2.1, i % 2 ? 'pagar' : 'cliente', ['Depositar o salário', 'Pagar o boleto', 'Trocar uma nota', 'Pagar a prestação'][i], 180));
  painelDeSenha(c, 'A 042', -5.6, 1.4, P); painelDeSenha(c, 'P 007', -2.6, 1.4, P, '#7dff9a'); relogio(c, 0.2, 1.75, P); c.em(0.2, -5.45, 0, () => arquivoDeAco(c, 2, '#a8b8a0')); c.em(-7.3, -5.4, 0, () => vaso(c, LIMAO, 1.1));
  tapete(c, 'caminho-da-fila', '#cfe0a8', 5.6, 2.4, -3.2, -0.25, VERDE); c.em(-3.0, -0.75, 0, () => cordaDeFila(c, 4.4, '#d8352a')); c.em(-3.8, 0.35, 0, () => cordaDeFila(c, 3.4, '#d8352a')); for (const x of [-4.8, -3.4, -2.0]) c.ponto(x, -0.2, 'fila', 'Esperar na fila', 270); c.ponto(-1.2, 0.5, 'fila', 'Pegar o fim da fila', 180);

  // cofre
  c.objeto('piso-do-cofre', 'estrutura', () => c.p('#7f8b92', 5.0, 0.012, 3.5, 5.2, 0.031, -4.05)); portaDeCofre(c, 5.2, 1.22, P); divisoria(c, t, 3.4, 2.65, -4.1, true); c.em(6.55, -2.35, 0, () => grade(c, 2.5, 1.5)); c.em(3.4, -2.35, 0, () => grade(c, 1.36, 1.5));
  c.em(7.45, -4.0, 3, () => estante(c, 2.6, 1.3, '#5a6570', '#46505c', 3, (y, n) => { for (let i = 0; i < 5; i++) c.p(['#8fd06a', '#7ac05a'][(i + n) % 2], 0.3, 0.2, 0.22, -0.95 + i * 0.47, y, 0.03).p('#fffdf4', 0.09, 0.21, 0.236, -0.95 + i * 0.47, y, 0.03); })); c.em(3.4, -5.2, 0, () => barrasDeOuro(c)); c.em(5.2, -5.15, 0, () => sacosDeDinheiro(c, 3)); c.ponto(4.1, -4.2, 'trabalhar', 'Conferir o ouro', 180).ponto(6.6, -4.6, 'pegar', 'Guardar o malote', 90).ponto(2.0, -2.2, 'vigiar', 'Vigiar o cofre', 0);

  // autoatendimento
  tapete(c, 'piso-do-autoatendimento', '#bcd8c8', 2.0, 4.8, -6.3, 3.2, VERDE); for (const z of [1.45, 2.7, 3.95]) c.em(-7.45, z, 1, () => terminalDeSaque(c, z === 2.7 ? LIMAO : VERDE, z === 2.7 ? VERDE : LIMAO)); divisoria(c, t, 2.2, -4.6, 4.6, true, true);
  // gerência
  tapete(c, 'tapete-da-gerencia', '#2f8a70', 4.6, 6.2, 5.3, 2.2, LIMAO); for (const [i, z] of [0.4, 3.6].entries()) c.em(5.7, z, 0, () => atendimento(c, { w: 1.8, cor: '#8c4f2b', tampo: '#c98248', cadeira: ESCURO, visita: i ? '#d8352a' : '#f2a52a', nome: i ? 'Oferecer empréstimo' : 'Aprovar o crédito', assunto: i ? 'Pedir empréstimo' : 'Negociar a dívida' }, cadeira, () => { computador(c, 0.5, 0); papeis(c, 0, 0.1); if (i) impressora(c, -0.55, 0); else telefone(c, -0.55, 0); }));
  c.em(7.5, 5.4, 0, () => vaso(c, LIMAO, 1.15)); c.em(7.6, 2.0, 0, () => vaso(c, LIMAO, 1.0)); divisoria(c, t, 1.6, 2.7, 4.9, true, true);
  // entrada
  c.em(PORTA.x, 4.35, 0, () => detectorDeMetais(c, 1.7)); c.ponto(-0.25, 3.7, 'vigiar', 'Pedir para tirar as chaves', 270); c.em(1.2, 1.6, 0, () => porquinho(c)); c.ponto(1.2, 2.5, 'olhar', 'Guardar moeda no porquinho', 180); c.em(1.2, 5.35, 2, () => { assento(c, 2.0, VERDE, ESCURO); for (const x of [-0.5, 0.5]) c.ponto(x, 0.62, 'esperar', 'Esperar o gerente', 0, [x, 0.47, 0]); }); c.em(-3.1, 5.4, 0, () => lixeira(c, LIMAO));
  return c.modulo({ id: 'banco', nome: 'Banco', largura: L, profundidade: P, categoria: 'Serviços', descricao: 'Quatro guichês, cofre com barras de ouro, autoatendimento, gerência e detector na porta.' });
}
