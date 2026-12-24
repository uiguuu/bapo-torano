// O ajuste automático para computador fraco, com relógio simulado: um monitor, uma placa que leva tantos milissegundos por quadro, e a cadência de verdade no meio.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Folego } from '../src/jogo/folego.ts';
import { Cadencia, type LimiteFps } from '../src/jogo/quadros.ts';

interface Cena { hz?: number; limite?: LimiteFps; segundos: number; /** ms que um quadro leva, conforme o nível e o segundo. */ custo: (nivel: number, t: number) => number; /** Acontece antes de cada quadro. */ antes?: (t: number, f: Folego) => boolean | void }
/** Devolve cada troca de nível, com a hora em que aconteceu. */
function jogar({ hz = 60, limite = 60, segundos, custo, antes }: Cena): { trocas: [number, number][]; folego: Folego; alvo: number } {
  const c = new Cadencia(), f = new Folego(3), trocas: [number, number][] = [], periodo = 1000 / hz; c.limite = limite; let t = 0, ultimo = 0;
  while (t < segundos * 1000) {
    let dura = periodo;
    if (c.chegou(t + 1000)) {
      const s = t / 1000, conta = antes?.(s, f) !== false, real = (t - ultimo) / 1000; ultimo = t;
      if (!conta) f.esperar(); else if (f.quadro(real, c.alvo)) trocas.push([Math.round(s), f.nivel]);
      dura = Math.max(1, Math.ceil(custo(f.nivel, s) / periodo - 1e-6)) * periodo; // o monitor só mostra na virada seguinte
    }
    t += dura;
  }
  return { trocas, folego: f, alvo: c.alvo };
}
const niveis = (r: { trocas: [number, number][] }) => r.trocas.map(([, n]) => n);

test('num computador que dá conta, nada muda, em qualquer monitor e limite', () => {
  for (const hz of [59.94, 60, 75, 120, 144, 165, 240]) for (const limite of [30, 60, 0] as const) {
    assert.deepEqual(jogar({ hz, limite, segundos: 300, custo: () => 3 }).trocas, [], `${hz} Hz, limite ${limite}`);
  }
});

test('com limite de 30, 30 quadros por segundo é fluido', () => {
  for (const hz of [60, 75, 144]) assert.deepEqual(jogar({ hz, limite: 30, segundos: 300, custo: () => 25 }).trocas, [], `${hz} Hz`);
});

test('computador lento desce com calma, um nível de cada vez, e para no primeiro que resolve', () => {
  const r = jogar({ segundos: 25, custo: (n) => [30, 22, 12, 10][n] });
  assert.deepEqual(niveis(r), [1, 2]); assert.ok(r.trocas[0][0] >= 5 && r.trocas[0][0] <= 8, `desceu aos ${r.trocas[0][0]} s`);
});

test('travado em 30 o tempo todo, o jogo não acha que o monitor é de 30', () => {
  const r = jogar({ segundos: 12, custo: (n) => (n ? 12 : 30) }); assert.ok(Math.abs(r.alvo - 60) < 1, `alvo ${r.alvo}`); assert.deepEqual(niveis(r), [1]);
});

test('tentativas de voltar ficam cada vez mais raras, sem oscilar', () => {
  const r = jogar({ segundos: 1800, custo: (n) => (n ? 12 : 25) }), voltas = r.trocas.filter(([, n]) => n === 0).map(([s]) => s), esperas = voltas.slice(1).map((s, i) => s - voltas[i]);
  assert.ok(voltas.length >= 3 && voltas.length <= 7, `${voltas.length} tentativas em meia hora`);
  for (let i = 1; i < esperas.length; i++) assert.ok(esperas[i] > esperas[i - 1] * 1.5, `${esperas}`);
});

test('quando a cena fica leve de novo, o visual completo volta e fica', () => {
  const r = jogar({ segundos: 400, custo: (n, t) => (t < 60 ? [40, 30, 25, 14][n] : 8) });
  assert.equal(r.folego.nivel, 0); assert.ok(r.trocas.at(-1)![0] < 300, `voltou aos ${r.trocas.at(-1)![0]} s`); assert.deepEqual(niveis(r).slice(-3), [2, 1, 0]);
});

test('se o desenho mais leve não adianta, o visual completo volta em vez de ficar pior à toa', () => {
  for (const cena of [{ hz: 60, custo: () => 40 }, { hz: 50, custo: () => 3 }]) { // processador lento; monitor de 50 Hz
    const r = jogar({ ...cena, segundos: 1800 }), piores = r.trocas.reduce((s, [t, n], i) => s + (n ? (r.trocas[i + 1]?.[0] ?? 1800) - t : 0), 0);
    assert.deepEqual(niveis(r).slice(0, 4), [1, 2, 3, 0]); assert.ok(piores < 1800 * 0.08, `${piores} s mais leve em 1800`);
  }
});

test('engasgo isolado, aba escondida, pausa e troca de rodada não contam como lentidão', () => {
  const engasgo = (cada: number, ms: number) => { let proximo = cada; return (_: number, t: number) => { if (t < proximo) return 4; proximo = t + cada; return ms; }; };
  assert.deepEqual(jogar({ segundos: 300, custo: engasgo(3, 200) }).trocas, [], 'um engasgo de 200 ms a cada 3 s');
  assert.deepEqual(jogar({ segundos: 300, custo: engasgo(1, 1000) }).trocas, [], 'aba escondida: um quadro por segundo');
  assert.deepEqual(jogar({ segundos: 60, custo: () => 30, antes: () => false }).trocas, [], 'pausado');
  let rodada = 0; assert.deepEqual(jogar({ segundos: 60, custo: (_, t) => (t % 5 < 3 ? 30 : 4), antes: (t, f) => { if (Math.floor(t / 5) !== rodada) { rodada = Math.floor(t / 5); f.esperar(); } } }).trocas, [], 'rodada nova pesada nos primeiros segundos');
});

test('levar a janela para um monitor mais lento não deixa o desenho pior para sempre', () => {
  const c = new Cadencia(), f = new Folego(3); let t = 0; for (const [hz, s] of [[144, 30], [60, 120]]) for (let i = 0, ultimo = t; i < hz * s; i++) { t += 1000 / hz; if (c.chegou(t)) { f.quadro((t - ultimo) / 1000, c.alvo); ultimo = t; } }
  assert.equal(f.nivel, 0); assert.ok(Math.abs(c.alvo - 60) < 1);
});
