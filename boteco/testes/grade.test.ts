// O tamanho da interface: folga em volta no computador, botões grandes no celular.
import assert from 'node:assert/strict';
import test from 'node:test';
import { medirGrade } from '../src/ui/telas/grade.ts';

test('no computador as peças cabem numa área menor que a janela', () => {
  for (const [w, h] of [[960, 560], [1024, 768], [1280, 720], [1366, 641], [1920, 945], [1920, 1080], [2560, 1080], [2560, 1440], [3840, 2160]]) {
    const g = medirGrade(w, h), onde = `${w}×${h}`; assert.ok(g.monitor, onde); assert.ok(Number.isInteger(g.n), onde);
    for (const k of [g.inicio, g.fim]) assert.ok(640 * k * g.n <= w * 0.94 && 360 * k * g.n <= h * 0.91, `sem folga em ${onde}`);
    if (h >= 720) assert.ok(360 * g.fim * g.n <= h * 0.71, `alto demais em ${onde}`);
    assert.ok(g.b >= 1.5 && 19 * g.b >= 28, `botão pequeno demais em ${onde}`);
  }
});

test('celular e tela de toque ficam com os botões grandes', () => {
  for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [667, 375], [844, 390]]) { const g = medirGrade(w, h); assert.equal(g.monitor, false); assert.ok(g.b >= 2); }
  const tablet = medirGrade(1024, 768, true); assert.equal(tablet.monitor, false); assert.ok(tablet.b >= 2);
});
