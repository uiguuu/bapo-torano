import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, sala, type Tinta } from '../estrutura/paredes.ts';
import { laje, tabuas, tapete } from '../estrutura/piso.ts';
import { balcao, freezer } from '../mobiliario/balcoes.ts';
import { salgados } from '../mobiliario/padaria.ts';
import { refresqueira } from '../mobiliario/cozinha.ts';
import { arcoDeBaloes, balao, cabineDeDj, camaElastica, globoDeEspelhos, mesaDoBolo, mesaRedonda, piscinaDeBolinhas, pistaDeLuz, presentes } from '../mobiliario/festa.ts';
import { copo, lixeira, prato, vaso } from '../mobiliario/mesas.ts';
import { bandeirinhas, caixaDeSom } from '../mobiliario/samba.ts';

const L = 18, P = 14, PORTA = { x: 0, largura: 2.4 }, ROXO = '#7c4fb0', ESCURO = '#432a6a', ROSA = '#ff6aa0', AMARELO = '#ffd23f', MENTA = '#5fd0b0', CEU = '#6fc8f0';
export function salaoDeFestas(): Modulo {
  const c = new Caneta(), t: Tinta = { parede: '#ffe9d0', faixa: ROXO, moldura: ESCURO, rodape: '#2a1848' }, CORES = [ROSA, AMARELO, MENTA, CEU, '#ff9a4a'];
  laje(c, L, P, '#d8a878'); tabuas(c, L, P, ['#e0b080', '#d8a470'], 0.55); sala(c, { L, P, portas: [PORTA], tinta: t }); folhasAbertas(c, ESCURO, PORTA, P);
  letreiro(c, 'PARABÉNS!', P, { x: 0, y: 2.5, altura: 0.46, fundo: ROSA, letra: '#ffffff', borda: AMARELO }); nomeNaFachada(c, 'SALÃO DE FESTAS', AMARELO, -5.0, P, 0.19); bandeirinhas(c, 5.0, -6.0, 2.1, P, CORES); bandeirinhas(c, 5.0, 6.0, 2.1, P, CORES);

  // mesa do bolo e brigadeiros
  tapete(c, 'tapete-do-bolo', ROSA, 5.4, 2.9, 0, -5.2, AMARELO); arcoDeBaloes(c, 4.6, 2.6, 0, P, CORES); c.em(0, -5.25, 0, () => mesaDoBolo(c, 3.0, ROXO, AMARELO)); c.ponto(0, -6.05, 'comer', 'Soprar a vela', 0).ponto(-0.9, -4.45, 'pegar', 'Roubar brigadeiro', 180).ponto(1.0, -4.45, 'olhar', 'Cantar parabéns', 180); c.em(-2.95, -5.9, 0, () => presentes(c)); c.em(2.95, -5.9, 0, () => presentes(c));
  // cozinha de salgados
  c.em(-6.0, -5.0, 0, () => { balcao(c, 4.2, { corpo: MENTA, tampo: '#fffdf4', painel: '#8fe4cc', pe: ESCURO }, () => { for (const x of [-1.6, -0.9]) { c.p('#dfe4e6', 0.6, 0.02, 0.42, x, 0, 0); salgados(c, 0.5, 0.02, -0.1, 0.16); } c.em(-1.6, 0.05, 0, () => salgados(c, 0.5, 0.02, 0, 0.3)); c.em(-0.9, 0.05, 0, () => salgados(c, 0.5, 0.02, 0, 0.3)); refresqueira(c, ['#d8352a', '#ff9a2e', '#7c4fb0'], 0.3, 0); for (let i = 0; i < 6; i++) copo(c, i % 2 ? '#ff9a2e' : '#d8352a', 1.1 + (i % 3) * 0.16, i < 3 ? -0.08 : 0.1); }); c.ponto(-1.0, -0.78, 'cozinhar', 'Fritar coxinha', 0).ponto(0.9, -0.78, 'atendente', 'Servir o refrigerante', 0).ponto(-1.2, 0.9, 'pegar', 'Pegar coxinha', 180).ponto(0.4, 0.9, 'beber', 'Tomar refrigerante', 180); }); c.em(-8.4, -3.3, 1, () => freezer(c, 1.5, '#fffdf4', ROSA, [ROSA, '#6b3a1e', '#fff3c4', '#7fd0a0']));
  // DJ e pista
  c.em(6.2, -5.6, 0, () => { cabineDeDj(c, ESCURO, ROSA); for (const k of [-1, 1]) c.em(k * 1.75, 0, 0, () => caixaDeSom(c, 1.3)); }); c.em(5.9, -2.2, 0, () => { pistaDeLuz(c, 6, 5, 0.86, [ROSA, CEU, AMARELO, ROXO, MENTA]); globoDeEspelhos(c, 2.5); }); for (const [x, z, o] of [[4.4, -3.2, 90], [6.2, -2.6, 0], [7.6, -1.6, 270], [5.0, -1.0, 45]] as const) c.ponto(x, z, 'dancar', 'Dançar na pista', o);
  // mesas
  ([[-6.8, -0.9, ROSA, [0, 1, 2, 3]], [-3.7, -1.8, AMARELO, [0, 1, 2]], [-1.0, -0.6, CEU, [0, 2, 3]], [-3.9, 1.5, MENTA, [0, 1, 2, 3]], [-1.0, 2.9, ROSA, [1, 2]]] as const).forEach(([x, z, q, lados], i) => c.em(x, z, 0, () => mesaRedonda(c, q, '#fffdf6', i % 2 ? ROXO : '#fffdf4', () => { prato(c, '#d98a34', -0.22, 0.12); prato(c, '#ffb8cc', 0.2, -0.16); copo(c, '#ff9a2e', 0.2, 0.18); c.p('#c9a24a', 0.03, 0.3, 0.03, 0, 0, 0); balao(c, CORES[(i + 2) % 5], 0, 0.3, 0, 0.1); }, [...lados])));
  // brinquedos
  tapete(c, 'piso-dos-brinquedos', '#8fd8c0', 6.4, 5.0, 5.4, 4.2, AMARELO); c.em(7.0, 4.9, 0, () => piscinaDeBolinhas(c, 2.6, 2.0)); c.em(3.9, 4.2, 0, () => camaElastica(c, ROSA)); c.em(8.5, 2.3, 0, () => vaso(c, AMARELO, 1.1)); c.em(-8.3, 6.3, 0, () => vaso(c, ROSA, 1.15)); c.em(-1.85, 6.4, 0, () => lixeira(c, MENTA));
  // cantinho da foto e palhaço
  c.em(-7.2, 4.0, 0, () => c.objeto('painel-de-foto', 'mobiliario', () => { c.s(ESCURO, 2.2, 0.1, 0.3, 0, 0, 0).p(CEU, 2.1, 1.25, 0.06, 0, 0.1, 0).p('#ffffff', 0.6, 0.16, 0.02, -0.6, 1.05, 0.035).p('#ffffff', 0.4, 0.14, 0.02, 0.5, 0.9, 0.035).p(MENTA, 2.1, 0.34, 0.02, 0, 0.1, 0.035).p(AMARELO, 0.3, 0.3, 0.02, 0.75, 1.0, 0.045).p(ROSA, 2.2, 0.08, 0.1, 0, 1.35, 0); for (const k of [-1, 1]) balao(c, k > 0 ? ROSA : AMARELO, k * 1.0, 1.3, 0.05, 0.14); })); c.ponto(-7.2, 4.6, 'olhar', 'Posar para a foto', 0).ponto(-6.4, 5.9, 'trabalhar', 'Tirar a foto', 200);
  return c.modulo({ id: 'salao-de-festas', nome: 'Salão de festas', largura: L, profundidade: P, categoria: 'Lazer', descricao: 'Bolo com arco de balões, pista de luz, DJ, mesas, coxinha e piscina de bolinhas.' });
}
