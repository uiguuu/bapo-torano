// Vidraças e botijões, em situações montadas à mão na ladeira.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quebrarVidro } from '../src/sim/ambiente/vidros.ts';
import { explodir } from '../src/sim/ambiente/explosao.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import { focos } from '../src/sim/focos.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import type { Evento, Pessoa } from '../src/sim/tipos.ts';

/** A vitrine do mercadinho, vista da calçada: de fora para dentro z cresce. */
const VITRINE = LADEIRA.vidros.findIndex((v) => v.x0 === 13.2);
const LARGO = { x: 13.8, dentro: 13.95, fora: 15.15 };
/** Mundo parado, com todo mundo longe do ponto de teste. */
function palco(perigos = 0) {
  const m = new Mundo(3, { planta: LADEIRA, habitantes: 60, incidentes: false, ajustes: { ...AJUSTES_PADRAO, perigos } });
  for (const p of m.pessoas) if (Math.abs(p.x - LARGO.x) < 4 && p.z > 9 && p.z < 18.5) { if (p.sentadoEm >= 0) { m.objetos[p.sentadoEm].ocupante = -1; p.sentadoEm = -1; } p.x = -8 + (p.id % 5) * 0.6; p.z = 8 + Math.floor(p.id / 5) * 0.3; p.y = p.py = m.chao(p.x, p.z); p.estado = 'parado'; p.tRotina = 999; }
  for (const o of m.objetos) if (o.tipo !== 'garrafa' && Math.abs(o.x - LARGO.x) < 2 && o.z > 11.8) { o.x -= 18; o.z = 9; o.y = m.chao(o.x, o.z); }
  const [a, b, c] = m.pessoas.filter((p) => p.papel === 'morador').slice(0, 3);
  const por = (p: Pessoa, x: number, z: number) => { const y = m.chao(x, z); Object.assign(p, { x, z, px: x, pz: z, y, py: y, kx: 0, kz: 0, vx: 0, vz: 0, estado: 'parado', tRotina: 999, sentadoEm: -1, alvo: -1 }); };
  return { m, a, b, c, por, corre: (s: number) => { const ev: Evento[] = []; for (let i = 0; i < s * 60; i++) { m.passo(); ev.push(...m.drenar()); } return ev; } };
}
const empurra = (p: Pessoa, autor: Pessoa, kz: number, t: number) => { p.kz = kz; p.kx = 0; p.empurradoPor = autor.id; p.tEmpurrao = t; p.queda = 0; p.estado = 'caido'; p.tEstado = 0; p.dur = 1.5; };

test('empurrão forte atravessa a vidraça e segue com o impulso que sobrou', () => {
  const { m, a, b, por, corre } = palco(); por(a, LARGO.x, 12.95); por(b, LARGO.x, LARGO.dentro);
  empurra(b, a, 6, m.t);
  const ev = corre(1), vidro = ev.filter((e) => e.tipo === 'vidro');
  assert.equal(vidro.length, 1); assert.equal(vidro[0].obj, VITRINE); assert.equal(vidro[0].credito, a.id, 'o crédito é de quem empurrou');
  assert.ok(m.vidros[VITRINE].quebrado); assert.ok(b.z > LARGO.fora - 0.2, `parou em z=${b.z.toFixed(2)}`); assert.ok(b.vida < 100);
  assert.equal(a.bagunca.feitos.vidro, 1); assert.ok(b.envolvido && a.envolvido);
});

test('empurrão fraco e corrida não atravessam', () => {
  const { m, a, b, por, corre } = palco(); por(a, LARGO.x, 12.95); por(b, LARGO.x, LARGO.dentro);
  empurra(b, a, 2, m.t); corre(1);
  assert.ok(!m.vidros[VITRINE].quebrado && b.z < 14.55, `foi parar em z=${b.z.toFixed(2)}`);
  por(b, LARGO.x, LARGO.dentro); b.estado = 'fugindo'; b.tFuga = 0; b.destX = LARGO.x; b.destZ = LARGO.fora; b.vz = 3.2;
  for (let i = 0; i < 30; i++) { b.vz = 3.2; m.passo(); }
  assert.ok(!m.vidros[VITRINE].quebrado); assert.ok(m.alcanca(LARGO.x, 13.35, LARGO.x, 14.25) && !m.alcanca(LARGO.x, 13.85, LARGO.x, 15.35)); assert.ok(m.planta.enxerga(LARGO.x, 13.85, LARGO.x, 15.35), 'dá para ver pelo vidro');
});

test('pancadas menores trincam e somam', () => {
  const { m, a, b, por, corre } = palco(); por(a, LARGO.x, 12.95);
  let trincou = 0, vezes = 0;
  while (!m.vidros[VITRINE].quebrado && vezes < 6) { por(b, LARGO.x, 14.13); empurra(b, a, 2.7, m.t); trincou += corre(0.5).filter((e) => e.tipo === 'trincou').length; vezes++; }
  assert.ok(vezes > 1 && vezes < 6 && trincou === vezes - 1, `quebrou na ${vezes}ª, trincou ${trincou}`);
});

test('cadeira arremessada quebra a vidraça, continua e pode acertar quem está do outro lado', () => {
  const { m, a, b, por, corre } = palco(); por(a, LARGO.x, 12.55); por(b, LARGO.x, 15.95);
  const c = m.objetos.find((o) => o.tipo === 'cadeira' && o.ocupante < 0)!;
  Object.assign(c, { estado: 'voando', ativo: true, autor: a.id, pretendido: b.id, tVoo: 0, x: LARGO.x, z: 12.95, y: 1.3, vx: 0, vz: 8, vy: 1.6, reserva: -1 });
  const ev = corre(1.5);
  assert.deepEqual(ev.filter((e) => e.tipo === 'vidro').map((e) => e.credito), [a.id]); assert.ok(ev.some((e) => e.tipo === 'impacto' && e.b === b.id && e.credito === a.id), 'a colisão secundária tem o mesmo autor');
});

test('vidraça quebrada vira passagem para andar, ver e fugir', () => {
  const { m, a, por } = palco(), de = { x: 14.9, z: 13.35 }, ate = { x: 14.9, z: 15.75 }; por(a, de.x, de.z);
  const antes = m.grade.caminho(de.x, de.z, ate.x, ate.z);
  quebrarVidro(m, VITRINE, -1, 14.9, 14.55, 20);
  assert.ok(m.alcanca(de.x, de.z, ate.x, ate.z) && m.grade.visada(de.x, de.z, ate.x, ate.z)); assert.ok(antes.length > 2, 'antes dava a volta pela porta'); assert.ok(m.grade.caminho(de.x, de.z, ate.x, ate.z).length < antes.length);
});

test('botijão chia, explode e leva junto o botijão vizinho', () => {
  const { m, a, b, por, corre } = palco(1), revenda = m.botijoes.slice(4), [g] = revenda; // a gaiola perto do pátio
  por(a, g.x + 0.6, g.z - 0.7); por(b, g.x + 2.2, g.z - 1.2);
  a.kz = 5.8; a.kx = -5; a.empurradoPor = b.id; a.tEmpurrao = m.t; a.estado = 'caido'; a.tEstado = 0; a.dur = 2;
  const ev = corre(5);
  const vazou = ev.find((e) => e.tipo === 'vazou'), explodiu = ev.filter((e) => e.tipo === 'explodiu');
  assert.ok(vazou && vazou.credito === b.id); assert.equal(explodiu.length, 3, 'a gaiola inteira vai junto'); assert.ok(explodiu[0].t - vazou.t > 1.5, 'dá tempo de ver');
  assert.ok(revenda.every((x) => x.estado === 'explodiu')); assert.ok(a.vida < 40, `quem estava do lado ficou com ${a.vida}`);
  assert.ok(m.botijoes.every((x) => x.estado !== 'vazando'));
});

test('a parede protege da explosão, e quem está do mesmo lado não escapa', () => {
  const { m, a, b, por, corre } = palco(); por(a, -13, 17); por(b, -10, 16.4); assert.equal(a.y, 3.2); // a está dentro da oficina
  explodir(m, -11, 16.4, -1, 3.6); corre(1); assert.equal(a.vida, 100); assert.ok(b.vida < 100);
});

test('sem os perigos, não há botijão no mapa', () => { assert.equal(palco(0).m.botijoes.length, 0); });

test('focos: duas brigas longe contam duas, briga de três conta uma', () => {
  const { m, a, b, c, por } = palco(), [d, e] = m.pessoas.filter((p) => p.papel === 'morador').slice(3, 5);
  for (const p of m.pessoas) p.alvo = -1;
  por(a, -8, 10); por(b, -7.2, 10); por(c, -6.4, 10); por(d, 12, 10); por(e, 12.8, 10);
  const briga = (x: Pessoa, y: Pessoa) => { x.alvo = y.id; x.estado = 'perseguindo'; };
  briga(a, b); briga(c, b); assert.equal(focos(m).length, 1); briga(d, e); assert.equal(focos(m).length, 2);
});
