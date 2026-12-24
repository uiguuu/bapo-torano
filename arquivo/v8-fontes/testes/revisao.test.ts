import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Cronica, momentos } from '../src/jogo/cronica.ts';
import { MAX_FOTOS } from '../src/jogo/fita.ts';
import { Partida, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { classificar } from '../src/sim/placar.ts';
import type { Evento } from '../src/sim/tipos.ts';

const RODADA: Rodada = { ...rodadaPadrao('quarteirao', 5), ajustes: doPerfil('intenso') };
const abrir = (r: Rodada, acontecer: (e: Evento) => void = () => {}) => { let chegadas = 0; const p = new Partida({ acontecer, chegar: () => { chegadas++; } }); p.comecar(r, true); return { p, chegadas: () => chegadas }; };
const placar = (p: Partida) => JSON.stringify(classificar(p.mundo.pessoas, p.mundo.mortes).ranking.map((c) => [c.pessoa.nome, c.pontos]));

test('voltar, avançar e andar passo a passo não muda a rodada, nem repete ponto ou acontecimento', () => {
  const reta = abrir(RODADA).p, FIM = 60 * 70;
  const marcos = new Map<number, string>();
  while (reta.mundo.tick < FIM) { reta.passo(); if (reta.mundo.tick % 100 === 0) marcos.set(reta.mundo.tick, reta.mundo.assinatura()); }
  const avisos: Evento[] = [], { p, chegadas } = abrir(RODADA, (e) => avisos.push(e));
  while (p.mundo.tick < 2000) p.passo();
  const ouvidos = avisos.length;
  for (const alvo of [1400, 1399, 1400, 100, 3500, 2900, 0, 4200]) { p.irPara(alvo); p.procurar(); assert.equal(p.mundo.tick, alvo); if (marcos.has(alvo)) assert.equal(p.mundo.assinatura(), marcos.get(alvo), `passo ${alvo}`); }
  assert.equal(avisos.length, ouvidos, 'a busca precisa ser calada'); assert.equal(chegadas(), 8);
  assert.deepEqual(p.cronica.eventos, reta.cronica.eventos); assert.equal(placar(p), placar(reta));
  p.irPara(2000); p.procurar(); const n = p.cronica.eventos.length; for (let i = 0; i < 1500; i++) p.passo();
  assert.equal(p.cronica.eventos.length, n, 'rever não anota de novo'); assert.ok(avisos.length > ouvidos, 'mas quem revê ouve');
});

test('a fita tem memória limitada e ainda chega em qualquer ponto', () => {
  const { p } = abrir({ ...RODADA, mapa: 'boteco', semente: 7, moradores: 26, ajustes: doPerfil('v3') });
  while (p.mundo.fase !== 'fim') p.passo();
  // Força uma rodada artificialmente longa: só a fita importa aqui.
  p.mundo.fase = 'rotina'; p.mundo.tFim = -1; for (let i = 0; i < 60 * 420; i++) p.passo();
  assert.ok(p.fita.quantas <= MAX_FOTOS, `${p.fita.quantas} fotos`);
  const topo = p.cronica.topo; p.irPara(3000); p.procurar(); assert.equal(p.mundo.tick, 3000); assert.equal(p.cronica.topo, topo);
});

test('a crônica tem limite e os momentos marcam a chegada da briga a um lugar novo', () => {
  const c = new Cronica(3), e = (tipo: Evento['tipo'], t: number, regiao = 0): Evento => ({ tipo, t, x: 0, y: 0, z: 0, a: 0, b: 1, c: -1, regiao });
  c.anotar(1, [e('golpe', 0.1)]); c.anotar(1, [e('golpe', 0.1)]); assert.equal(c.eventos.length, 1);
  c.anotar(2, [e('entrou', 0.2), e('entrou', 0.3, 6)]); c.anotar(3, [e('morreu', 0.4)]); assert.equal(c.eventos.length, 3); assert.equal(c.topo, 3);
  assert.deepEqual(momentos(c.eventos).map((m) => [m.e.tipo, m.t]), [['golpe', 0.1], ['entrou', 0.3]]);
});
