// Tempo da partida, endereço e contas da medição, tudo sem tela.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverEndereco, lerEndereco } from '../src/jogo/endereco.ts';
import { Cronica } from '../src/jogo/cronica.ts';
import { Partida, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { resumir } from '../src/medicao/estatistica.ts';
import { arco, cosseno, expo, sen } from '../src/sim/contas.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import type { Evento } from '../src/sim/tipos.ts';

const RODADA: Rodada = rodadaPadrao('boteco', 8);
const nova = () => { const p = new Partida({ acontecer: () => {}, chegar: () => {} }); p.comecar(RODADA, true); return p; };

test('o ritmo do monitor não muda a rodada', () => {
  const fim = 60 * 40, assinaturas = [30, 60, 75, 144].map((hz) => {
    const p = nova();
    while (p.mundo.tick < fim) p.quadro(Math.min(1 / hz, (fim - p.mundo.tick) / 60 + 1e-9));
    return p.mundo.assinatura();
  });
  assert.equal(new Set(assinaturas).size, 1, assinaturas.join(' '));
});

test('pausa congela, velocidade só muda o ritmo e repetir começa do zero', () => {
  const p = nova(), inicio = p.mundo.assinatura();
  for (let i = 0; i < 600; i++) p.quadro(1 / 60);
  p.pausada = true;
  const parada = p.mundo.assinatura();
  for (let i = 0; i < 100; i++) assert.equal(p.quadro(1 / 60), 0);
  assert.equal(p.mundo.assinatura(), parada);
  p.pausada = false; p.velocidade = 2; const antes = p.mundo.tick;
  for (let i = 0; i < 60; i++) p.quadro(1 / 60);
  assert.ok(Math.abs(p.mundo.tick - antes - 120) <= 1);
  p.comecar(p.rodada, true);
  assert.equal(p.mundo.assinatura(), inicio);
});

test('o endereço guarda a rodada inteira e ignora valores estranhos', () => {
  const r: Rodada = { mapa: 'quarteirao', semente: 42, ajustes: { ...AJUSTES_PADRAO, forca: 1.7, agarrao: 0, preparo: 0.25 }, moradores: 100, rotas: 'novas', ensaio: null };
  assert.deepEqual(lerEndereco(escreverEndereco(r, 61.5)), { rodada: r, t: 61.5 });
  assert.equal(escreverEndereco(RODADA), '#mapa=boteco&rodada=8');
  const ruim = lerEndereco('#mapa=marte&rodada=abc&forca=99&coragem=xis&habitantes=999999&t=-3');
  assert.deepEqual(ruim, { rodada: { mapa: 'patio', semente: null, ajustes: { ...AJUSTES_PADRAO, forca: 2.5 }, moradores: 1000, rotas: 'natural', ensaio: null }, t: null });
  // Endereços da versão 3 continuam valendo, com o tempo de golpe dela.
  assert.deepEqual(lerEndereco('#rodada=8').rodada, RODADA);
  assert.equal(lerEndereco('#rodada=8&habitantes=250').rodada.mapa, 'patio');
  const aberto = lerEndereco('').rodada; assert.equal(aberto.mapa, 'ladeira'); assert.equal(aberto.ajustes.preparo, 0.25);
});

test('uma rodada comprida com mil pessoas cabe inteira na crônica', () => {
  const c = new Cronica(), e = { t: 0 } as Evento; for (let k = 1; k <= 4000; k++) c.anotar(k, Array<Evento>(10).fill(e)); // a mais comprida medida, a rodada 6 da vila, tem 32 mil
  assert.equal(c.eventos.length, 40000);
});

test('mediana e p95', () => {
  const r = resumir(Array.from({ length: 100 }, (_, i) => 100 - i));
  assert.equal(r.mediana, 51); assert.equal(r.p95, 96); assert.equal(r.min, 1); assert.equal(r.max, 100); assert.equal(r.amostras, 100);
});

test('as contas próprias da simulação batem com as do sistema', () => {
  for (let i = -500; i <= 500; i++) {
    const x = i * 0.037, y = ((i * 7919) % 1000) / 100 - 5, perto = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${x} ${y}: ${a} × ${b}`);
    perto(sen(x), Math.sin(x)); perto(cosseno(x), Math.cos(x)); perto(arco(x, y), Math.atan2(x, y)); perto(expo(-Math.abs(x) / 20), Math.exp(-Math.abs(x) / 20));
  }
  assert.equal(arco(0, 0), 0); assert.equal(arco(0, 1), 0);
});
