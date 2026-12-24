// Tiroteio experimental: desligado não muda nada; ligado respeita parede, vidro, andar e munição, e repete com a semente.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { TIRO } from '../src/sim/tiroteio/tiro.ts';
import type { Evento } from '../src/sim/tipos.ts';

const novo = (tiroteio: number, mapa: 'ladeira' | 'quarteirao' = 'ladeira', semente = 3) => criarMundo({ ...rodadaPadrao(mapa, semente), ajustes: { ...doPerfil('rapido'), transito: 0, tiroteio } }, false);
/** Bala andando sozinha num lugar escolhido, sem ninguém por perto. */
function bala(m: Mundo, de: [number, number, number], para: [number, number, number]): Evento[] {
  for (const p of m.pessoas) if (Math.hypot(p.x - de[0], p.z - de[2]) < 9) { p.x = p.px = -20; p.z = p.pz = 21; p.y = p.py = m.chao(-20, 21); }
  const d = Math.hypot(para[0] - de[0], para[2] - de[2]), v = TIRO.velocidade / d; m.drenar();
  m.tiros.push({ x: de[0], y: de[1], z: de[2], px: de[0], py: de[1], pz: de[2], vx: (para[0] - de[0]) * v, vy: (para[1] - de[1]) * v, vz: (para[2] - de[2]) * v, autor: 0, t: m.t });
  const ev: Evento[] = []; while (m.tiros.length) { m.passo(); ev.push(...m.drenar()); } return ev;
}

test('desligado, ninguém está armado; ligado, seis no máximo, e o resto do elenco é o mesmo', () => {
  const a = novo(0), b = novo(1); assert.ok(a.pessoas.every((p) => p.balas === 0)); const armados = b.pessoas.filter((p) => p.balas > 0); assert.equal(armados.length, TIRO.armados); assert.equal(a.assinatura(), b.assinatura());
  const q = novo(1, 'quarteirao'); assert.ok(q.pessoas.every((p) => p.balas === 0));
});

test('a bala quebra a vidraça do bar e desce até a rua; na parede e no chão do bar, para', () => {
  const m = novo(1), vidro = bala(m, [6.4, 3.95, 3.2], [6.4, 0.8, 8.2]); assert.equal(vidro.filter((e) => e.tipo === 'vidro').length, 1); assert.ok(m.pessoas[0].bagunca.feitos.vidro === 1); assert.ok(vidro.some((e) => e.tipo === 'tiro-parou' && e.z > 5));
  const chao = bala(novo(1), [6.4, 3.95, -1], [6.4, 0.8, 8.2]); assert.equal(chao.filter((e) => e.tipo === 'vidro').length, 0); assert.ok(chao.some((e) => e.tipo === 'tiro-parou' && e.z < 4));
});

test('acerta uma pessoa só, com crédito, e assusta sem procurar o alvo', () => {
  const m = novo(1); for (const p of m.pessoas) if (Math.hypot(p.x - 1, p.z - 13.5) < 9) { p.x = p.px = -20; p.z = p.pz = 21; p.y = p.py = m.chao(-20, 21); }
  const [v, w] = m.pessoas.filter((p) => p.papel === 'morador' && p.rodas.dona < 0 && p.id > 0); for (const [p, x] of [[v, 1], [w, 2]] as const) { p.x = p.px = x; p.z = p.pz = 13.5; p.y = p.py = m.chao(x, 13.5); p.sentadoEm = -1; m.estado(p, 'parado'); p.tRotina = 9; }
  m.fase = 'confusao'; const y = m.chao(-3, 13.5) + 0.72; m.tiros.push({ x: -3, y, z: 13.5, px: -3, py: y, pz: 13.5, vx: TIRO.velocidade, vy: ((v.y + 0.72 - y) / 4) * TIRO.velocidade, vz: 0, autor: 0, t: m.t }); m.drenar(); const ev: Evento[] = []; while (m.tiros.length) { m.passo(); ev.push(...m.drenar()); }
  const pegos = ev.filter((e) => e.tipo === 'tiro-acertou'); assert.equal(pegos.length, 1); assert.equal(pegos[0].a, v.id); assert.equal(pegos[0].credito, 0); assert.ok(v.vida < 100 && w.vida === 100);
});

test('a munição acaba e a mesma semente repete a rodada', () => {
  const correr = () => { const m = criarMundo({ ...rodadaPadrao('ladeira', 6), ajustes: { ...doPerfil('medio'), tiroteio: 1 } }); while (m.t < 60) m.passo(); return m; }, a = correr(), b = correr();
  assert.equal(a.assinatura(), b.assinatura()); assert.ok(a.contagem.tiros <= TIRO.armados * TIRO.balas); assert.ok(a.pessoas.every((p) => p.balas >= 0));
});
