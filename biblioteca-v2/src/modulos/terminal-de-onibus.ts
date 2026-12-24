import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador, freezer, maquininha, registradora, vitrineBaixa } from '../mobiliario/balcoes.ts';
import { guiches, terminalDeSaque } from '../mobiliario/agencia.ts';
import { cordaDeFila } from '../mobiliario/diversos.ts';
import { relogio } from '../mobiliario/escritorio.ts';
import { banqueta, lixeira, vaso } from '../mobiliario/mesas.ts';
import { cafeteira, salgados } from '../mobiliario/padaria.ts';
import { mala } from '../mobiliario/quarto.ts';
import { assentos, catraca, guardaVolumes, onibus, painelDePartidas, totemDePlataforma } from '../mobiliario/rodoviaria.ts';

const L = 22, P = 16, PORTA = { x: 0, largura: 2.5 }, AZUL = '#1f5fa8', ESCURO = '#16324f', AMARELO = '#ffc72e', BRANCO = '#f7f5ec', VERM = '#d8432f';
export function terminalDeOnibus(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#dfe6ea', faixa: AZUL, moldura: ESCURO, rodape: '#0d1f33' };
  laje(c, L, P, '#d8d2c4'); placas(c, L, P, '#bfb8a8', 1.6, { x0: -10.8, x1: 10.8, z0: -3.2, z1: 7.8 }); sala(c, { L, P, portas: [PORTA], tinta: t, laterais: [{ lado: 'esquerda', z: -5.3, largura: 3.6 }, { lado: 'direita', z: -5.3, largura: 3.6 }] });
  c.objeto('pista-dos-onibus', 'estrutura', () => { c.p('#5a5f68', 21.6, 0.01, 4.5, 0, 0.03, -5.5); for (let i = 0; i < 9; i++) c.p(BRANCO, 1.1, 0.006, 0.12, -9.2 + i * 2.3, 0.04, -4.05); for (let i = 0; i < 27; i++) c.p(i % 2 ? '#e0a81c' : AMARELO, 0.8, 0.012, 0.36, -10.4 + i * 0.8, 0.03, -3.0); });
  letreiro(c, 'TERMINAL TORANO', P, { x: 0, y: 2.74, altura: 0.46, fundo: AZUL, letra: BRANCO, borda: AMARELO }); nomeNaFachada(c, 'BILHETES', AMARELO, -6.0, P, 0.24); nomeNaFachada(c, 'BOA VIAGEM', AMARELO, 6.0, P, 0.24);

  // dois ônibus na pista e o painel de partidas entre eles
  c.em(-5.6, -6.05, 0, () => onibus(c, { cor: VERM, escura: '#8f2a1f', faixa: BRANCO, destino: 'CENTRO', numero: '101' })); c.em(5.4, -6.05, 0, () => onibus(c, { cor: '#2f9d70', escura: '#1a5a40', faixa: AMARELO, destino: 'PRAIA', numero: '307' }));
  painelDePartidas(c, [['101 CENTRO', '08:10'], ['307 PRAIA', '08:25'], ['42 MORRO', '08:40'], ['9 FEIRA', '09:00']], -0.1, 1.2, P);
  for (const [x, letra, cor] of [[-8.6, 'A', VERM], [2.6, 'B', '#2f9d70']] as const) c.em(x, -3.0, 0, () => totemDePlataforma(c, letra, cor)); c.ponto(-3.48, -4.5, 'embarcar', 'Subir no 101', 180).ponto(-6.2, -4.5, 'embarcar', 'Descer do 101', 180).ponto(7.52, -4.5, 'embarcar', 'Subir no 307', 180).ponto(4.8, -4.4, 'fila', 'Esperar para subir', 180).ponto(-1.6, -4.6, 'trabalhar', 'Conferir a partida', 180).ponto(1.5, -3.6, 'olhar', 'Ver o painel de partidas', 180);

  // catracas entre o saguão e a plataforma
  for (const x of [-1.9, -0.75, 0.4, 1.55]) c.em(x, -1.3, 0, () => catraca(c, AZUL)); for (const k of [-1, 1]) c.objeto('gradil', 'estrutura', () => { const x = k > 0 ? 6.35 : -6.55, w = 8.9; c.s(ESCURO, w, 0.07, 0.07, x, 0.86, -1.3).p(ESCURO, w, 0.05, 0.05, x, 0.14, -1.3); for (let i = 0; i <= 14; i++) c.p(i % 7 ? AZUL : AMARELO, i % 7 ? 0.035 : 0.1, i % 7 ? 0.7 : 0.98, i % 7 ? 0.035 : 0.1, x - w / 2 + 0.06 + i * ((w - 0.12) / 14), i % 7 ? 0.17 : 0, -1.3); }); c.ponto(-1.3, -0.45, 'entrar', 'Passar a catraca', 180).ponto(2.4, -0.5, 'vigiar', 'Olhar as catracas', 270);
  // bancos de espera na plataforma e no saguão
  c.em(-7.0, -1.75, 2, () => assentos(c, 5, VERM, BRANCO, [1])); c.em(7.0, -1.75, 2, () => assentos(c, 5, '#2f9d70', BRANCO, [3])); c.em(-3.2, 2.4, 0, () => assentos(c, 5, AZUL, AMARELO, [0, 3])); c.em(-3.2, 4.0, 0, () => assentos(c, 5, AZUL, AMARELO, [2])); c.em(3.2, 2.4, 0, () => assentos(c, 5, AZUL, AMARELO, [1, 4])); c.objeto('bagagem', 'detalhe', () => { mala(c, VERM, -5.1, 2.4, 0.04, 0.5, 0.5); mala(c, '#2f8f7a', 5.2, 2.5, 0.04, 0.4, 0.42); mala(c, '#7a4fd0', -1.2, 4.1, 0.04); c.p('#d9a35c', 0.5, 0.36, 0.4, 5.75, 0.04, 2.45).p(VERM, 0.06, 0.365, 0.41, 5.75, 0.04, 2.45); });

  // bilheteria na esquerda
  tapete(c, 'piso-da-bilheteria', '#b8d0e8', 2.4, 5.0, -9.5, 3.6, AZUL); c.em(-8.6, 3.6, 1, () => { balcao(c, 4.4, { corpo: AZUL, tampo: BRANCO, painel: '#3f7fd0', pe: ESCURO }, () => { for (const x of [-1.2, 0.3, 1.75]) computador(c, x, 0); }); guiches(c, 4.4, 3, ESCURO, AMARELO, ESCURO); for (const [i, x] of [-1.45, 0, 1.45].entries()) { c.ponto(x, -0.8, 'atendente', 'Vender passagem', 0); if (i !== 1) c.ponto(x, 0.9, 'pagar', 'Comprar passagem', 180); } c.ponto(0, 0.95, 'fila', 'Esperar na fila', 180); }); c.em(-6.7, 4.4, 0, () => cordaDeFila(c, 1.3, VERM));
  // lanchonete na direita
  tapete(c, 'piso-da-lanchonete', '#ffe0b0', 3.6, 5.2, 8.9, 3.2, VERM, 0.05); c.em(8.6, 1.9, 3, () => { vitrineBaixa(c, 2.2, '#ffffff', VERM, (_, y, z) => salgados(c, 2.0, y, z, 0.24)); }); c.em(8.6, 4.2, 3, () => balcao(c, 2.0, { corpo: VERM, tampo: BRANCO, painel: '#f0564a', pe: ESCURO }, () => { registradora(c, 0.6, 0); maquininha(c, 0.15, 0.15); cafeteira(c, -0.5, -0.05); })); c.ponto(9.6, 1.9, 'atendente', 'Esquentar o salgado', 270).ponto(9.6, 4.1, 'caixa', 'Passar um cafezinho', 270).ponto(7.7, 1.6, 'pegar', 'Pedir uma coxinha', 90).ponto(7.7, 3.6, 'pagar', 'Pagar o lanche', 90); for (const z of [4.5, 5.0]) c.em(7.75, z, 0, () => banqueta(c, AMARELO)); c.ponto(7.15, 4.75, 'beber', 'Tomar café no balcão', 90, [7.75, 0.7, 4.75]); c.em(9.9, 6.6, 3, () => freezer(c, 1.4, '#ffffff', VERM, ['#f08ab0', '#6b3a1e', '#fff3c4', '#7fd0a0']));
  // serviços na frente
  c.em(5.2, 7.3, 2, () => guardaVolumes(c, 5, [AZUL, AMARELO, '#2f9d70', VERM])); c.ponto(5.2, 6.4, 'trocar', 'Guardar a mochila', 0); c.em(-4.4, 7.2, 2, () => terminalDeSaque(c, AZUL, AMARELO)); c.ponto(-4.4, 6.3, 'cliente', 'Tirar dinheiro', 0); c.em(-2.3, 7.2, 0, () => vaso(c, AZUL, 1.2)); c.em(2.3, 7.2, 0, () => vaso(c, AZUL, 1.2)); c.em(-6.0, 7.3, 0, () => lixeira(c, '#2f9d50')); c.em(4.6, -1.9, 0, () => lixeira(c, '#2f9d50')); relogio(c, 9.6, 2.1, P, AZUL, 0.3); c.em(-9.8, 7.1, 0, () => vaso(c, VERM, 1.1));
  return c.modulo({ id: 'terminal-de-onibus', nome: 'Terminal de ônibus', largura: L, profundidade: P, categoria: 'Transporte', descricao: 'Dois ônibus na pista, painel de partidas, catracas, guichês, bancos e lanchonete.' });
}
