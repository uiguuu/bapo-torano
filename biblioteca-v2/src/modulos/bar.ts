import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { folhasAbertas, letreiro, nomeNaFachada, quadro, sala } from '../estrutura/paredes.ts';
import { laje, tabuas, tapete } from '../estrutura/piso.ts';
import { balcao, geladeira, prateleira, registradora } from '../mobiliario/balcoes.ts';
import { barril, engradado, garrafasNaPrateleira, jukebox, sinuca, tacos, televisao } from '../mobiliario/bar.ts';
import { portaFalsa } from '../mobiliario/diversos.ts';
import { banqueta, conjunto, copo, garrafa, prato } from '../mobiliario/mesas.ts';
import { salgados } from '../mobiliario/padaria.ts';

const L = 13, P = 10, PORTA = { x: 0.3, largura: 2.0 }, VINHO = '#6e2233', OURO = '#e9b44c', AZUL = '#2f6f86';
const GARRAFAS = ['#2f7a4a', '#c98a2a', '#7a3b22', '#d8dfe0', '#3f8fae', '#b03a3a'];
export function barComSinuca(): Modulo {
  const c = new Caneta(), madeira = '#7a4022';
  laje(c, L, P, '#7d4a2c'); tabuas(c, L, P, ['#a9683a', '#b8763f', '#9c5d34'], 0.42);
  sala(c, { L, P, portas: [PORTA], tinta: { parede: AZUL, faixa: '#f4e9d2', moldura: '#4a2616', rodape: VINHO } });
  azulejos(c); folhasAbertas(c, '#4a2616', PORTA, P); letreiro(c, 'BAR DO TACO', P, { x: -3.0, y: 2.42, altura: 0.42, fundo: VINHO, letra: OURO, borda: OURO }); nomeNaFachada(c, 'SINUCA', VINHO, 4.0, P, 0.2);
  tapete(c, 'tapete-da-sinuca', VINHO, 3.6, 6.6, 3.75, 0.35, OURO);

  c.em(-3.85, -3.0, 0, () => balcao(c, 4.6, { corpo: madeira, tampo: '#efe6d6', painel: '#9c5a30' }, () => {
    c.p('#d8dde2', 0.1, 0.4, 0.1, -0.35, 0, -0.05).p(OURO, 0.42, 0.14, 0.14, -0.35, 0.4, -0.05).p('#2a1712', 0.05, 0.16, 0.05, -0.46, 0.24, 0.03).p('#2a1712', 0.05, 0.16, 0.05, -0.24, 0.24, 0.03);
    c.p('#c0392b', 1.0, 0.05, 0.4, 1.0, 0, -0.03).p('#c0392b', 1.0, 0.05, 0.4, 1.0, 0.36, -0.03).p('#c0392b', 0.04, 0.31, 0.4, 0.52, 0.05, -0.03).p('#c0392b', 0.04, 0.31, 0.4, 1.48, 0.05, -0.03); c.em(1.0, -0.03, 0, () => salgados(c, 0.88, 0.05, 0, 0.26));
    registradora(c, 2.02, -0.04); garrafa(c, GARRAFAS[2], -1.9, 0); garrafa(c, GARRAFAS[0], -1.72, 0.1); copo(c, '#f7b733', -1.2, 0.16); copo(c, '#f7b733', 0.1, 0.18);
  }));
  for (const [i, y] of [1.3, 1.72].entries()) c.em(-3.85, -4.67, 0, () => prateleira(c, 4.4, madeira, y, () => garrafasNaPrateleira(c, 4.1, i ? GARRAFAS : [...GARRAFAS].reverse())));
  c.em(-0.5, -4.47, 0, () => geladeira(c, '#d8432f', '#fff3d4', 2, GARRAFAS)); c.em(-5.95, -4.45, 0, () => engradado(c, '#d8432f', 3));
  for (const x of [-5.5, -4.5, -3.5, -2.5]) c.em(x, -2.3, 0, () => { banqueta(c, VINHO, '#3a2a24'); c.ponto(0, 0.6, 'beber', 'Sentar no balcão', 180, [0, 0.7, 0]); });
  c.em(1.4, -4.76, 0, () => televisao(c, 1.5, 1.3)); portaFalsa(c, 2.95, P, '#3f8fae', '#4a2616', '#2f63c9'); portaFalsa(c, 4.05, P, '#c8523a', '#4a2616', '#e8415a');
  c.em(5.35, -4.74, 0, () => tacos(c, 1.3, 0.65, madeira));
  quadro(c, 0.66, 0.62, 5.35, 2.04, P, madeira, '#26332c', (z) => c.p('#fff3d4', 0.04, 0.36, 0.012, 5.35, 2.17, z).p('#ffd45e', 0.12, 0.05, 0.012, 5.21, 2.42, z).p('#fff3d4', 0.12, 0.04, 0.012, 5.21, 2.3, z).p('#fff3d4', 0.12, 0.04, 0.012, 5.21, 2.2, z).p('#ffd45e', 0.12, 0.05, 0.012, 5.49, 2.42, z).p('#fff3d4', 0.12, 0.04, 0.012, 5.49, 2.3, z));

  c.em(3.75, -1.55, 0, () => sinuca(c, madeira, '#1f9d58', '#5a2c18')); c.em(3.75, 2.15, 0, () => sinuca(c, madeira, '#2f6fb3', '#5a2c18'));
  const cerveja = () => { garrafa(c, GARRAFAS[2], -0.05, 0.02); copo(c, '#f7b733', -0.24, 0.16); copo(c, '#f7b733', 0.2, -0.18); prato(c, '#d98a34', 0.2, 0.2); };
  for (const [i, [x, z]] of ([[-4.75, 0.45], [-1.75, 0.2], [-4.6, 3.25], [-1.9, 3.0]] as const).entries()) c.em(x, z, 0, () => conjunto(c, { mesa: ['#f3b92f', '#d9422f'][i % 2], toalha: ['#d9422f', '#f7d9a0'][i % 2], cadeira: ['#f3b92f', '#d9422f'][i % 2], uso: 'beber', nome: 'Sentar com os amigos' }, cerveja));
  c.em(-6.0, 1.85, 1, () => jukebox(c));
  for (const z of [0.3, -3.2]) { c.em(5.85, z, 0, () => { barril(c, '#8a4f2a', '#3a3d45'); c.objeto('servico-de-mesa', 'detalhe', () => { copo(c, '#f7b733', -0.08, 0.06, 0.812); garrafa(c, GARRAFAS[0], 0.1, -0.05, 0.812); }); }); }
  c.ponto(5.85, 1.0, 'beber', 'Encostar no barril', 180);
  // canto do samba
  c.em(5.55, 4.05, 0, () => c.objeto('instrumentos', 'detalhe', () => { c.s('#23262c', 0.62, 0.72, 0.42, 0.05, 0, 0).p('#4a4f57', 0.54, 0.44, 0.02, 0.05, 0.06, 0.215).p('#c3cad0', 0.54, 0.12, 0.02, 0.05, 0.55, 0.215); for (let i = 0; i < 4; i++) c.p(i % 2 ? '#d8352a' : '#ffd45e', 0.05, 0.05, 0.02, -0.12 + i * 0.11, 0.585, 0.23); c.s('#c98248', 0.34, 0.46, 0.32, -0.55, 0.02, 0.05).p('#e0a868', 0.29, 0.4, 0.02, -0.55, 0.05, 0.215).p('#23150f', 0.1, 0.1, 0.01, -0.55, 0.2, 0.228).p('#8a4f2a', 0.36, 0.03, 0.34, -0.55, 0.48, 0.05); c.p('#c98248', 0.3, 0.1, 0.22, 0, 0.72, 0).p('#23150f', 0.1, 0.005, 0.1, 0.02, 0.82, 0).p('#5a2c18', 0.36, 0.03, 0.05, 0.3, 0.8, 0); }));

  c.ponto(-3.85, -3.9, 'atendente', 'Servir no balcão', 0).ponto(-1.95, -3.75, 'caixa', 'Fechar a conta', 0).ponto(-0.4, -3.3, 'pegar', 'Pegar cerveja', 180).ponto(1.35, -3.4, 'olhar', 'Ver o jogo', 180).ponto(5.35, -4.1, 'pegar', 'Pegar um taco', 180).ponto(5.0, 3.55, 'musica', 'Puxar um samba', 0);
  return c.modulo({ id: 'bar-sinuca', nome: 'Bar com sinuca', largura: L, profundidade: P, categoria: 'Comida', descricao: 'Duas mesas de sinuca, balcão com banquetas, jukebox e TV no jogo.' });
}
/** Azulejo azul alternado na meia parede do fundo. */
function azulejos(c: Caneta): void { c.objeto('azulejo', 'detalhe', () => { for (let i = 0; i < 25; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2 === 0) c.p('#3f8fae', 0.4, 0.36, 0.012, -6.05 + i * 0.5, 0.16 + k * 0.4, -P / 2 + 0.2); }); }
