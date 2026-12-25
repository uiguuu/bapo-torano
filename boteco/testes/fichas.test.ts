import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DESENHOS } from '../src/cena/objetos.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { FICHAS, TIPOS_DE_OBJETO } from '../src/sim/objetos/fichas.ts';
import { LETALIDADE } from '../src/sim/parametros.ts';
import { FALAS } from '../src/ui/objetos.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

/** Todo número de uma ficha, com o caminho até ele. */
function numeros(v: unknown, onde: string): [string, number][] {
  if (typeof v === 'number') return [[onde, v]];
  return v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => numeros(x, `${onde}.${k}`)) : [];
}

for (const tipo of TIPOS_DE_OBJETO) {
  const f = FICHAS[tipo], d = DESENHOS[tipo], falas = FALAS[tipo];

  test(`ficha de ${tipo}: números que fazem sentido`, () => {
    for (const [onde, n] of numeros(f, tipo)) assert.ok(Number.isFinite(n) && n >= 0, `${onde} vale ${n}`);
    // O índice de vizinhança só enxerga 2 m, e é por ele que todo encontro é procurado.
    assert.ok(f.raio > 0 && f.raio <= 0.6 && f.massa > 0 && f.trauma > 0 && f.noBotijao <= 1);
    assert.equal(LETALIDADE.peso[tipo], f.trauma); assert.ok(LETALIDADE.pesadas.has(tipo));
    if (f.movel) assert.ok(f.movel.firme <= 1 && f.movel.cede <= 1 && f.movel.atrito > 0);
    if (f.arremesso) assert.ok(f.arremesso.giro[0] < f.arremesso.giro[1] && f.arremesso.velocidade > 0 && f.arremesso.dano > 0);
  });

  test(`ficha de ${tipo}: características que combinam`, () => {
    assert.equal(!!f.pega, !!f.arremesso, 'o que se pega se joga, e só se joga o que se pega');
    if (f.bate || f.escudo) assert.ok(f.pega, 'para bater ou se proteger é preciso pegar');
    if (f.vira || f.assento || f.arruma || f.tropeca !== 'nunca') assert.ok(f.movel, 'só o que fica no chão vira, serve de assento, é arrumado ou faz tropeçar');
    if (f.assento) assert.ok(f.arruma, 'quem senta numa cadeira caída a levanta antes');
    if (f.quebra) assert.ok(!f.movel && f.pega, 'o que quebra na batida não fica no chão');
    assert.ok(f.movel || f.quebra, 'o que não é móvel tem de sumir quando cai');
  });

  test(`ficha de ${tipo}: tem desenho e nome`, () => {
    const perto = d.formas(false), longe = d.formas(true);
    assert.ok(perto.length > 0 && longe.length === perto.length);
    for (const g of [...perto, ...longe]) {
      g.computeBoundingBox(); const { min, max } = g.boundingBox!;
      assert.ok(min.y > -0.03 && min.y < 0.03, `apoiado no chão, e está a ${min.y}`);
      assert.ok(max.y > d.meio && d.meio > 0 && d.tombado > 0);
      assert.ok(Math.hypot(max.x, max.z) < f.raio + 0.3, 'o desenho não passa muito do corpo');
    }
    for (const fala of [falas.motivo, falas.levou, ...falas.morte]) assert.ok(fala.length > 3 && fala === fala.trim());
    assert.equal(falas.tropeco !== null, f.tropeca !== 'nunca', 'fala de tropeço só para o que faz tropeçar');
  });
}

test('a lista de objetos vem na ordem com que a física conta', () => {
  for (const m of [new Mundo(3, { planta: LADEIRA }), mundoDaVila(1, 146)]) {
    m.objetos.forEach((o, i) => {
      const f = FICHAS[o.tipo];
      assert.equal(o.id, i); assert.equal(o.raio, f.raio);
      assert.equal(i < m.quantosViram, f.vira !== null, `${o.tipo} ${i}`); assert.equal(i < m.quantosMoveis, f.movel !== null, `${o.tipo} ${i}`);
      const variantes = DESENHOS[o.tipo].formas(true).length, v = DESENHOS[o.tipo].variante(o);
      assert.ok(Number.isInteger(v) && v >= 0 && v < variantes, `${o.tipo} ${i} com a variante ${v}`);
    });
  }
});
