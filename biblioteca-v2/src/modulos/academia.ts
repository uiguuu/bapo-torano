import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala } from '../estrutura/paredes.ts';
import { laje, placas, tapete } from '../estrutura/piso.ts';
import { balcao, computador } from '../mobiliario/balcoes.ts';
import { espelho } from '../mobiliario/barbearia.ts';
import { armarios, bebedouro, bicicleta, catraca, estanteDeHalteres, esteira, gaiola, kettlebell, sacoDePancada, supino } from '../mobiliario/ginastica.ts';

const L = 14, P = 10, PORTA = { x: 4.2, largura: 2.0 }, LIMA = '#d8ff4a', ROXO = '#5b3fb0', LARANJA = '#ff6a3c', GRAFITE = '#343844';
export function academia(): Modulo {
  const c = new Caneta();
  laje(c, L, P, '#565c6b'); placas(c, L, P, '#4a505e', 1.0);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: '#e6e4f0', faixa: ROXO, moldura: GRAFITE, rodape: '#23262f' } });
  folhasAbertas(c, GRAFITE, PORTA, P); letreiro(c, 'BAPO FIT', P, { x: 2.7, altura: 0.5, y: 2.42, fundo: GRAFITE, letra: LIMA, borda: ROXO }); nomeNaFachada(c, 'ACADEMIA', LIMA, -3.0, P, 0.2);
  tapete(c, 'piso-cardio', '#4a3a86', 8.6, 2.6, -2.45, -3.45); tapete(c, 'piso-luta', '#d8432f', 2.3, 3.0, 5.6, -3.25, '#f4f1e6'); tapete(c, 'piso-pesos', '#2f323c', 5.2, 2.7, -0.15, 0.25, LIMA); tapete(c, 'piso-recepcao', '#c9c4dc', 3.8, 1.9, 4.9, 3.8);

  for (const x of [-5.4, -2.9, -0.4]) c.em(x, -4.775, 0, () => espelho(c, 2.4, 1.35, 1.05, GRAFITE, '#e6e4f0'));
  for (const [i, x] of [-6.1, -4.9, -3.7, -2.5].entries()) c.em(x, -3.85, 0, () => esteira(c, i % 2 ? LARANJA : LIMA));
  for (const [i, x] of [-1.25, 0.05, 1.35].entries()) c.em(x, -3.95, 0, () => bicicleta(c, i % 2 ? LIMA : LARANJA));
  c.em(3.4, -3.75, 0, () => gaiola(c, LARANJA, '#d8352a'));
  c.em(5.6, -3.55, 0, () => sacoDePancada(c, '#23262f', LIMA));
  c.em(-1.45, 0.1, 0, () => supino(c, ROXO, '#d8352a')); c.em(1.15, 0.1, 0, () => supino(c, ROXO, '#2f63c9'));
  c.em(-6.5, 0.3, 1, () => estanteDeHalteres(c, 3.4, ROXO, ['#d8352a', '#2f63c9', LIMA, '#f2c230', '#23262f']));
  c.em(-4.3, 0.3, 1, () => { c.objeto('banco-de-treino', 'mobiliario', () => c.s(LARANJA, 0.36, 0.1, 1.15, 0, 0.36, 0).p(GRAFITE, 0.1, 0.36, 0.1, 0, 0, 0.42).p(GRAFITE, 0.1, 0.36, 0.1, 0, 0, -0.42).p(GRAFITE, 0.46, 0.05, 0.1, 0, 0, 0.42).p(GRAFITE, 0.46, 0.05, 0.1, 0, 0, -0.42)); c.ponto(0.55, 0, 'treinar', 'Rosca no banco', 270, [0, 0.46, 0]); });
  for (const [i, x] of [-4.9, -3.7, -2.5].entries()) { tapete(c, 'colchonete', ['#7fe0d0', '#ff9dbf', '#ffd45e'][i], 0.75, 1.75, x, 3.55, undefined); c.ponto(x, 3.5, 'alongar', 'Alongar no colchonete', 0); }
  c.em(-1.35, 4.2, 0, () => c.objeto('caixas-de-salto', 'mobiliario', () => c.s('#c98a4a', 0.7, 0.3, 0.7, 0, 0, 0).p('#e0a868', 0.56, 0.24, 0.56, 0, 0.3, 0).p(LARANJA, 0.4, 0.2, 0.4, 0, 0.54, 0)));
  for (let i = 0; i < 4; i++) kettlebell(c, ['#d8352a', '#f2c230', '#2f63c9', '#2f9d50'][i], -0.45 + i * 0.36, 4.4);

  c.em(5.6, 2.25, 3, () => balcao(c, 1.9, { corpo: ROXO, tampo: '#e6e4f0', painel: LIMA, pe: '#23262f' }, () => { computador(c, 0.1, 0.05); c.p('#3fb0d8', 0.1, 0.24, 0.1, -0.7, 0, 0.05).p(LIMA, 0.1, 0.24, 0.1, -0.52, 0, 0.05).p(LARANJA, 0.1, 0.24, 0.1, 0.72, 0, 0.05); }));
  c.em(4.1, 2.25, 0, () => catraca(c, ROXO)); c.em(2.9, 2.25, 0, () => catraca(c, ROXO));
  c.em(2.9, 3.68, 1, () => c.objeto('gradil', 'estrutura', () => { c.s('#c3cad0', 2.0, 0.06, 0.06, 0, 0.9, 0).p('#c3cad0', 2.0, 0.05, 0.05, 0, 0.45, 0); for (const x of [-0.97, 0, 0.97]) c.p('#c3cad0', 0.06, 0.9, 0.06, x, 0, 0); }));
  c.em(-6.56, 3.6, 1, () => armarios(c, 1.9, [LARANJA, LIMA, '#7fe0d0'])); c.ponto(-5.85, 3.4, 'trocar', 'Guardar a mochila', 270);
  c.em(6.55, -0.5, 3, () => bebedouro(c));

  c.ponto(6.35, 2.25, 'atendente', 'Atender na recepção', 270).ponto(4.72, 1.35, 'cliente', 'Falar na recepção', 90).ponto(4.7, 3.7, 'entrar', 'Passar na catraca', 180).ponto(-5.8, 0.9, 'treinar', 'Pegar halter', 270).ponto(-5.8, -0.4, 'treinar', 'Pegar halter', 270).ponto(0.4, 3.6, 'treinar', 'Pegar kettlebell', 0).ponto(-0.15, 1.9, 'olhar', 'Corrigir o treino', 180);
  return c.modulo({ id: 'academia', nome: 'Academia', largura: L, profundidade: P, categoria: 'Esporte', descricao: 'Esteiras no espelho, pesos, saco de pancada e recepção com catraca.' });
}
