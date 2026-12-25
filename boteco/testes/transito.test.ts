// O que os carros fazem com quem está na rua: dão a vez, freiam, atropelam e saem da linha. Quem dirige está em volante.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explodir } from '../src/sim/ambiente/explosao.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { empurrar } from '../src/sim/regras/corpo.ts';
import type { Evento } from '../src/sim/tipos.ts';
import { calmo } from './apoio/rodar.ts';

const { pista, contorno } = LADEIRA.vias[0], CEDO = -14, CHEGA = 60;
/** O primeiro carro andando antes deste x, com a pista livre até lá. */
const vindo = (m: Mundo, ate: number) => m.carros.find((c) => c.estado === 'andando' && c.x < ate && c.x > CEDO && c.vx > 2);

/** Rua sem desavença: só os carros e quem o teste colocar. Os outros ficam longe da pista. */
function rua(semente = 3) {
  const m = calmo(semente, { transito: 1 }), ev: Evento[] = [];
  const prender = () => {
    for (const p of m.pessoas) if (p.id > 1 && p.carona.em < 0 && p.sentadoEm < 0 && Math.abs(p.z - 9.4) < 3.4) { p.z = 13.6; p.x = Math.min(20, Math.max(-20, p.x)); p.y = m.chao(p.x, p.z); p.vx = p.vz = 0; }
  };
  const passo = () => { prender(); m.passo(); ev.push(...m.drenar()); };
  const andar = (s: number) => { for (let i = 0; i < s * 60; i++) passo(); };
  const ate = (f: () => boolean, max = CHEGA) => { for (let i = 0; i < max * 60 && !f(); i++) passo(); assert.ok(f(), 'não chegou lá'); };
  const por = (id: number, x: number, z: number) => {
    const p = m.pessoas[id], y = m.chao(x, z); if (p.sentadoEm >= 0) { m.objetos[p.sentadoEm].ocupante = -1; p.sentadoEm = -1; }
    Object.assign(p, { x, z, y, px: x, pz: z, py: y, vx: 0, vz: 0, kx: 0, kz: 0, gesto: 'nada', tRotina: 99 }); m.estado(p, 'parado'); return p;
  };
  return { m, ev, andar, ate, por };
}

test('na rotina os carros passam, dão a vez e não encostam em ninguém', () => {
  for (const s of [1, 3, 4, 5, 7, 9, 11, 12]) { // na 2 alguém atravessa quando o carro já não consegue parar; na 6, na 8 e na 10 dois carros se encostam na ultrapassagem. Aos 15 s parado, o motorista larga o carro e desce
    const m = calmo(s, { transito: 1 }, 120), parado = m.carros.map(() => 0); let passagens = 0, maior = 0;
    for (let i = 0; i < 60 * 150; i++) {
      const antes = m.carros.map((c) => c.estado); m.passo(); m.drenar();
      for (const c of m.carros) { if (antes[c.id] === 'andando' && c.estado === 'fora') passagens++; parado[c.id] = c.estado === 'andando' && c.tBloqueado > 0 ? parado[c.id] + 1 / 60 : 0; maior = Math.max(maior, parado[c.id]); }
    }
    assert.ok(passagens >= 3, `${passagens} passagens`); assert.equal(m.contagem.atropelamentos, 0); assert.ok(maior < 15.5, `parado ${maior.toFixed(0)} s`);
    assert.ok(m.pessoas.every((p) => p.vida === 100), 'alguém se machucou na rotina'); assert.equal(m.fase, 'rotina');
  }
});

test('freia para quem está caído na rua, buzina e não passa por cima', () => {
  const { m, ev, ate, por, andar } = rua(), p = por(0, 6, pista), q = por(1, 6, contorno); m.fase = 'confusao'; m.estado(p, 'caido', 60); m.estado(q, 'caido', 60); // as duas faixas fechadas
  ate(() => m.carros.some((c) => c.estado === 'andando' && c.x > -2 && c.x < 6 && c.vx < 0.1)); const c = m.carros.find((o) => o.estado === 'andando' && o.x > -2 && o.x < 6 && o.vx < 0.1)!; andar(4);
  assert.ok(c.x + 1.8 < p.x + 0.1 && p.x - c.x < 6, `parou em ${c.x.toFixed(1)}`); assert.equal(p.vida, 100); assert.equal(q.vida, 100);
  assert.ok(ev.some((e) => e.tipo === 'buzinou')); assert.equal(m.contagem.atropelamentos, 0);
});

test('empurrar alguém na frente do carro atropela, e a conta é de quem empurrou', () => {
  const { m, ev, ate, por } = rua(), p = por(0, 8, pista - 1.45); por(1, 8, pista - 2.4); m.fase = 'confusao';
  ate(() => !!m.carros.find((c) => c.estado === 'andando' && c.vx > 4 && c.x > 4.2 && c.x < 5)); empurrar(m, p, 0, 1, 6, 1);
  ate(() => ev.some((e) => e.tipo === 'atropelou'), 3); const e = ev.find((x) => x.tipo === 'atropelou')!;
  assert.equal(e.a, 0); assert.equal(e.credito, 1); assert.ok(p.vida < 100); assert.ok(m.registro.some((r) => r.quem === 1 && r.papel === 'deu'), 'quem empurrou entra na história');
  assert.ok(p.bagunca.dano === 0 && m.pessoas[1].bagunca.dano > 0);
});

test('explosão ao lado tira o carro da linha, e a rodada espera ele sossegar', () => {
  let capotou = 0, queimou = 0;
  for (const s of [3, 4, 5, 6]) {
    const { m, ev, ate, andar } = rua(s); m.fase = 'confusao';
    ate(() => !!vindo(m, 8)); const c = vindo(m, 8)!; explodir(m, c.x + 0.5, pista + 1.6, 1, 3.6); andar(0.1);
    assert.equal(c.estado as string, 'desgovernado'); assert.equal(c.autor, 1); assert.ok(m.perigoAtivo);
    ate(() => ['parado', 'queimado'].includes(c.estado) && c.tEstoura === Infinity, 25); andar(1);
    const l = LADEIRA.limite; assert.ok(Number.isFinite(c.x + c.z + c.dir + c.tomb)); assert.ok(c.z > l.z0 && c.z < l.z1 && c.x > l.x0 - 3 && c.x < l.x1 + 3, `parou em ${c.x}, ${c.z}`);
    if (ev.some((e) => e.tipo === 'capotou')) { capotou++; assert.ok(Math.abs(c.tomb / (Math.PI / 2) - Math.round(c.tomb / (Math.PI / 2))) < 1e-6, 'parou no meio do tombo'); }
    if ((c.estado as string) === 'queimado') { queimou++; assert.ok(ev.some((e) => e.tipo === 'explodiu' && e.carro && e.credito === 1)); }
  }
  console.log(`capotou ${capotou}, queimou ${queimou} de 4`); assert.ok(capotou > 0 && queimou > 0);
});

test('voltar no tempo no meio do acidente repete o acidente', () => {
  const { m, ate } = rua(4); m.fase = 'confusao'; ate(() => !!vindo(m, 8)); const c = vindo(m, 8)!; explodir(m, c.x + 0.5, pista + 1.6, 1, 3.6); m.drenar();
  for (let i = 0; i < 20; i++) m.passo(); m.drenar(); const f = fotografar(m), seguir = () => { for (let i = 0; i < 400; i++) { m.passo(); m.drenar(); } return JSON.stringify(m.carros) + m.assinatura(); };
  const a = seguir(); revelar(m, f); assert.equal(seguir(), a);
});

test('sem trânsito não há carro', () => { assert.equal(calmo(1).carros.length, 0); });
