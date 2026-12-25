// Interações físicas: agarrões, tropeços, escorregões, e quanto dura cada coisa.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo } from '../src/jogo/partida.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import type { Ajustes } from '../src/sim/parametros.ts';
import { rodada, rodar, SEMENTES } from './apoio/rodar.ts';

test('desmaio e gravidade mudam a duração do que prometem', () => {
  const tempos = (a: Partial<Ajustes>) => {
    let apagado = 0, nApagado = 0, noAr = 0, nVoos = 0;
    for (const s of SEMENTES) {
      const m = criarMundo(rodada(s, { agarrao: 4, contagio: 2.6, fragilidade: 2, letalidade: 0, ...a }));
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
