import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Personagens } from '../src/cena/personagens.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { DT } from '../src/sim/parametros.ts';
import { doPerfil } from '../src/sim/perfis.ts';

/** Ângulo do braço direito e duração do preparo no passo em que o soco encosta. */
function contatos(perfil: 'rapido' | 'carregado', sementes: number[]): { braco: number; preparo: number }[] {
  const r: { braco: number; preparo: number }[] = [];
  for (const s of sementes) {
    const m = criarMundo({ ...rodadaPadrao('quarteirao', s), ajustes: doPerfil(perfil) }), g = new Personagens(m.pessoas.length, 'facetado');
    g.novaRodada(m);
    const comecou = new Map<number, number>();
    while (m.fase !== 'fim' && m.t < 60) {
      m.passo(); g.atualizar(m, 1, DT);
      for (const p of m.pessoas) if (p.estado === 'preparando') { if (!comecou.has(p.id)) comecou.set(p.id, m.t); } else if (p.estado !== 'golpeando') comecou.delete(p.id);
      for (const e of m.drenar()) if (e.tipo === 'golpe' && m.pessoas[e.a].acao === 'soco' && m.pessoas[e.a].estado === 'golpeando') { r.push({ braco: (g as unknown as { bonecos: { bracoD: { rotation: { x: number } } }[] }).bonecos[e.a].bracoD.rotation.x, preparo: m.t - (comecou.get(e.a) ?? m.t) }); comecou.delete(e.a); }
    }
  }
  return r;
}

test('no golpe rápido, o braço já está esticado no passo do contato', () => {
  const r = contatos('rapido', [3, 5, 8]);
  assert.ok(r.length > 12, `poucos socos: ${r.length}`);
  for (const c of r) { assert.ok(c.braco < -1.1, `braço em ${c.braco.toFixed(2)} no contato`); assert.ok(c.preparo <= 0.17, `preparo de ${c.preparo.toFixed(2)} s`); }
});
test('no golpe carregado, a espera da versão 3 continua lá', () => {
  const r = contatos('carregado', [5]);
  assert.ok(r.length > 4); for (const c of r) assert.ok(c.preparo > 0.28, `preparo de ${c.preparo.toFixed(2)} s`);
});
