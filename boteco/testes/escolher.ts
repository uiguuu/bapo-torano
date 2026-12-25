// Refaz testes/apoio/escolhidas.ts: simula cada rodada da lista até o instante e grava o código com a conferência do estado.
// Rode quando uma regra da simulação mudar. Os textos citam o que se vê em cada uma: confira com testes/apoio/procurar-cenas.ts e troque a semente se a cena sumiu.
import { writeFileSync } from 'node:fs';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { escreverCodigo } from './apoio/codigo.ts';

const LISTA: readonly [semente: number, instante: number, titulo: string, repare: string][] = [
  [17, 22, 'Briga lotada',
    'Entre 0:24 e 0:28, dez a doze pessoas brigam juntas no bar, e a câmera fica quieta.'],
  [2, 10, 'Dois amigos pegam um carro',
    'Em 0:13 duas pessoas da mesma turma entram, uma de cada lado, e saem dirigindo em 0:14.'],
  [136, 71, 'Dos botijões ao carro',
    'Em 1:14 três botijões explodem quase juntos, e o carro ao lado vai logo atrás.'],
  [7, 38, 'Fugiu de carro',
    'Em 0:39 alguém larga a briga e corre para um carro vazio. Quem vinha atrás fica para trás, e outra pessoa ainda pula de carona.'],
  [116, 20, 'Capotou, e quem dirigia voou',
    'Em 0:23 o carro desvia de um pedestre, acerta a lixeira e capota. Quem dirigia é jogado para fora e quem estava de carona vai rolando junto.'],
];
const linhas = LISTA.map(([semente, t, titulo, repare]) => {
  const r = rodadaPadrao('ladeira', semente), m = criarMundo(r);
  while (m.tick < Math.round(t * 60)) { m.passo(); m.drenar(); }
  return `  { titulo: '${titulo}', repare: '${repare}',\n    codigo: '${escreverCodigo(r, m)}' },`;
});
writeFileSync(new URL('./apoio/escolhidas.ts', import.meta.url), `/** Rodadas da ladeira em que uma cena conhecida acontece, para as capturas e a conferência de códigos. Gerado por testes/escolher.ts. */
export interface Escolhida { titulo: string; repare: string; codigo: string }
export const ESCOLHIDAS: readonly Escolhida[] = [\n${linhas.join('\n')}\n];\n`);
console.log(`${linhas.length} rodadas escolhidas`);
