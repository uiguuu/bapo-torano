// Interações físicas novas e o pátio de carga.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mundoDeCarga } from '../src/jogo/partida.ts';
import { Mundo } from '../src/sim/mundo.ts';
import type { Ajustes } from '../src/sim/parametros.ts';
import { com, rodar, SEMENTES } from './apoio/rodar.ts';

test('desmaio e gravidade mudam a duração do que prometem', () => {
  const tempos = (a: Partial<Ajustes>) => {
    let apagado = 0, nApagado = 0, noAr = 0, nVoos = 0;
    for (const s of SEMENTES) {
      const m = new Mundo(s, { ajustes: com({ agarrao: 4, ...a }) });
      while (m.fase !== 'fim' && m.t < 150) {
        m.passo();
        for (const e of m.drenar()) { if (e.tipo === 'desmaiou') { nApagado++; apagado += m.pessoas[e.a].dur; } if (e.tipo === 'jogou') nVoos++; }
        noAr += m.pessoas.filter((p) => p.estado === 'voando').length;
      }
    }
    return { desmaio: apagado / nApagado, voo: noAr / nVoos };
  };
  const padrao = tempos({}), leve = tempos({ gravidade: 0.3 }), longo = tempos({ desmaio: 2.5 });
  assert.ok(leve.voo > padrao.voo * 1.3, `voo ${padrao.voo} → ${leve.voo}`);
  assert.ok(longo.desmaio > padrao.desmaio * 1.8, `desmaio ${padrao.desmaio} → ${longo.desmaio}`);
});

test('as interações novas acontecem no ritmo de base', () => {
  const c = SEMENTES.map((s) => rodar(s).contagem), total = (k: keyof Mundo['contagem']) => c.reduce((s, x) => s + x[k], 0);
  for (const k of ['jogados', 'emCadeia', 'tropecos', 'escorregoes', 'pancadas', 'bloqueios'] as const) assert.ok(total(k) > 0, `nenhum caso de ${k} em ${SEMENTES.length} rodadas`);
});

test('a partida padrão tem 26 moradores e o pátio recebe a quantidade pedida', () => {
  assert.equal(new Mundo(1).pessoas.length, 26);
  for (const n of [26, 50, 100, 250, 1000]) {
    const m = mundoDeCarga(4, n);
    assert.equal(m.pessoas.length, n);
    for (let i = 0; i < 60; i++) m.passo();
    const l = m.planta.limite;
    assert.ok(m.pessoas.every((p) => p.x >= l.x0 - 1 && p.x <= l.x1 + 1 && p.z >= l.z0 - 1 && p.z <= l.z1 + 1));
  }
});

test('no pátio as brigas também acontecem e a semente repete', () => {
  const corre = () => { const m = mundoDeCarga(4, 104); for (let i = 0; i < 60 * 40; i++) { m.passo(); m.drenar(); } return m; };
  const a = corre();
  assert.ok(a.contagem.golpes > 5); assert.equal(a.assinatura(), corre().assinatura());
});
