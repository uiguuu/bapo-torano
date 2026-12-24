import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, type Mapa, rodadaPadrao } from '../src/jogo/partida.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { doPerfil } from '../src/sim/perfis.ts';

/** Tudo que muda, comparado campo a campo, inclusive mapas, conjuntos e o ponto do sorteio. */
const tudo = (m: Mundo) => fotografar(m);

for (const [mapa, perfil, semente] of [['quarteirao', 'intenso', 5], ['quarteirao', 'rapido', 8], ['boteco', 'v3', 8]] as [Mapa, 'intenso' | 'rapido' | 'v3', number][]) {
  test(`voltar e seguir dá o mesmo que nunca ter voltado: ${mapa}, ${perfil}, rodada ${semente}`, () => {
    const nova = () => criarMundo({ ...rodadaPadrao(mapa, semente), ajustes: doPerfil(perfil) }), m = nova();
    const FIM = 60 * 80, instantes = [613, 1801, 2407, 3333], fotos = [], eventos: string[][] = [];
    const andar = (w: Mundo) => { w.passo(); return w.drenar().map((e) => JSON.stringify(e)); };
    for (let i = 0; i < FIM; i++) { eventos.push(andar(m)); if (instantes.includes(m.tick)) fotos.push(fotografar(m)); }
    const fim = tudo(m);
    for (const f of [fotos[2], fotos[0], fotos[3], fotos[1], fotos[1]]) { // fora de ordem, e a mesma foto duas vezes
      revelar(m, f); assert.deepEqual(tudo(m), f);
      while (m.tick < FIM) { const i = m.tick; assert.deepEqual(andar(m), eventos[i], `acontecimentos diferentes no passo ${i + 1}`); }
      assert.deepEqual(tudo(m), fim);
    }
    const outro = nova(); revelar(outro, fotos[1]); while (outro.tick < FIM) andar(outro); // a foto serve até num mundo recém-criado
    assert.deepEqual(tudo(outro), fim);
  });
}
