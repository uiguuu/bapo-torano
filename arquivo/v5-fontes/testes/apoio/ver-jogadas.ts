// Mostra as jogadas em cadeia que o jogo encontra numa rodada. Uso: node testes/apoio/ver-jogadas.ts <semente> <perfil> [demonstracao] [até, em s]
import { jogadas } from '../../src/jogo/cadeia.ts';
import { Cronica } from '../../src/jogo/cronica.ts';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
import { descrever } from '../../src/ui/anotacoes.ts';
import { titulo } from '../../src/ui/jogadas.ts';
const [s = '1', perfil = 'medio', ensaio = '', ate = '480'] = process.argv.slice(2);
const m = criarMundo({ ...rodadaPadrao('ladeira', +s), ajustes: doPerfil(perfil as Perfil['id']), ensaio: (ensaio || null) as Ensaio | null }), c = new Cronica();
while (m.t < +ate && m.fase !== 'fim') { m.passo(); c.anotar(m.tick, m.drenar()); }
console.log(`terminou em ${m.t.toFixed(0)} s, ${m.mortes.length} mortes, ${c.eventos.length} acontecimentos`);
for (const j of jogadas(c.eventos)) console.log(`\n${titulo(j)} [${j.valor.toFixed(1)}] ${j.inicio.toFixed(1)} a ${j.fim.toFixed(1)}, por ${m.pessoas[j.autor]?.nome ?? 'ninguém'}; ${j.feridos} feridos, ${j.eliminados} eliminados, ${j.pontos} pontos\n  ${j.passos.map((p) => `${p.t.toFixed(1)} ${descrever(p, m)}`).join('\n  ')}`);
