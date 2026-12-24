import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { painelDeSenha } from '../mobiliario/agencia.ts';
import { balcao, computador, geladeira } from '../mobiliario/balcoes.ts';
import { pipoqueira } from '../mobiliario/cinema.ts';
import { cordaDeFila } from '../mobiliario/diversos.ts';
import { papeis } from '../mobiliario/escritorio.ts';
import { armarios, bebedouro, sacoDePancada } from '../mobiliario/ginastica.ts';
import { arquibancada, canto, cinturao, gongo, ringue } from '../mobiliario/luta.ts';
import { banco, cadeira, lixeira, mesa } from '../mobiliario/mesas.ts';
import { maca } from '../mobiliario/saude.ts';

const L = 20, P = 16, PORTA = { x: 0, largura: 2.4 }, VERMELHO = '#d8302a', AZUL = '#2f63c9', NOITE = '#241c34', OURO = '#ffd23f';
export function arenaDeLuta(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#d9a07a', faixa: '#8c2430', moldura: NOITE, rodape: '#140f1f' };
  laje(c, L, P, '#5a5468'); placas(c, L, P, '#514b5e', 1.6); sala(c, { L, P, portas: [PORTA], tinta: t, vitrine: false }); folhasAbertas(c, NOITE, PORTA, P);
  letreiro(c, 'ARENA DO TRANCO', P, { x: 0, y: 2.5, altura: 0.5, fundo: VERMELHO, letra: OURO, borda: NOITE }); nomeNaFachada(c, 'HOJE TEM LUTA', OURO, -5.4, P, 0.21);
  painelDeSenha(c, '1 X 0', 0, 1.55, P, OURO, 0.42);
  for (const [x, q] of [[-3.6, VERMELHO], [3.6, AZUL]] as const) c.objeto('flamula', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.22; c.p(q, 1.1, 1.0, 0.04, x, 1.35, z).p(q, 0.7, 0.16, 0.04, x, 1.19, z).p(q, 0.34, 0.14, 0.04, x, 1.05, z).p(OURO, 1.2, 0.06, 0.07, x, 2.35, z).p('#fffdf4', 0.42, 0.3, 0.03, x, 1.72, z + 0.02).p('#fffdf4', 0.2, 0.2, 0.03, x + 0.26, 1.72, z + 0.02).p('#fffdf4', 0.3, 0.14, 0.03, x - 0.04, 1.56, z + 0.02); }));

  // ringue e os cantos
  tapete(c, 'corredor-dos-lutadores', VERMELHO, 1.6, 3.4, 0, -6.05, OURO); tapete(c, 'piso-do-ringue', '#3a3448', 7.4, 7.4, 0, -0.6, OURO); c.em(0, -0.6, 0, () => { ringue(c, 5.6, '#f4ead0', NOITE, VERMELHO, AZUL); c.ponto(-0.7, -0.3, 'lutar', 'Trocar socos', 90).ponto(0.7, -0.3, 'lutar', 'Desviar e contra-atacar', 270).ponto(0.2, 1.4, 'trabalhar', 'Apitar a luta', 180); });
  c.em(-3.5, -4.0, 0, () => canto(c, VERMELHO)); c.em(3.4, -4.0, 0, () => canto(c, AZUL)); c.ponto(-4.2, -4.4, 'trabalhar', 'Gritar conselho', 45).ponto(4.6, -4.4, 'trabalhar', 'Abanar a toalha', 315); c.ponto(3.45, 1.35, 'entrar', 'Subir no ringue', 270);
  // plateia
  c.em(-8.6, -1.0, 1, () => arquibancada(c, 6.6, 3, '#6a5a78', VERMELHO)); c.em(8.6, -1.6, 3, () => arquibancada(c, 5.4, 3, '#6a5a78', AZUL));
  // mesa dos juízes e gongo
  c.em(-0.6, 3.9, 2, () => { mesa(c, '#6b3a22', VERMELHO, 2.8, 0.7); c.objeto('notas-dos-juizes', 'detalhe', () => c.em(0, 0, 0, () => { for (const x of [-0.9, 0, 0.9]) { papeis(c, x - 0.12, 0); c.p('#fffdf4', 0.2, 0.24, 0.03, x + 0.24, 0, 0.12).p(VERMELHO, 0.1, 0.14, 0.012, x + 0.24, 0.05, 0.142); } }, 0.75)); for (const x of [-0.9, 0, 0.9]) c.em(x * 1.12, -0.62, 0, () => cadeira(c, NOITE)); for (const [i, x] of [-0.5, 0.5].entries()) c.ponto(x, -0.85, 'trabalhar', 'Dar a nota', 0, [i ? 1.01 : -1.01, 0.45, -0.62]); }); c.em(2.4, 4.0, 2, () => gongo(c)); c.ponto(2.4, 4.7, 'trabalhar', 'Bater o gongo', 180);

  // vestiário
  divisoria(c, t, 3.6, 5.3, -6.0, true); divisoria(c, t, 2.6, 8.4, -4.75); c.objeto('piso-do-vestiario', 'estrutura', () => c.p('#b8d0d4', 4.4, 0.012, 3.0, 7.6, 0.03, -6.3)); c.em(7.0, -7.55, 0, () => armarios(c, 2.6, [VERMELHO, AZUL, OURO])); c.ponto(6.6, -6.8, 'trocar', 'Vestir o calção', 180); c.em(9.3, -6.4, 0, () => maca(c, '#2f9d50')); c.ponto(8.4, -6.0, 'medicar', 'Passar gelo no olho', 90); c.em(-5.9, -6.9, 0, () => sacoDePancada(c, NOITE, OURO)); c.em(-7.6, -6.9, 0, () => sacoDePancada(c, VERMELHO, '#fffdf4')); c.em(-9.3, -6.5, 1, () => { banco(c, 1.9, OURO, NOITE); c.ponto(0, 0.62, 'alongar', 'Enfaixar a mão', 0, [0, 0.47, 0]); });
  // entrada: bilheteria, pipoca e cinturão
  c.em(-6.4, 5.0, 0, () => { balcao(c, 2.8, { corpo: VERMELHO, tampo: OURO, painel: '#f0564a', pe: NOITE }, () => { computador(c, -0.7, 0); for (let i = 0; i < 4; i++) c.p(i % 2 ? AZUL : VERMELHO, 0.15, 0.04, 0.24, 0.2 + i * 0.24, 0, 0.05); }); c.ponto(-0.6, -0.76, 'atendente', 'Vender ingresso', 0).ponto(-0.6, 0.85, 'pagar', 'Comprar ingresso', 180).ponto(0.7, 0.85, 'apostar', 'Apostar no azarão', 180); }); c.em(-6.4, 6.9, 0, () => cordaDeFila(c, 2.2, VERMELHO)); c.em(5.0, 5.1, 0, () => pipoqueira(c, AZUL)); c.ponto(5.0, 5.9, 'comer', 'Comprar pipoca', 180).ponto(5.0, 4.4, 'atendente', 'Estourar pipoca', 0); c.em(9.2, 4.0, 3, () => geladeira(c, VERMELHO, OURO, 2, ['#2f63c9', '#d8352a', '#2f9d50', '#f2c230'])); c.ponto(8.3, 4.0, 'beber', 'Pegar isotônico', 90); c.em(7.4, 6.6, 0, () => { cinturao(c); c.ponto(0, -0.62, 'olhar', 'Sonhar com o cinturão', 0); }); c.em(3.0, 7.2, 0, () => lixeira(c, OURO)); c.em(-9.4, 4.4, 1, () => bebedouro(c));
  return c.modulo({ id: 'arena-de-luta', nome: 'Arena de luta', largura: L, profundidade: P, categoria: 'Esporte', descricao: 'Ringue com cordas, duas arquibancadas, juízes, gongo, vestiário, bilheteria e cinturão.' });
}
