// Desmaio, morte e autoria, em situações montadas à mão.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo } from '../src/jogo/partida.ts';
import { MAXIMO } from '../src/sim/bairro/povoar.ts';
import { vivo } from '../src/sim/estados.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { LETALIDADE } from '../src/sim/parametros.ts';
import { ferir } from '../src/sim/regras/combate.ts';
import { ehFatal, machucar } from '../src/sim/regras/ferimentos.ts';
import { derramar } from '../src/sim/regras/garrafas.ts';
import { virarMesa } from '../src/sim/regras/moveis.ts';
import type { Estado, Pessoa } from '../src/sim/tipos.ts';
import { calmo as rotina, rodada, rodar, SEMENTES } from './apoio/rodar.ts';

const calmo = (letalidade = 1) => rotina(5, { letalidade });
const andar = (m: Mundo, s: number) => { for (let i = 0; i < s * 60; i++) { m.passo(); m.drenar(); } };
/** Põe alguém em pé, longe dos móveis. */
function soltar(m: Mundo, id: number, x: number, z: number, estado: Estado = 'parado'): Pessoa {
  const p = m.pessoas[id];
  if (p.sentadoEm >= 0) { m.objetos[p.sentadoEm].ocupante = -1; p.sentadoEm = -1; }
  Object.assign(p, { x, z, px: x, pz: z, y: m.chao(x, z), py: m.chao(x, z), estado, tEstado: 0, dur: 99, tRotina: 99 });
  return p;
}

test('o critério de morte é o do trauma ou o da pancada pesada, sem sorteio', () => {
  const m = calmo(), { traumaFatal: t, sobraFatal: s } = LETALIDADE;
  assert.equal(ehFatal(m, t - 1, 0, 'golpe'), false); assert.equal(ehFatal(m, t, 0, 'golpe'), true);
  assert.equal(ehFatal(m, 0, s, 'cadeira'), true); assert.equal(ehFatal(m, 0, s - 1, 'cadeira'), false);
  assert.equal(ehFatal(m, 0, 99, 'golpe'), false, 'soco só mata pelo acúmulo');
  assert.equal(ehFatal(calmo(0), 9999, 9999, 'cadeira'), false); assert.equal(ehFatal(calmo(2), t / 2, 0, 'golpe'), true);
});

test('quem apaga no soco desmaia, acorda e, apanhando de novo, morre', () => {
  const m = calmo(), p = m.pessoas[8];
  for (let i = 0; i < 5; i++) machucar(m, p, 20, 'golpe', 3);
  assert.equal(p.estado, 'desmaiado');
  assert.equal(machucar(m, p, 50, 'cadeira', 3), false); assert.equal(p.trauma, 30, 'apagado não recebe mais dano');
  andar(m, 20); assert.ok(vivo(p) && p.vida > 0 && p.estado !== 'desmaiado');
  // Cada vez que apaga no soco, a próxima fica mais perto de ser a última.
  for (let i = 0; i < 60 && vivo(p); i++) { if (p.estado === 'desmaiado') andar(m, 20); machucar(m, p, 20, 'golpe', 3); }
  assert.equal(p.estado, 'morto'); assert.ok(p.apagoes > 1, `${p.apagoes} desmaios`); assert.equal(m.mortes[0].autor, 3);
  assert.equal(m.pessoas[3].bagunca.feitos.nocaute, p.apagoes); assert.equal(m.pessoas[3].bagunca.feitos.eliminacao, 1);
  andar(m, 90); assert.equal(p.estado, 'morto'); assert.equal(p.vida, 0);
});

test('letalidade zero nunca mata, nem com o resto do painel no máximo', () => {
  for (const s of SEMENTES.slice(0, 8)) { const m = rodar(s, { letalidade: 0, forca: 2, agressividade: 2 }, 90); assert.equal(m.mortes.length, 0); assert.ok(m.pessoas.every(vivo)); }
  const mortes = (letalidade: number) => SEMENTES.reduce((n, s) => n + rodar(s, { letalidade }, 90).mortes.length, 0);
  assert.ok(mortes(2.5) > mortes(0.5) * 1.5);
});

test('quem morre carregando alguém solta, e quem o atacava fica livre', () => {
  const m = calmo(), a = soltar(m, 3, -8, 1, 'agarrando'), v = soltar(m, 4, -8, 1, 'carregado'), c = soltar(m, 5, -7, 1, 'perseguindo');
  a.carregando = v.id; v.carregadoPor = a.id; v.y += 1.4; a.alvo = v.id; c.alvo = a.id; a.vida = 5;
  ferir(m, a, c.id, 27, 1, 0, 3, 'cadeira', 0.5);
  assert.equal(a.estado, 'morto'); assert.equal(a.carregando, -1); assert.equal(v.estado, 'voando'); assert.equal(v.carregadoPor, -1);
  assert.equal(c.alvo, -1); assert.equal(c.estado, 'comemorando');
  andar(m, 6); assert.ok(vivo(v) && v.y === m.chao(v.x, v.z)); assert.equal(v.lancado, false); assert.equal(a.bagunca.feitos.jogado, 0, 'cair das mãos não é ser jogado');
});

test('acidente sem dono não conta para ninguém, mas lembra quem já tinha machucado', () => {
  const m = calmo(), p = m.pessoas[9];
  machucar(m, p, 60, 'cadeira', 4); p.trauma = 90; machucar(m, p, 45, 'escorregao', -1);
  assert.deepEqual([m.mortes[0].autor, m.mortes[0].quemMaisFeriu, m.mortes[0].causa], [-1, 4, 'escorregao']);
  assert.equal(m.pessoas[4].bagunca.feitos.eliminacao, 0);
  const q = m.pessoas[10]; machucar(m, q, 30, 'parede', q.id); assert.equal(q.bagunca.dano, 0, 'machucar a si mesmo não conta');
});

test('escorregar na bebida de alguém é obra de quem derramou', () => {
  const m = calmo(), p = soltar(m, 6, -6, 13.4, 'fugindo');
  Object.assign(p, { destX: 6, destZ: 13.4, folego: 100 });
  for (let i = 0; i < 400 && !m.contagem.escorregoes; i++) { p.tFuga = 0; p.estado = 'fugindo'; p.destX = p.x > 5 ? -6 : p.x < -5 ? 6 : p.destX; p.tAcidente = -9; m.pocas = []; derramar(m, p.x + Math.sign(p.vx) * 0.1, p.z, 0.4, 11); m.passo(); }
  assert.ok(m.contagem.escorregoes > 0); assert.equal(m.pessoas[11].bagunca.feitos.armadilha, 1); assert.ok(m.pessoas[11].bagunca.dano > 0);
});

test('mesa derrubada por quem foi empurrado conta para quem empurrou, mesmo que culpem o outro', () => {
  const m = calmo(), mesa = m.objetos[0];
  virarMesa(m, mesa, 1, 0, 7, 3, 12);
  assert.equal(m.pessoas[7].bagunca.feitos.mesa, 1); assert.equal(m.pessoas[12].bagunca.feitos.mesa, 0); assert.equal(m.pessoas[12].bagunca.dano, 0);
  virarMesa(m, mesa, 1, 0, 7, 3); assert.equal(m.pessoas[7].bagunca.feitos.mesa, 1, 'mesa já virada não conta de novo');
});

test('com muita gente e muitas mortes, a ladeira cheia não trava e termina', { timeout: 120_000 }, () => {
  const m = criarMundo(rodada(4, { letalidade: 3, agressividade: 1.8, contagio: 2.6 }, MAXIMO));
  while (m.fase !== 'fim' && m.t < 420) { m.passo(); m.drenar(); }
  assert.equal(m.fase, 'fim', `ainda em ${m.fase}`); assert.ok(m.mortes.length > 4, `${m.mortes.length} mortes`);
});
