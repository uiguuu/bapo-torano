// Tempo da partida, endereço e contas da medição, tudo sem tela.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverEndereco, lerEndereco } from '../src/jogo/endereco.ts';
import { Cronica } from '../src/jogo/cronica.ts';
import { LOTACAO, Partida, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { resumir } from '../src/medicao/estatistica.ts';
import { arco, cosseno, expo, sen } from '../src/sim/contas.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import type { Evento } from '../src/sim/tipos.ts';

const RODADA: Rodada = rodadaPadrao('ladeira', 8);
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
  const r: Rodada = { mapa: 'ladeira', semente: 42, ajustes: { ...AJUSTES_PADRAO, forca: 1.7, agarrao: 0, preparo: 0.25 }, moradores: 100, ensaio: null };
  assert.deepEqual(lerEndereco(escreverEndereco(r, 61.5)), { rodada: r, t: 61.5 });
  for (const mapa of ['ladeira', 'vila'] as const) assert.deepEqual(lerEndereco(escreverEndereco(rodadaPadrao(mapa, 7))), { rodada: rodadaPadrao(mapa, 7), t: null });
  const ruim = lerEndereco('#mapa=ladeira&rodada=abc&forca=99&coragem=xis&moradores=999999&t=-3');
  assert.deepEqual(ruim, { rodada: { mapa: 'ladeira', semente: null, ajustes: { ...AJUSTES_PADRAO, forca: 2.5 }, moradores: LOTACAO.ladeira.max, ensaio: null }, t: null });
  assert.deepEqual(lerEndereco('').rodada, { ...rodadaPadrao('ladeira', 1), semente: null });
});

test('endereço antigo, com mapa ou chave que saiu do jogo, abre a ladeira normalmente', () => {
  for (const mapa of ['boteco', 'quarteirao', 'patio']) assert.deepEqual(lerEndereco(`#mapa=${mapa}&rodada=8&moradores=60&preparo=1&t=20`), { rodada: rodadaPadrao('ladeira', 8), t: null }, mapa);
  // Da versão 3, sem mapa: era o boteco. habitantes era o pátio.
  for (const velho of ['#rodada=8', '#rodada=8&habitantes=250', '#rodada=8&agressividade=1.8']) assert.deepEqual(lerEndereco(velho).rodada, rodadaPadrao('ladeira', 8), velho);
  const chaves = '&briga=1&espalha=1&motoristas=1&rotas=novas', novo = '#mapa=ladeira&rodada=5&moradores=120&preparo=0.25&contagio=2.6&t=30';
  assert.deepEqual(lerEndereco(novo + chaves), lerEndereco(novo)); assert.deepEqual(lerEndereco(`${novo}&briga=0&motoristas=0`), lerEndereco(novo));
  assert.ok(!/briga|espalha|motoristas|rotas/.test(escreverEndereco(lerEndereco(novo + chaves).rodada as Rodada)));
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
