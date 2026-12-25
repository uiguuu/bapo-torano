import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { mundoDaVila } from './apoio/auditoria-vila.ts';

/** Um empurrão fraco em quem está com o freio puxado não pode deixar a cadeira freada até o fim da rodada. */
for (const [onde, criar] of [['vila', () => mundoDaVila(1)], ['ladeira', () => criarMundo(rodadaPadrao('ladeira', 1), false)]] as const) test(`${onde}: cadeira de rodas freada volta a andar depois de um empurrão fraco`, () => {
  const m = criar(), r = m.rodados.find((o) => o.tipo === 'cadeira' && o.ocupante >= 0 && o.empurrador < 0)!, p = m.pessoas[r.ocupante], outro = m.pessoas.find((q) => q !== p && q.grupo !== p.grupo && q.rodas.empurra < 0)!;
  Object.assign(r, { travada: true, vx: 0, vz: 0 }); p.kx = 1; p.kz = 0; p.empurradoPor = outro.id; r.autor = outro.id; r.tSolta = m.t;
  for (let i = 0; i < 60; i++) m.passo();
  assert.equal(p.rodas.em, r.id);
  const x = r.x, z = r.z; let longe = 0;
  for (let i = 0; i < 240; i++) { Object.assign(p, { estado: 'perseguindo', alvo: outro.id, tPerseguindo: 0, folego: 100 }); m.passo(); longe = Math.max(longe, Math.hypot(r.x - x, r.z - z)); }
  assert.ok(longe > 0.8, `andou só ${longe.toFixed(2)} m em 4 segundos`);
});
