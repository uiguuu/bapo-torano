import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { divisoria, folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador } from '../mobiliario/balcoes.ts';
import { extintor } from '../mobiliario/diversos.ts';
import { arquivoDeAco, atendimento, papeis, relogio, telefone } from '../mobiliario/escritorio.ts';
import { bebedouro } from '../mobiliario/ginastica.ts';
import { banco, cadeira, lixeira, vaso } from '../mobiliario/mesas.ts';
import { ambulancia, armarioDeRemedios, biombo, cadeiraDeRodas, chapa, leito, maca, monitorCardiaco, pia, raioX, soro } from '../mobiliario/saude.ts';

const L = 18, P = 13, PORTA = { x: -3.4, largura: 2.2 }, GARAGEM = { x: 6.5, largura: 3.2 }, AZUL = '#2f8fa8', ESCURO = '#17506a', VERMELHO = '#d8352a';
export function hospital(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#e2f3f4', faixa: '#7cc4cf', moldura: ESCURO, rodape: '#0f3a4c' };
  laje(c, L, P, '#f2f7f5'); placas(c, L, P, '#d3e3e2', 1.1);
  sala(c, { L, P, portas: [PORTA, GARAGEM], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'PRONTO SOCORRO', P, { x: -3.2, y: 2.42, altura: 0.42, fundo: '#ffffff', letra: VERMELHO, borda: ESCURO }); nomeNaFachada(c, 'HOSPITAL', ESCURO, 1.6, P, 0.2);
  c.objeto('cruz', 'estrutura', () => c.naParede('fundo', () => { const z = -P / 2 + 0.24; c.p('#ffffff', 1.0, 0.98, 0.08, 6.4, 2.3, z).p(VERMELHO, 0.76, 0.26, 0.05, 6.4, 2.66, z + 0.05).p(VERMELHO, 0.26, 0.76, 0.06, 6.4, 2.41, z + 0.05); }));
  // faixas que levam a cada setor
  tapete(c, 'faixa-da-enfermaria', '#ffb8b0', 0.22, 8.3, -4.6, 1.55); tapete(c, 'faixa-do-raio-x', '#f6d060', 0.22, 6.5, -2.2, 2.9); tapete(c, 'faixa-do-raio-x', '#f6d060', 3.4, 0.22, -0.39, -0.46); tapete(c, 'capacho', ESCURO, 1.8, 0.7, PORTA.x, 5.6, '#ffffff', 0.05);

  // enfermaria: quatro leitos separados por biombos
  ['#8fd0c8', '#a8c8f0', '#ffc2cc', '#f6d98a'].forEach((cor, i) => { const x = -8.1 + i * 2.15; c.em(x, -5.2, 0, () => leito(c, cor)); if (i % 2) c.em(x - 0.72, -5.95, 0, () => monitorCardiaco(c)); else c.em(x + 0.72, -5.85, 0, () => soro(c)); if (i) c.em(x - 1.0, -5.4, 1, () => biombo(c, 1.2, ['#6fb6c4', '#8fd0c8'][i % 2])); });
  c.ponto(-7.3, -3.75, 'medicar', 'Ver o prontuário', 180).ponto(-3.0, -3.75, 'medicar', 'Medir a temperatura', 180);
  // raio X e consultório
  divisoria(c, t, 3.6, 0.55, -4.5, true); divisoria(c, t, 3.6, 3.75, -4.5, true); divisoria(c, t, 1.5, 1.4, -2.7, false, true); divisoria(c, t, 2.9, 7.25, -2.7, false, true);
  c.em(2.35, -5.05, 0, () => raioX(c)); chapa(c, 1.45, 1.35, P); c.objeto('aviso-de-radiacao', 'detalhe', () => c.p('#ffd23f', 0.5, 0.34, 0.03, 1.4, 0.55, -2.6).p('#17181c', 0.12, 0.12, 0.012, 1.4, 0.66, -2.58));
  c.em(6.65, -4.25, 0, () => { atendimento(c, { cor: '#7cc4cf', tampo: '#ffffff', cadeira: ESCURO, visita: AZUL, nome: 'Dar consulta', assunto: 'Contar o que sente' }, cadeira, () => { computador(c, 0.4, 0); papeis(c, -0.1, 0.05); c.p(VERMELHO, 0.1, 0.12, 0.1, -0.5, 0, 0.1); }); });
  c.em(8.55, -5.1, 3, () => armarioDeRemedios(c, 1.6)); c.em(4.65, -5.95, 0, () => pia(c, 1.1)); relogio(c, 4.7, 1.75, P); c.ponto(4.65, -5.2, 'limpar', 'Lavar as mãos', 180);
  c.em(4.4, -3.8, 0, () => c.objeto('balanca-de-medir-altura', 'mobiliario', () => c.s('#dfe6e8', 0.46, 0.12, 0.5, 0, 0, 0).p('#2b2f38', 0.36, 0.02, 0.36, 0, 0.12, 0.04).p('#c3cad0', 0.07, 1.5, 0.07, 0, 0.12, -0.21).p('#c3cad0', 0.26, 0.04, 0.24, 0, 1.4, -0.06).p(AZUL, 0.34, 0.1, 0.08, 0, 1.05, -0.17)));

  // recepção
  c.em(-6.3, -0.6, 0, () => { balcao(c, 3.6, { corpo: '#ffffff', tampo: AZUL, painel: '#d3ecef', pe: ESCURO }, () => { computador(c, -0.9, 0); computador(c, 0.7, 0); telefone(c, 0.05, 0.05); papeis(c, 1.35, 0); papeis(c, -1.45, 0.05, 0, '#ffe58a'); }); });
  c.ponto(-7.2, -1.3, 'atendente', 'Fazer a ficha', 0).ponto(-5.6, -1.3, 'atendente', 'Chamar a senha', 0).ponto(-7.2, 0.25, 'cliente', 'Fazer a ficha', 180).ponto(-5.6, 0.25, 'cliente', 'Pedir informação', 180);
  c.em(-8.0, -2.4, 1, () => arquivoDeAco(c, 2));
  for (const z of [1.7, 3.9]) c.em(-8.35, z, 1, () => { banco(c, 2.0, AZUL, ESCURO); for (const x of [-0.5, 0.5]) c.ponto(x, 0.62, 'esperar', 'Esperar a vez', 0, [x, 0.47, 0]); });
  c.em(-6.4, 5.85, 2, () => { banco(c, 2.0, '#ff9da8', ESCURO); c.ponto(0, 0.62, 'esperar', 'Esperar notícia', 0, [0, 0.47, 0]); });
  c.em(-8.4, 5.85, 0, () => vaso(c, AZUL, 1.1)); c.em(-1.55, 5.9, 0, () => lixeira(c, VERMELHO)); c.em(0.2, -2.2, 0, () => { c.em(-0.9, -0.45, 0, () => bebedouro(c)); });
  // corredor
  c.em(1.3, 0.75, 1, () => maca(c, AZUL)); c.em(-0.2, 2.2, 3, () => cadeiraDeRodas(c, '#2f63c9')); c.em(-0.2, 3.3, 3, () => cadeiraDeRodas(c, VERMELHO)); c.ponto(1.3, 0.05, 'trabalhar', 'Empurrar a maca', 0).ponto(-1.05, 2.75, 'pegar', 'Pegar a cadeira de rodas', 90); extintor(c, P, 3.95);

  // posto de enfermagem no meio do corredor
  c.em(2.3, 2.9, 3, () => { balcao(c, 2.4, { corpo: '#ffffff', tampo: '#ff9da8', painel: '#ffe1e4', pe: ESCURO, prof: 0.55 }, () => { computador(c, -0.6, 0); for (let i = 0; i < 4; i++) c.p(['#d8352a', '#f6d060', '#7fc8e8', '#a8e0b8'][i], 0.09, 0.13, 0.09, 0.2 + i * 0.13, 0, 0.08); papeis(c, 0.95, 0); }); c.ponto(-0.5, -0.7, 'medicar', 'Separar os remédios', 0).ponto(0.5, 0.75, 'cliente', 'Perguntar pela visita', 180); });
  // garagem da ambulância
  divisoria(c, t, 4.4, 4.1, 4.1, true); tapete(c, 'vaga-da-ambulancia', '#b9c8ca', 3.5, 5.6, 6.5, 3.4, '#ffd23f'); c.em(6.5, 3.1, 3, () => ambulancia(c)); c.ponto(5.25, 1.6, 'trabalhar', 'Buscar equipamento', 90).ponto(7.85, 2.6, 'trabalhar', 'Dirigir a ambulância', 270);
  c.em(8.5, 0.4, 3, () => c.objeto('cilindros-de-oxigenio', 'mobiliario', () => { for (const x of [-0.5, 0, 0.5]) c.disco(['#2f9d50', '#f7f9f9', '#2f9d50'][Math.round(x * 2) + 1], 0.17, 0.95, x, 0, 0, 3, true).disco('#c3cad0', 0.08, 0.14, x, 0.95, 0).p(VERMELHO, 0.14, 0.05, 0.05, x, 1.09, 0); c.p('#46505c', 1.5, 0.06, 0.05, 0, 0.6, 0.2); }));
  c.em(1.6, 5.7, 2, () => { banco(c, 2.0, AZUL, ESCURO); c.ponto(-0.4, 0.62, 'esperar', 'Descansar do plantão', 0, [-0.4, 0.47, 0]); }); c.em(3.4, 5.8, 0, () => vaso(c, '#ffffff', 1.05));
  return c.modulo({ id: 'hospital', nome: 'Hospital', largura: L, profundidade: P, categoria: 'Saúde', descricao: 'Recepção com ficha, enfermaria de quatro leitos, raio X, consultório e garagem de ambulância.' });
}
