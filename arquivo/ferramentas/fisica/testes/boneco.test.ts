import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FACETADO } from '../src/do-jogo/cena/modelos/facetado.ts';
import { CORPO } from '../src/do-jogo/sim/parametros.ts';
import { ESCALA } from '../src/do-jogo/cena/modelos/medidas.ts';
import { FORMA_PARTE } from '../src/fisica/boneco.ts';
import { dist, girar, mais, v3 } from '../src/fisica/contas.ts';
import { abrir, andar, disparar } from './apoio.ts';

test('o Bapinho é o mesmo do jogo, sem uma vírgula de diferença', async () => {
  const { COPIADOS, mudou } = await import(new URL('../copiar-do-jogo.mjs', import.meta.url).href); for (const f of COPIADOS) assert.equal(mudou(f), false, `${f} mudou no jogo; rode npm run copiar-do-jogo`);
  assert.match(readFileSync(new URL('../../../../boteco/src/sim/parametros.ts', import.meta.url), 'utf8'), new RegExp(`altura: ${CORPO.altura}\\b`));
});
test('as formas de colisão cabem no desenho', () => {
  const p = FACETADO.criar();
  for (const [parte, geo] of [['cabeca', p.cabeca], ['bracoE', p.bracoE], ['pernaE', p.perna]] as const) {
    geo.computeBoundingBox(); const b = geo.boundingBox!, f = FORMA_PARTE[parte], alto = (b.max.y - b.min.y) * ESCALA;
    const h = f.f === 'casco' ? Math.max(...f.pontos.filter((_, i) => i % 3 === 1)) * 2 : f.f === 'capsula' ? (f.h + f.r) * 2 : f.f === 'caixa' ? f.hy * 2 : 0;
    assert.ok(h <= alto * 1.05 && h > alto * 0.6, `${parte}: colisão ${h.toFixed(2)}, desenho ${alto.toFixed(2)}`);
  }
});
for (const [jeito, forca, firmeza] of [[0, 3.5, 30], [1, 8, 0], [2, 8, 100], [3, 8, 60]]) test(`tombo jeito ${jeito}, força ${forca}, firmeza ${firmeza}: juntas não abrem e ninguém atravessa a escada`, () => {
  const s = disparar(andar(abrir('escadaria', { jeito, forca, firmeza, gente: 3 }), 10)), m = s.mundo; let abriu = 0;
  andar(s, 700, () => { for (const b of m.bonecos) if (!b.fora && !b.emPe) for (const { j } of (b as unknown as { juntas: { j: import('@dimforge/rapier3d-deterministic-compat').ImpulseJoint }[] }).juntas) { const a = j.body1(), c = j.body2(); abriu = Math.max(abriu, dist(mais(a.translation(), girar(a.rotation(), j.anchor1())), mais(c.translation(), girar(c.rotation(), j.anchor2())))); } });
  assert.ok(abriu < 0.09, `junta abriu ${abriu.toFixed(3)} m`);
  for (const b of m.bonecos) for (const c of b.lista) if (!b.fora) assert.ok(c.p.y > -0.3, `${c.p.y}`);
});
test('empurrão derruba e quase sempre leva até embaixo', () => {
  let chegou = 0; for (const forca of [3, 3.5, 4, 5, 6]) { const s = disparar(abrir('escadaria', { forca })), y0 = s.mundo.bonecos[0].centro().y; andar(s, 480); if (s.mundo.bonecos[0].centro().y < y0 * 0.35) chegou++; } assert.ok(chegou >= 3, `${chegou} de 5`);
});
test('encostão não derruba quem está de pé, tranco derruba', () => {
  const s = andar(abrir('pilhas'), 5), b = s.mundo.bonecos[0], p = b.centro(); assert.ok(b.emPe);
  s.mandar({ t: 'empurrar', o: v3(p.x, p.y, p.z + 5), d: v3(0, 0, -1), forca: 5 }); andar(s, 90); assert.equal(b.emPe, false); assert.ok(dist(b.centro(), p) > 0.4);
});
