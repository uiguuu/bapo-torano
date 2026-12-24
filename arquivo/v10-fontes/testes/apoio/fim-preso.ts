// O que impede uma rodada de acabar, segundo a segundo, depois de certo instante. Uso: node testes/apoio/fim-preso.ts <semente> [a partir de=200] [até=262]
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
const [s, de = 200, ate = 262] = process.argv.slice(2).map(Number), m = criarMundo(rodadaPadrao('ladeira', s)); let prox = de;
while (m.t < ate && m.fase !== 'fim') {
  m.passo(); m.drenar(); if (m.t < prox) continue; prox += 10;
  const gente = m.pessoas.filter((p) => !['parado', 'andando', 'sentado', 'morto', 'embarcado', 'sentando', 'levantando', 'assistindo'].includes(p.estado)).map((p) => `${p.nome} ${p.estado} há ${p.tEstado.toFixed(0)} s em ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
  const ar = m.objetos.filter((o) => o.estado === 'voando').map((o) => `${o.tipo} voando há ${o.tVoo.toFixed(1)} s em ${o.x.toFixed(2)},${o.y.toFixed(2)},${o.z.toFixed(2)}`);
  console.log(m.t.toFixed(0), m.fase, [...gente, ...ar].join('; '), 'perigo:', m.perigoAtivo, m.carros.filter((c) => c.estado !== 'andando').map((c) => `${c.estado} estoura ${c.tEstoura}`).join(', '), `chamas ${m.chamas.length}`, m.rodados.filter((r) => r.estado === 'voando' || r.autor >= 0).map((r) => `roda ${r.estado} ${r.x.toFixed(2)},${r.z.toFixed(2)} v ${r.vx.toFixed(2)},${r.vz.toFixed(2)}`).join('; '));
}
console.log(m.fase, m.t.toFixed(1));
