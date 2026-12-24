// Acha os tiros que andam mais longe numa rodada, para fotografar. Uso: node testes/apoio/tiros-longos.ts <semente...>
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
for (const s of process.argv.slice(2).map(Number)) {
  const m = criarMundo(rodadaPadrao('ladeira', s)), saiu = new Map<object, { t: number; x: number; z: number }>(), r: string[] = []; let x = new Map<object, [number, number]>();
  while (m.fase !== 'fim' && m.t < 200) { m.passo(); m.drenar(); const vivos = new Set<object>(m.tiros); for (const b of m.tiros) { if (!saiu.has(b)) saiu.set(b, { t: m.t, x: b.x, z: b.z }); x.set(b, [b.x, b.z]); } for (const [b, [bx, bz]] of x) if (!vivos.has(b)) { const o = saiu.get(b)!; r.push(`${o.t.toFixed(2)}s ${Math.hypot(bx - o.x, bz - o.z).toFixed(1)}m em ${(m.t - o.t).toFixed(2)}s de ${o.x.toFixed(0)},${o.z.toFixed(0)} a ${bx.toFixed(0)},${bz.toFixed(0)}`); x.delete(b); } x = new Map(x); }
  console.log(s, r.join(' | '));
}
