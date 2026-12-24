// Tempo da partida, endereço e contas da medição, tudo sem tela.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverEndereco, lerEndereco } from '../src/jogo/endereco.ts';
import { Partida, type Rodada } from '../src/jogo/partida.ts';
import { resumir } from '../src/medicao/estatistica.ts';
import { arco, cosseno, expo, sen } from '../src/sim/contas.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';

const RODADA: Rodada = { semente: 8, ajustes: { ...AJUSTES_PADRAO }, carga: null };
const nova = () => { const p = new Partida(() => {}); p.comecar(RODADA, true); return p; };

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
  const r: Rodada = { semente: 42, ajustes: { ...AJUSTES_PADRAO, forca: 1.7, agarrao: 0 }, carga: 250 };
  assert.deepEqual(lerEndereco(escreverEndereco(r)), r);
  assert.equal(escreverEndereco(RODADA), '#rodada=8');
  const ruim = lerEndereco('#rodada=abc&forca=99&coragem=xis&habitantes=999999');
  assert.deepEqual(ruim, { semente: null, ajustes: { ...AJUSTES_PADRAO, forca: 2.5 }, carga: 1000 });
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
