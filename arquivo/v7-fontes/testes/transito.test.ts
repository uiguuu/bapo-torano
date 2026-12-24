import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explodir } from '../src/sim/ambiente/explosao.ts';
import { empurrar } from '../src/sim/regras/corpo.ts';
import { QUARTEIRAO } from '../src/sim/bairro/quarteirao.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import type { Evento } from '../src/sim/tipos.ts';

/** Rua vazia, sem desavença: só o carro e quem o teste colocar. Os outros ficam longe da pista. */
function rua(semente = 3) {
  const m = new Mundo(semente, { planta: QUARTEIRAO, habitantes: 60, incidentes: false, ajustes: { ...AJUSTES_PADRAO, transito: 1 } }), ev: Evento[] = [];
  const prender = () => { for (const p of m.pessoas) if (p.id > 1 && p.sentadoEm < 0 && Math.abs(p.z - 10) < 4) { p.z = 5.5; p.x = Math.min(20, Math.max(-20, p.x)); p.vx = p.vz = 0; } };
  const andar = (s: number, cada?: () => void) => { for (let i = 0; i < s * 60; i++) { prender(); m.passo(); ev.push(...m.drenar()); cada?.(); } };
  const ate = (f: () => boolean, max = 60) => { for (let i = 0; i < max * 60 && !f(); i++) { prender(); m.passo(); ev.push(...m.drenar()); } assert.ok(f(), 'não chegou lá'); };
  const por = (id: number, x: number, z: number) => { const p = m.pessoas[id]; if (p.sentadoEm >= 0) { m.objetos[p.sentadoEm].ocupante = -1; p.sentadoEm = -1; } Object.assign(p, { x, z, px: x, pz: z, vx: 0, vz: 0, kx: 0, kz: 0, gesto: 'nada', tRotina: 99 }); m.estado(p, 'parado'); return p; };
  return { m, c: m.carro!, ev, andar, ate, por };
}

test('na rotina o carro passa, dá a vez e não encosta em ninguém', () => {
  for (const s of [1, 2]) {
    const m = new Mundo(s, { planta: QUARTEIRAO, habitantes: 120, incidentes: false, ajustes: { ...AJUSTES_PADRAO, transito: 1 } }); let passagens = 0, parado = 0, maior = 0;
    for (let i = 0; i < 60 * 150; i++) { const antes = m.carro!.estado; m.passo(); m.drenar(); if (antes === 'andando' && m.carro!.estado === 'fora') passagens++; parado = m.carro!.tBloqueado > 0 ? parado + 1 / 60 : 0; maior = Math.max(maior, parado); }
    assert.ok(passagens >= 3, `${passagens} passagens`); assert.equal(m.contagem.atropelamentos, 0); assert.ok(maior < 15, `parado ${maior.toFixed(0)} s`);
    assert.ok(m.pessoas.every((p) => p.vida === 100), 'alguém se machucou na rotina'); assert.equal(m.fase, 'rotina');
  }
});

test('freia para quem está caído na pista, buzina e não passa por cima', () => {
  const { m, c, ev, ate, por, andar } = rua(), p = por(0, 2, 10); m.fase = 'confusao'; m.estado(p, 'caido', 60);
  ate(() => c.estado === 'andando' && c.vx < 0.1 && c.x > -10); andar(4);
  assert.ok(c.x + 1.8 < p.x + 0.1 && p.x - c.x < 5, `parou em ${c.x.toFixed(1)}`); assert.equal(p.vida, 100); assert.ok(ev.some((e) => e.tipo === 'buzinou')); assert.equal(m.contagem.atropelamentos, 0);
});

test('empurrar alguém na frente do carro atropela, e a conta é de quem empurrou', () => {
  const { m, c, ev, ate, por } = rua(), p = por(0, 0, 8.55); por(1, 0, 7.6); m.fase = 'confusao';
  ate(() => c.estado === 'andando' && c.x > -3.4); empurrar(m, p, 0, 1, 6, 1);
  ate(() => ev.some((e) => e.tipo === 'atropelou'), 3); const e = ev.find((x) => x.tipo === 'atropelou')!;
  assert.equal(e.a, 0); assert.equal(e.credito, 1); assert.ok(p.vida < 100); assert.ok(m.registro.some((r) => r.quem === 1 && r.papel === 'deu'), 'quem empurrou entra na história'); assert.ok(p.bagunca.dano === 0 && m.pessoas[1].bagunca.dano > 0);
});

test('explosão ao lado tira o carro da linha, e a rodada espera ele sossegar', () => {
  let capotou = 0, queimou = 0;
  for (const s of [3, 4, 5, 6]) {
    const { m, c, ev, ate, andar } = rua(s); m.fase = 'confusao';
    ate(() => c.estado === 'andando' && c.x > -2); explodir(m, c.x + 0.5, 11.6, 1, 3.6); andar(0.1);
    assert.equal(c.estado as string, 'desgovernado'); assert.equal(c.autor, 1); assert.ok(m.perigoAtivo);
    ate(() => !m.perigoAtivo, 15); andar(1);
    const l = QUARTEIRAO.limite; assert.ok(['parado', 'queimado'].includes(c.estado) && Number.isFinite(c.x + c.z + c.dir + c.tomb)); assert.ok(c.z > l.z0 && c.z < l.z1 && c.x > l.x0 - 3 && c.x < l.x1 + 3, `parou em ${c.x}, ${c.z}`);
    if (ev.some((e) => e.tipo === 'capotou')) { capotou++; assert.ok(Math.abs(c.tomb / (Math.PI / 2) - Math.round(c.tomb / (Math.PI / 2))) < 1e-6, 'parou no meio do tombo'); }
    if ((c.estado as string) === 'queimado') { queimou++; assert.ok(ev.some((e) => e.tipo === 'explodiu' && e.carro && e.credito === 1)); }
  }
  console.log(`capotou ${capotou}, queimou ${queimou} de 4`); assert.ok(capotou > 0 && queimou > 0);
});

test('voltar no tempo no meio do acidente repete o acidente', () => {
  const { m, c, ate } = rua(4); m.fase = 'confusao'; ate(() => c.estado === 'andando' && c.x > -2); explodir(m, c.x + 0.5, 11.6, 1, 3.6); m.drenar();
  for (let i = 0; i < 20; i++) m.passo(); m.drenar(); const f = fotografar(m), seguir = () => { for (let i = 0; i < 400; i++) { m.passo(); m.drenar(); } return JSON.stringify(m.carro) + m.assinatura(); };
  const a = seguir(); revelar(m, f); assert.equal(seguir(), a);
});

test('sem trânsito não há carro, nem no boteco', () => { assert.equal(new Mundo(1, { planta: QUARTEIRAO }).carro, null); assert.equal(new Mundo(1, { ajustes: { ...AJUSTES_PADRAO, transito: 1 } }).carro, null); });
