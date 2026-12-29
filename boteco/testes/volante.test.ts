// Moradores ao volante, versão 7: as situações normais e as piores, uma de cada vez, sempre com as conferências do fiscal.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { explodir } from '../src/sim/ambiente/explosao.ts';
import { capotar, perderControle } from '../src/sim/ambiente/colisao.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { LADEIRA_V6, LADEIRA_V7 } from '../src/sim/perfis.ts';
import { machucar } from '../src/sim/regras/ferimentos.ts';
import { fugir } from '../src/sim/regras/fuga.ts';
import { pontos } from '../src/sim/regras/bagunca.ts';
import type { Evento, Pessoa } from '../src/sim/tipos.ts';
import { embarcar } from '../src/sim/volante/embarque.ts';
import { aoLado, dandoAVolta, motorista, VAGAS } from '../src/sim/volante/lugares.ts';
import { Fiscal } from './apoio/fiscal.ts';
import { LIMITE } from './ritmo-rodadas.ts';

function rua(semente = 5) {
  const m = criarMundo(rodadaPadrao('ladeira', semente), false), f = new Fiscal(m), ev: Evento[] = [];
  const andar = (s: number) => { for (let i = 0; i < s * 60; i++) ev.push(...f.passo()); };
  const ate = (g: () => boolean, max = 60) => { for (let i = 0; i < max * 60 && !g(); i++) ev.push(...f.passo()); assert.ok(g(), 'não chegou lá'); };
  return { m, f, ev, andar, ate };
}
const matar = (m: Mundo, p: Pessoa, autor: number, causa: 'tiro' | 'batida' | 'explosao') => { p.vida = 1; p.trauma = 999; machucar(m, p, 50, causa, autor); assert.equal(p.estado, 'morto'); };
const rodando = (m: Mundo) => m.carros.find((c) => c.estado === 'andando' && c.x > -12 && c.x < 8 && motorista(m, c))!;
const dentro = (m: Mundo) => m.pessoas.filter((p) => p.carona.em >= 0);

test('a ladeira abre com motoristas; ligar isso nos outros mapas não muda nada', () => {
  assert.deepEqual(rodadaPadrao('ladeira', 1).ajustes, LADEIRA_V7); assert.deepEqual({ ...LADEIRA_V7, motoristas: 0 }, LADEIRA_V6);
  for (const mapa of ['quarteirao', 'boteco'] as const) { const r = rodadaPadrao(mapa, 8), a = criarMundo(r), b = criarMundo({ ...r, ajustes: { ...r.ajustes, motoristas: 1 } }); for (let i = 0; i < 60 * 30; i++) { a.passo(); b.passo(); } assert.equal(a.assinatura(), b.assinatura(), mapa); }
});

test('a rua amanhece com três motoristas, um passageiro e carros vazios nas vagas, sem ninguém a mais', () => {
  for (let s = 1; s <= 12; s++) {
    const m = criarMundo(rodadaPadrao('ladeira', s)), l = dentro(m); assert.equal(m.pessoas.length, 120); assert.equal(l.length, 4); assert.equal(l.filter((p) => p.carona.lugar === 0).length, 3);
    assert.ok(l.every((p) => p.papel === 'morador' && p.nome)); const v = m.carros.filter((c) => c.vaga >= 0); assert.equal(v.length, 2); assert.ok(v.every((c) => c.x === VAGAS.x[c.vaga] && c.lugares.every((id) => id < 0)));
  }
});

test('sem briga nenhuma, moradores entram, dirigem, estacionam e descem, e ninguém se machuca', () => {
  const { m, ev, andar } = rua(4); andar(90); const n = (t: string) => ev.filter((e) => e.tipo === t).length;
  assert.ok(n('embarcou') >= 3 && n('partiu') >= 3 && n('desembarcou') >= 3, `${n('embarcou')} embarques, ${n('partiu')} partidas, ${n('desembarcou')} descidas`);
  assert.equal(m.contagem.atropelamentos, 0); assert.ok(m.pessoas.every((p) => p.vida === 100)); assert.equal(n('colidiu'), 0);
});

test('quem dá a volta no quarteirão continua na rodada e reaparece logo', () => {
  const { m, ate, andar } = rua(3); let quem = -1; ate(() => { quem = m.pessoas.findIndex((p) => dandoAVolta(m, p)); return quem >= 0; }); const p = m.pessoas[quem], nome = p.nome;
  assert.ok(p.x >= m.planta.limite.x0); ate(() => !dandoAVolta(m, p), 12); andar(1); assert.equal(m.pessoas[quem].nome, nome); assert.equal(m.pessoas.length, 120);
});

test('entrada da rua fechada: quem estava fora volta a pé em vez de sumir', () => {
  const { m, ate } = rua(3); ate(() => m.pessoas.some((p) => dandoAVolta(m, p))); const p = m.pessoas.find((q) => dandoAVolta(m, q))!, sobra = m.carros.filter((c) => c.id !== p.carona.em);
  const tapar = () => sobra.slice(0, 2).forEach((c, i) => { if (dentro(m).some((q) => q.carona.em === c.id)) return; Object.assign(c, { estado: 'queimado', x: -21, px: -21, z: i ? 10 : 8.2, pz: i ? 10 : 8.2, vaga: -1 }); });
  for (const c of sobra.slice(0, 2)) for (const id of [...c.lugares]) if (id >= 0) { const q = m.pessoas[id]; if (q.carona.em === c.id) { matar(m, q, -1, 'batida'); } }
  m.passo(); m.drenar(); tapar(); for (let i = 0; i < 60 * 16 && p.carona.em >= 0; i++) { m.passo(); m.drenar(); }
  assert.equal(p.carona.em, -1); assert.ok(p.estado !== 'embarcado' && p.x < -20, `${p.estado} em ${p.x}`);
});

test('fugindo, entra no carro, quem perseguia desiste, e o carro sai às pressas', () => {
  const { m, ev, ate, andar } = rua(4), c = m.carros.find((x) => x.vaga >= 0)!, [p, q] = m.pessoas.filter((x) => x.papel === 'morador' && x.estado === 'parado' && x.rodas.em < 0 && x.rodas.empurra < 0); m.fase = 'confusao';
  const porta = aoLado(m, c)!; Object.assign(p, { x: porta.x, z: porta.z, px: porta.x, pz: porta.z, y: m.chao(porta.x, porta.z), py: m.chao(porta.x, porta.z), destX: porta.x, destZ: porta.z }); m.estado(p, 'fugindo'); p.tFuga = 0; p.olhando = q.id;
  c.lugares[0] = p.id; p.carona.quer = c.id; p.carona.lugar = 0; q.alvo = p.id; m.estado(q, 'perseguindo');
  assert.ok(embarcar(m, p)); assert.equal(q.alvo, -1); assert.equal(q.estado, 'ofegante'); assert.equal(m.contagem.fugasDeCarro, 1); assert.ok(c.fuga);
  andar(0.5); ate(() => ev.some((e) => e.tipo === 'partiu' && e.a === p.id && e.forca === 1), 15);
});

test('a vontade de fugir de carro aparece sozinha quando há um carro mais perto que o perigo', () => {
  let foi = 0; for (let s = 1; s <= 14; s++) { const { m } = rua(s), c = m.carros.find((x) => x.vaga >= 0)!, [p] = m.pessoas.filter((x) => x.papel === 'morador' && x.estado === 'parado' && x.rodas.em < 0 && x.rodas.empurra < 0); m.fase = 'confusao'; Object.assign(p, { x: c.x, z: 14, px: c.x, pz: 14 }); p.y = p.py = m.chao(c.x, 14); fugir(m, p, -1, { x: c.x, z: 19 }); if (p.carona.quer === c.id) foi++; }
  assert.ok(foi >= 2 && foi <= 12, `${foi} de 14`);
});

test('motorista apagado ou morto ao volante: sai do banco, o carro perde a linha e ninguém ressuscita', () => {
  for (const fim of ['apaga', 'morre'] as const) {
    const { m, ate, andar } = rua(6); ate(() => !!rodando(m)); const c = rodando(m), p = motorista(m, c)!; m.fase = 'confusao'; const autor = m.pessoas.find((q) => q !== p && q.carona.em < 0)!;
    if (fim === 'morre') matar(m, p, autor.id, 'tiro'); else m.estado(p, 'desmaiado', 5);
    m.passo(); m.drenar(); m.passo(); m.drenar(); assert.equal(p.carona.em, -1); assert.ok(!c.lugares.includes(p.id)); assert.equal(c.estado as string, 'desgovernado');
    andar(8); assert.ok(['parado', 'queimado'].includes(c.estado)); if (fim === 'morre') assert.equal(p.estado, 'morto');
  }
});

test('batida machuca quem está dentro, com a conta de quem causou, e nunca da própria pessoa', () => {
  const { m, ate, andar } = rua(6); ate(() => !!rodando(m)); const c = rodando(m), p = motorista(m, c)!, autor = m.pessoas.find((q) => q.carona.em < 0 && q.papel === 'morador')!; m.fase = 'confusao';
  perderControle(m, c, autor.id, 0.8, 0, 1, 2); c.dano += 30; andar(0.1); assert.ok(p.vida < 100); assert.ok(p.feridas.get(autor.id)! > 0); assert.ok(autor.bagunca.dano > 0); assert.equal(pontos(p), 0);
  const { m: n, ate: ate2 } = rua(6); ate2(() => !!rodando(n)); const d = rodando(n), eu = motorista(n, d)!; n.fase = 'confusao'; perderControle(n, d, eu.id, 0.8, 0, 1, 2); d.dano += 30; n.passo(); assert.ok(eu.vida < 100); assert.ok(n.drenar().filter((e) => e.tipo === 'ferido' && e.a === eu.id).every((e) => e.credito === -1), 'ninguém pontua por se machucar'); assert.ok(n.mortes.every((x) => x.autor !== eu.id));
});

test('capotou: uns são cuspidos, os outros saem do carro depois, e todos terminam fora dele', () => {
  let cuspidos = 0, ficaram = 0;
  for (let s = 1; s <= 7; s++) { const { m, ate, andar } = rua(s); ate(() => !!rodando(m), 90); const c = rodando(m), p = motorista(m, c)!; m.fase = 'confusao'; perderControle(m, c, -1, 0.8, 0, 1, 1); capotar(m, c, 5, 1); m.passo(); m.drenar(); m.passo(); m.drenar(); if (p.estado === 'voando') cuspidos++; else ficaram++; andar(10); assert.equal(p.carona.em === c.id, false, `semente ${s}: ${p.estado}`); }
  assert.ok(cuspidos > 0 && ficaram > 0, `${cuspidos} cuspidos, ${ficaram} ficaram`);
});

test('carro fumegando: dá tempo de sair correndo; quem fica voa com a explosão', () => {
  const { m, ev, ate, andar } = rua(6); ate(() => !!rodando(m)); const c = rodando(m), p = motorista(m, c)!; m.fase = 'confusao'; Object.assign(c, { estado: 'parado', vx: 0, vz: 0, tEstoura: m.t + 4 }); andar(0.6); assert.equal(p.carona.em, -1); assert.equal(p.estado, 'fugindo'); assert.ok(ev.some((e) => e.tipo === 'desembarcou' && e.a === p.id && e.forca === 1));
  const b = rua(6); b.ate(() => !!rodando(b.m)); const d = rodando(b.m), q = motorista(b.m, d)!; b.m.fase = 'confusao'; Object.assign(d, { estado: 'parado', vx: 0, vz: 0, tEstoura: b.m.t }); b.andar(0.1); assert.equal(q.carona.em, -1); assert.ok(q.vida < 100); assert.equal(d.estado, 'queimado'); assert.equal(b.ev.filter((e) => e.tipo === 'cuspido' && e.a === q.id).length, 1); b.andar(6);
});

test('explosão ao lado, tiro e morte no meio do embarque não deixam banco preso', () => {
  const { m, ate, andar } = rua(4); ate(() => m.pessoas.some((p) => p.carona.fase === 'entrando')); const p = m.pessoas.find((q) => q.carona.fase === 'entrando')!, c = m.carros[p.carona.em]; m.fase = 'confusao'; matar(m, p, -1, 'explosao'); m.passo(); m.drenar(); assert.ok(!c.lugares.includes(p.id));
  explodir(m, c.x, c.z - 1.5, -1, 3); andar(12); assert.ok(dentro(m).every((q) => m.carros[q.carona.em].lugares[q.carona.lugar] === q.id));
  const b = rua(6); b.ate(() => !!rodando(b.m)); const q = motorista(b.m, rodando(b.m))!; b.m.fase = 'confusao'; machucar(b.m, q, 500, 'tiro', -1); b.m.drenar(); b.andar(3); assert.equal(q.estado, 'morto'); assert.equal(q.carona.em, -1);
});

test('explosão colada num carro parado fere quem está sentado nele e não acende a rua inteira', () => {
  const { m, ate } = rua(6); ate(() => !!rodando(m)); const c = rodando(m), p = motorista(m, c)!, longe = m.carros.find((o) => o !== c && o.vaga >= 0)!; m.fase = 'confusao'; Object.assign(c, { estado: 'parado', vx: 0, vz: 0 }); explodir(m, c.x + 2.4, c.z, -1, 3.6); m.passo(); m.passo(); assert.ok(p.vida < 100, `vida ${p.vida}`); assert.equal(longe.tEstoura, Infinity);
});

test('voltar no tempo com gente dentro do carro repete tudo igual', () => {
  const m = criarMundo(rodadaPadrao('ladeira', 2)); while (m.t < 13.3) { m.passo(); m.drenar(); } assert.ok(m.pessoas.some((p) => p.carona.fase === 'entrando')); const f = fotografar(m);
  const seguir = () => { const e: string[] = []; for (let i = 0; i < 60 * 25; i++) { m.passo(); for (const x of m.drenar()) e.push(`${x.tipo}${x.a}`); } return `${m.assinatura()} ${JSON.stringify(m.pessoas.map((p) => p.carona))} ${e.join()}`; }; const a = seguir(); revelar(m, f); assert.equal(seguir(), a);
});

test('rodadas inteiras terminam, com todas as conferências, e a rua não vira o assunto', () => {
  let embarques = 0, porBatida = 0, mortes = 0;
  for (const s of [2, 8]) { const m = criarMundo(rodadaPadrao('ladeira', s)), f = new Fiscal(m); while (m.fase !== 'fim' && m.t < LIMITE) f.passo(); f.final(LIMITE); embarques += m.contagem.embarques; mortes += m.mortes.length; porBatida += m.mortes.filter((x) => x.causa === 'batida' || x.causa === 'atropelado').length; }
  assert.ok(embarques >= 4); assert.ok(porBatida <= mortes * 0.25, `${porBatida} de ${mortes}`);
});
