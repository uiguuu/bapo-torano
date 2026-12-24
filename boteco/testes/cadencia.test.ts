// O limite de FPS: ritmo regular em qualquer monitor, e nunca um intervalo diferente do outro.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Cadencia, type LimiteFps, passoDoMonitor } from '../src/jogo/quadros.ts';

/** Quantos quadros saem por segundo e os intervalos diferentes entre eles, em atualizações do monitor. */
function correr(hz: number, limite: LimiteFps): { fps: number; intervalos: number[] } {
  const c = new Cadencia(), saiu: number[] = []; c.limite = limite;
  for (let i = 0; i < hz * 6; i++) if (c.chegou(1000 + (i * 1000) / hz + ((i * 7) % 3) * 0.1) && i >= hz * 2) saiu.push(i);
  return { fps: saiu.length / 4, intervalos: [...new Set(saiu.slice(1).map((v, i) => v - saiu[i]))] };
}
test('cada quadro dura o mesmo número de atualizações do monitor', () => {
  for (const hz of [50, 60, 75, 90, 100, 120, 144, 165, 240]) for (const limite of [30, 60, 0] as const) { const r = correr(hz, limite); assert.equal(r.intervalos.length, 1, `${hz} Hz, limite ${limite}: ${r.intervalos}`); }
});
test('o ritmo fica perto do limite escolhido', () => {
  for (const [hz, limite, fps] of [[60, 60, 60], [75, 60, 75], [120, 60, 60], [144, 60, 72], [165, 60, 55], [240, 60, 60], [60, 30, 30], [75, 30, 37.5], [144, 30, 36], [75, 0, 75], [144, 0, 144]] as const) assert.ok(Math.abs(correr(hz, limite).fps - fps) < 0.6, `${hz} Hz com ${limite}: ${correr(hz, limite).fps}`);
  assert.equal(passoDoMonitor(75.03, 60), 1); assert.equal(passoDoMonitor(143.9, 60), 2);
});
test('um quadro pesado não muda o ritmo do monitor que foi medido', () => {
  const c = new Cadencia(); let t = 1000; for (let i = 0; i < 400; i++) { t += i % 5 ? 1000 / 144 : 3000 / 144; c.chegou(t); }
  assert.ok(Math.abs(c.alvo - 72) < 1, `${c.alvo}`);
});
