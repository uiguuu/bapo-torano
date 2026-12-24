import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, tabuas, tapete, xadrez } from '../estrutura/piso.ts';
import { balcao, computador, estante } from '../mobiliario/balcoes.ts';
import { arquivoDeAco, atendimento, cadeiraDeEscritorio, escrivaninha, impressora, papeis, quadroDeAvisos, relogio, telefone } from '../mobiliario/escritorio.ts';
import { bebedouro } from '../mobiliario/ginastica.ts';
import { banco, cadeira, lixeira, mesa, vaso, xicara } from '../mobiliario/mesas.ts';
import { cone } from '../mobiliario/posto.ts';
import { privada } from '../mobiliario/quarto.ts';
import { catre, grade, luminariaDeMesa, mapaDoBairro, procurados, viatura } from '../mobiliario/seguranca.ts';

const L = 16, P = 11, PORTA = { x: -1.7, largura: 1.8 }, GARAGEM = { x: 5.6, largura: 3.2 }, AZUL = '#28507f', ESCURO = '#16304f', AMARELO = '#ffd23f';
export function delegacia(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#e9e2cd', faixa: AZUL, moldura: ESCURO, rodape: '#0f2036' };
  laje(c, L, P, '#dcd8cb'); xadrez(c, L, P, '#c8c9c4', 0.9, { x0: -7.8, x1: 2.6, z0: -2.2, z1: 5.3 }); tabuas(c, L, P, ['#9a6a44', '#a87750'], 0.42, { x0: -2.9, x1: 2.4, z0: -5.3, z1: -2.2 });
  sala(c, { L, P, portas: [PORTA, GARAGEM], tinta: t, vitrine: false }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'DELEGACIA', P, { x: 0.3, y: 2.42, altura: 0.46, fundo: ESCURO, letra: AMARELO, borda: AMARELO }); nomeNaFachada(c, '24 HORAS', AMARELO, -5.4, P, 0.2);
  c.objeto('distintivo', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.24, x = 3.2; c.p('#e9b44c', 0.74, 0.5, 0.06, x, 2.55, z).p('#e9b44c', 0.5, 0.2, 0.06, x, 2.36, z).p('#e9b44c', 0.24, 0.14, 0.06, x, 2.23, z).p(AZUL, 0.54, 0.36, 0.03, x, 2.62, z + 0.04).p(AMARELO, 0.4, 0.09, 0.02, x, 2.77, z + 0.06).p(AMARELO, 0.09, 0.3, 0.024, x, 2.66, z + 0.06); }));

  // duas celas com portas abertas
  c.objeto('piso-da-cela', 'estrutura', () => c.p('#a4a9a6', 4.78, 0.01, 3.1, -5.4, 0.03, -3.75));
  c.em(-7.07, -2.25, 0, () => grade(c, 1.42)); c.em(-4.73, -2.25, 0, () => grade(c, 1.5)); c.em(-5.4, -3.8, 1, () => grade(c, 3.0)); c.em(-3.0, -3.75, 1, () => grade(c, 3.06));
  for (const x of [-6.32, -3.94]) c.em(x + 0.0, -2.7, 1, () => c.objeto('porta-de-cela', 'estrutura', () => { for (let i = 0; i < 4; i++) c.p('#5a6570', 0.04, 1.5, 0.04, -0.3 + i * 0.2, 0.04, 0); for (const y of [0.1, 0.85, 1.45]) c.p('#3a434a', 0.7, 0.06, 0.06, 0, y, 0); c.p(AMARELO, 0.12, 0.16, 0.08, 0.25, 0.8, 0); }));
  c.em(-7.42, -4.0, 1, () => { catre(c, 1.9); c.ponto(-0.3, 0.68, 'sentar', 'Pensar na vida', 0, [-0.3, 0.46, 0]); }); c.em(-4.6, -4.93, 0, () => { catre(c, 1.5); c.ponto(0.1, 0.72, 'dormir', 'Cochilar na cela', 0, [0, 0.46, 0]); }); c.em(-6.0, -4.95, 0, () => privada(c, '#d5dcdc', '#b9c2c4')); c.ponto(-4.35, -1.65, 'vigiar', 'Vigiar as celas', 180);
  c.objeto('riscos-na-parede', 'detalhe', () => c.naParede('fundo', () => { for (let i = 0; i < 9; i++) c.p('#6d7a80', 0.03, 0.22, 0.01, -7.2 + i * 0.09, 1.25, -P / 2 + 0.195); }));

  // sala do delegado
  c.em(-0.2, -3.75, 0, () => { atendimento(c, { w: 1.9, cor: '#6b3a22', tampo: '#8c4f2b', cadeira: '#2a1712', visita: '#8c4f2b', nome: 'Ler o inquérito', assunto: 'Prestar queixa', uso: 'trabalhar' }, cadeira, () => { computador(c, 0.55, 0); telefone(c, -0.65, 0); papeis(c, -0.2, 0.05); xicara(c, 0.1, 0.18); }); });
  tapete(c, 'tapete-do-delegado', '#8c2f3a', 3.0, 2.3, -0.2, -3.6, '#e9b44c'); mapaDoBairro(c, 2.3, 1.1, -0.3, 1.1, P); procurados(c, 2, 1.9, 1.2, P); c.em(1.75, -4.95, 0, () => arquivoDeAco(c, 2)); c.em(-2.5, -4.85, 0, () => vaso(c, '#c4673a', 1.1));

  // interrogatório
  divisoria(c, t, 3.6, 2.55, -3.5, true); divisoria(c, t, 3.2, 6.1, -1.65, false, true); c.objeto('piso-do-interrogatorio', 'estrutura', () => c.p('#8b9698', 5.0, 0.01, 3.55, 5.2, 0.03, -3.5));
  c.em(5.3, -3.6, 0, () => { mesa(c, '#8d949a', '#7f8b92', 1.3, 0.8); c.objeto('luz-de-interrogatorio', 'detalhe', () => c.em(0, 0, 0, () => { luminariaDeMesa(c, -0.4, -0.15); c.p('#2b2f38', 0.2, 0.07, 0.14, 0.35, 0, 0).p('#d8352a', 0.03, 0.02, 0.03, 0.4, 0.07, 0); }, 0.75)); c.em(0, -0.72, 0, () => cadeira(c, '#46505c')); c.em(0, 0.72, 2, () => cadeira(c, '#46505c')); c.ponto(-0.62, -0.75, 'trabalhar', 'Fazer perguntas', 0, [0, 0.45, -0.72]).ponto(0.62, 0.75, 'sentar', 'Contar tudo', 180, [0, 0.45, 0.72]); });
  c.em(7.55, -3.4, 3, () => estante(c, 2.6, 1.5, '#5a6570', '#46505c', 3, (y, n) => { for (let i = 0; i < 4; i++) c.p(['#c98a4a', '#d9a35c', '#b87a3a'][(i + n) % 3], 0.46, 0.27, 0.24, -0.9 + i * 0.6, y, 0.03).p('#fffdf4', 0.2, 0.1, 0.01, -0.9 + i * 0.6, y + 0.1, 0.155); })); c.ponto(6.85, -4.6, 'pegar', 'Buscar uma prova', 90); quadroDeAvisos(c, 2.0, 1.0, 5.1, 1.15, P);
  c.objeto('linha-da-investigacao', 'detalhe', () => c.naParede('fundo', () => { c.p('#d8352a', 0.9, 0.02, 0.01, 4.9, 1.62, -P / 2 + 0.29).p('#d8352a', 0.02, 0.36, 0.01, 5.35, 1.62, -P / 2 + 0.29); }));

  // plantão
  c.em(-5.5, 0.6, 0, () => balcao(c, 3.6, { corpo: AZUL, tampo: '#d9b27c', painel: '#3a6a9e', pe: ESCURO, nome: 'balcao' }, () => { computador(c, -0.8, 0); impressora(c, 0.9, -0.02); papeis(c, 0.2, 0.05); c.p('#e9b44c', 0.12, 0.07, 0.12, -1.4, 0, 0.12).p('#e9b44c', 0.04, 0.03, 0.04, -1.4, 0.07, 0.12); }));
  c.em(-6.3, -0.35, 0, () => cadeiraDeEscritorio(c, '#2b2f38')); c.ponto(-5.6, -0.2, 'atendente', 'Registrar a ocorrência', 0).ponto(-4.4, -0.2, 'atendente', 'Atender o balcão', 0).ponto(-5.9, 1.4, 'cliente', 'Registrar a ocorrência', 180).ponto(-4.6, 1.4, 'cliente', 'Buscar documento', 180);
  c.em(-7.35, 3.0, 1, () => { banco(c, 2.2, '#a9683a', ESCURO); for (const x of [-0.6, 0.5]) c.ponto(x, 0.62, 'esperar', 'Esperar o escrivão', 0, [x, 0.47, 0]); }); c.em(-5.2, 4.9, 2, () => { banco(c, 2.0, '#a9683a', ESCURO); c.ponto(0, 0.62, 'esperar', 'Esperar um parente', 0, [0, 0.47, 0]); });
  c.em(-7.4, 4.85, 0, () => vaso(c, AZUL, 1.15)); c.em(-3.35, 4.95, 0, () => lixeira(c, '#2f9d50')); relogio(c, 3.4, 1.7, P);
  c.em(1.4, 1.2, 0, () => { escrivaninha(c, 1.5, '#5a6570', '#c3cad0', () => { computador(c, 0.3, 0); papeis(c, -0.4, 0); }); c.em(0, -0.72, 0, () => cadeiraDeEscritorio(c, AZUL)); c.ponto(-0.62, -0.75, 'trabalhar', 'Digitar o boletim', 0, [0, 0.46, -0.72]); c.em(0, 0.72, 2, () => cadeira(c, AZUL)); c.ponto(0.6, 0.78, 'consultar', 'Dar depoimento', 180, [0, 0.45, 0.72]); });
  c.em(2.5, 3.7, 3, () => bebedouro(c)); c.em(2.6, -0.6, 3, () => c.objeto('mesa-do-cafe', 'mobiliario', () => { c.s('#8c4f2b', 0.9, 0.7, 0.44, 0, 0, 0).p('#d9b27c', 0.96, 0.05, 0.5, 0, 0.7, 0); c.disco('#d8352a', 0.08, 0.26, -0.2, 0.75, 0).p('#2b2f38', 0.1, 0.05, 0.1, -0.2, 1.01, 0).p('#d99a45', 0.3, 0.04, 0.2, 0.18, 0.75, 0); for (const x of [0.1, 0.24]) c.p('#f08ab0', 0.1, 0.05, 0.1, x, 0.79, 0); })); c.ponto(1.95, -0.55, 'comer', 'Pegar café e rosquinha', 90);

  // garagem
  divisoria(c, t, 4.1, 3.1, 3.15, true); tapete(c, 'vaga-da-viatura', '#a4a9ab', 3.5, 5.6, 5.6, 2.35, AMARELO); c.em(5.6, 2.2, 3, () => viatura(c)); for (const z of [0.2, 4.0]) c.em(7.5, z, 0, () => cone(c)); c.ponto(4.35, 1.4, 'vigiar', 'Entrar na viatura', 90).ponto(7.0, 2.4, 'limpar', 'Lavar a viatura', 270);
  return c.modulo({ id: 'delegacia', nome: 'Delegacia', largura: L, profundidade: P, categoria: 'Segurança', descricao: 'Plantão, duas celas, sala do delegado, interrogatório, provas e viatura na garagem.' });
}
