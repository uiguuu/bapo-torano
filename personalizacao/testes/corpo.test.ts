// O Bapinho daqui é o mesmo do jogo? Compara com boteco/, só lendo. Sem a pasta do jogo, estes testes são pulados.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { diferentes, temJogo } from '../ferramentas/sincronizar.mjs';
import { ANIMACOES, Ator } from '../src/bapinho/animacoes.ts';
import { FACETADO } from '../src/original/cena/modelos/facetado.ts';
import { ESCALA } from '../src/original/cena/modelos/medidas.ts';
import { BRACO, PE, PERNA, TRONCO } from '../src/pecas/kit/corpo.ts';
import type { Anel } from '../src/pecas/kit/formas.ts';
import { CATALOGO } from '../src/pecas/catalogo.ts';
import { Elenco } from '../src/cena/elenco.ts';
import { original, vestir } from '../src/visual/formato.ts';

const skip = temJogo() ? false : 'a pasta boteco/ não está ao lado';
test('a cópia do corpo, das poses e do pixel art é igual à do jogo', { skip }, () => assert.deepEqual(diferentes(), []));

test('em todas as animações as juntas batem com as do jogo', { skip }, async () => {
  const { Personagens } = await import(new URL('../../boteco/src/cena/personagens.ts', import.meta.url).href), NOMES = ['cabeca', 'tronco', 'bracoE', 'bracoD', 'pernaE', 'pernaD'] as const;
  for (const a of ANIMACOES) {
    const ator = new Ator(0), jogo = new Personagens(1, 'facetado'), b = jogo.bonecos[0], mundo = (ator as unknown as { mundo: Record<string, unknown> }).mundo; Object.assign(mundo, { planta: {}, mortes: [], contagem: { golpes: 0 } }); ator.tocar(a.id); b.sentado = 0;
    for (let i = 0; i < a.ciclo * 60 * 1.3; i++) {
      ator.avancar(1 / 60); jogo.mover(mundo, ator.pessoa, b, 1, 1 / 60); b.raiz.updateMatrixWorld(true);
      for (const n of NOMES) { const x = ator.esqueleto.juntas[n].matrixWorld.elements, y = b[n].matrixWorld.elements; for (let k = 0; k < 16; k++) assert.ok(Math.abs(x[k] - y[k]) < 1e-6, `${a.id}, ${n}, quadro ${i}`); }
    }
  }
});

test('os anéis das roupas são os anéis do corpo', () => {
  const g = FACETADO.criar(), dentro = (geo: T.BufferGeometry, aneis: Anel[]) => { const p = geo.getAttribute('position'), v = [...Array(p.count).keys()].map((i) => [p.getX(i), p.getY(i), p.getZ(i)]); for (const [y, rx, rz, x = 0, z = 0] of aneis) { const n = v.filter((q) => Math.abs(q[1] - y) < 1e-5); assert.ok(n.length >= 4, `sem anel em ${y}`); const lx = Math.max(...n.map((q) => q[0] - x)), lz = Math.max(...n.map((q) => q[2] - z)); assert.ok(lx <= rx + 0.002 && lx >= rx * 0.8, `x em ${y}: ${lx} de ${rx}`); assert.ok(lz <= rz + 0.002 && lz >= rz * 0.8, `z em ${y}: ${lz} de ${rz}`); } };
  dentro(g.tronco, TRONCO); dentro(g.bracoE, BRACO); dentro(g.perna, PERNA); dentro(g.perna, PE);
});

test('vestir não muda o corpo: mesmas geometrias, material e altura de 1,38 m', () => {
  const nu = new Ator(0), g = FACETADO.criar(); nu.assentar(1); const e = new Elenco([nu]), corpo = () => e.grupo.children.filter((m) => (m as T.InstancedMesh).material === FACETADO.material).length; e.atualizar(); const antes = corpo(); assert.equal(e.grupo.children.length, antes, 'sem visual, nenhuma peça na cena');
  const v = original(); for (const p of Object.values(CATALOGO)) v.pecas[p[0].encaixe] = vestir(p[0].id); e.vestir(0, v); e.atualizar(); assert.ok(e.grupo.children.length > antes); assert.equal(corpo(), antes); e.vestir(0, original()); e.atualizar(); assert.equal(e.grupo.children.length, antes, 'tirar tudo volta ao original');
  g.cabeca.computeBoundingBox(); const m = nu.esqueleto.juntas.cabeca.matrixWorld, topo = new T.Vector3(0, g.cabeca.boundingBox!.max.y, 0).applyMatrix4(m).y; assert.ok(Math.abs(topo - 1.55 * ESCALA) < 0.03, `${topo}`);
});
