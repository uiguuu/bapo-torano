// Procura rodadas com acontecimentos raros do carro e do botijão. Uso: node testes/apoio/cacar.ts <primeira> <última> [perfis]. Uma linha por achado.
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
const [de = '1', ate = '20', perfis = 'intenso'] = process.argv.slice(2);
for (let s = +de; s <= +ate; s++) for (const perfil of perfis.split(',') as Perfil['id'][]) {
  const m = criarMundo({ ...rodadaPadrao('quarteirao', s), ajustes: doPerfil(perfil) }), l: string[] = []; let nota = 0;
  while (m.fase !== 'fim' && m.t < 480) { m.passo(); for (const e of m.drenar()) { const p = { colidiu: 1, capotou: 4, explodiu: e.carro ? 6 : 2, atropelou: 1 }[e.tipo as string]; if (p) { nota += p; l.push(`${e.t.toFixed(1)}${e.tipo}${e.carro ? '-carro' : ''}(${e.x.toFixed(0)},${e.z.toFixed(0)})`); } } }
  if (nota > 2) console.log(`nota ${nota} rodada ${s} ${perfil} env ${m.registro.length} mortos ${m.mortes.length} t ${m.tFim.toFixed(0)}: ${l.join(' ')}`);
}
