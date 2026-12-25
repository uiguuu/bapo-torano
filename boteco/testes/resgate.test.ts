import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moverObjetos } from '../src/sim/fisica/objetos.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { DT } from '../src/sim/parametros.ts';
import { DA_VILA } from '../src/sim/perfis.ts';
import { indexarFixos, type Planta, type Ret } from '../src/sim/planta.ts';
import type { Objeto } from '../src/sim/tipos.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';

/** Um móvel arremessado não pode quicar para sempre num vão: enquanto há algo no ar, a rodada não acaba. */
const X = -19, Z = -7, CHAO = 3.2;
/** O vão em que uma cadeira ficou presa: parede atrás, vaso embaixo e uma fileira de cadeiras ao lado. Aqui, montado na frente da igreja, onde o centro do mapa também fica atrás da parede. */
const VAO: Ret[] = [
  { nome: 'parede', x0: X - 2.6, x1: X + 0.87, z0: Z + 0.18, z1: Z + 0.48, h: CHAO + 2.75 }, { nome: 'parede', x0: X + 0.57, x1: X + 0.87, z0: Z - 1.34, z1: Z + 0.18, h: CHAO + 2.75 },
  { nome: 'r:cadeiras', x0: X - 2.6, x1: X - 1, z0: Z - 0.37, z1: Z + 0.18, h: CHAO + 0.85, cai: { x: 1, z: 0 } }, { nome: 'r:vaso', x0: X - 0.17, x1: X + 0.33, z0: Z - 0.32, z1: Z + 0.18, h: CHAO + 0.9, cai: { x: -1, z: 0 } },
];
const comVao = (): Planta => { const p = vilaDe(1), fixos = [...p.fixos, ...VAO]; return { ...p, fixos, fixosPerto: indexarFixos(p.limite, fixos) }; };
const mundo = (planta: Planta) => new Mundo(1, { planta, habitantes: 40, ajustes: DA_VILA, incidentes: false });
const soltar = (o: Objeto, x: number, y: number, z: number, vx = 0, vz = 0) => Object.assign(o, { estado: 'voando', ativo: false, autor: -1, pretendido: -1, tVoo: 0, giro: 6, mesa: -1, ocupante: -1, x, y, z, px: x, py: y, pz: z, vx, vy: 0, vz });
/** Segundos até todos pousarem, e o maior pulo de um passo para o outro. Sem socorro, o tempo de voo nunca chega ao ponto em que o resgate entra. */
function pousar(m: Mundo, soltos: readonly Objeto[], limite: number, socorro = true): { t: number; salto: number } {
  let salto = 0, t = 0;
  for (; t < limite && soltos.some((o) => o.estado === 'voando'); t += DT) {
    for (const o of m.objetos) { o.px = o.x; o.py = o.y; o.pz = o.z; }
    if (!socorro) for (const o of soltos) o.tVoo = Math.min(o.tVoo, 1);
    moverObjetos(m); m.drenar(); for (const o of soltos) if (o.tVoo > 3) salto = Math.max(salto, Math.hypot(o.x - o.px, o.y - o.py, o.z - o.pz));
  }
  return { t, salto };
}

test('cadeira presa entre o vaso e a parede sai pulando e pousa em chão livre', () => {
  let presas = 0;
  for (const [vx, vz] of [[1.3, 1.5], [-0.5, 0.2], [1.3, -0.5], [0, 0]]) for (const dx of [0, 0.1, -0.1]) {
    const cair = (socorro: boolean) => { const m = mundo(comVao()), o = m.objetos.find((q) => q.tipo === 'cadeira' && q.ocupante < 0)!; soltar(o, X + dx, CHAO + 1, Z, vx, vz); return { m, o, ...pousar(m, [o], 40, socorro) }; };
    if (cair(false).t >= 40) presas++; const { m, o, t, salto } = cair(true);
    assert.ok(t < 7, `${t} s`); assert.ok(salto < 0.2, `saltou ${salto} m num passo`); assert.ok(Math.hypot(o.x - X, o.z - Z) < 2.5); assert.ok(Math.abs(o.y - m.chao(o.x, o.z)) < 0.05);
  }
  assert.ok(presas > 0, 'sem o resgate, o vão prende de verdade');
});
test('solto em cima de qualquer coisa de qualquer lote, todo móvel pousa', () => {
  for (const [onde, planta] of [...[5, 12, 77].map((s) => [`bairro ${s}`, vilaDe(s)] as const), ['ladeira', LADEIRA] as const]) {
    const m = mundo(planta), moveis = m.objetos.filter((q) => q.tipo !== 'garrafa' && q.ocupante < 0), alvos = m.planta.fixos.filter((r) => r.nome !== 'casario'), n = Math.min(moveis.length, 90);
    for (let de = 0; de < alvos.length; de += n) {
      const soltos = alvos.slice(de, de + n).map((r, i) => soltar(moveis[i], r.x0 + (r.x1 - r.x0) * 0.3 - 0.05, r.h + 0.4, r.z1 - 0.02, i % 3 - 1, i % 2 - 0.5) as Objeto), { t } = pousar(m, soltos, 20);
      assert.ok(t < 20 - DT, `${onde}: ${soltos.filter((o) => o.estado === 'voando').map((o) => `${o.tipo} ${o.x.toFixed(1)},${o.y.toFixed(1)},${o.z.toFixed(1)}`)}`);
    }
  }
});
test('cadeira em cima do muro da borda da ladeira desce para dentro do mapa', () => {
  const cair = (socorro: boolean) => { const m = mundo(LADEIRA), o = m.objetos.find((q) => q.tipo === 'cadeira' && q.ocupante < 0)!; soltar(o, -22.76, 4.8, 25); return { m, o, ...pousar(m, [o], 40, socorro) }; };
  assert.ok(cair(false).t >= 40, 'sem o resgate, ela quica no muro para sempre');
  const { m, o, t } = cair(true); assert.ok(t < 7, `${t} s`); assert.ok(Math.abs(o.y - m.chao(o.x, o.z)) < 0.05); assert.ok(o.x > -22 && o.z < 25, `parou em ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
});
