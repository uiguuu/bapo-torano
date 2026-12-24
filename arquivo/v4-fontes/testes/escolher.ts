// Refaz src/jogo/escolhidas.ts: simula cada rodada da lista até o instante e grava o código com a conferência do estado.
// Rode quando uma regra da simulação mudar. Os textos citam números da auditoria; confira-os em resultados/auditoria.json.
import { writeFileSync } from 'node:fs';
import { escreverCodigo } from '../src/jogo/codigo.ts';
import { criarMundo, type Mapa, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil, type Perfil } from '../src/sim/perfis.ts';

const LISTA: [titulo: string, repare: string, mapa: Mapa, semente: number, perfil: Perfil['id'], rotas: Rodada['rotas'], t: number][] = [
  ['Uma discussão e só', 'Discutem por futebol e a rodada acaba em 0:21. Ninguém bate.', 'quarteirao', 16, 'rapido', 'natural', 8],
  ['A briga fica no bar', 'Começa numa conta errada. Quinze entram e nenhum passa da porta.', 'quarteirao', 34, 'rapido', 'natural', 18],
  ['Do bar para a praça', 'Quarenta e quatro entram. Atravessa a rua em 0:34 e chega à praça em 0:58.', 'quarteirao', 7, 'rapido', 'novas', 30],
  ['Atropelamento', 'Dois são atropelados em 1:17, no meio da briga.', 'quarteirao', 40, 'rapido', 'novas', 72],
  ['Vidro quebrado', 'Uma vitrine quebra em 0:55 e outra em 1:09.', 'quarteirao', 3, 'rapido', 'natural', 51],
  ['Botijão no bar', 'Explode dentro do bar em 1:15.', 'quarteirao', 7, 'rapido', 'natural', 71],
  ['Caos médio no quarteirão', 'Noventa e três entram e 40 morrem. Um vidro quebra em 1:02 e alguém é atropelado em 1:03.', 'quarteirao', 8, 'medio', 'natural', 58],
  ['Caos intenso, mais da metade morre', 'Oitenta dos 120 morrem até 3:31.', 'quarteirao', 9, 'intenso', 'natural', 45],
  ['Caos intenso com botijões', 'Três explosões em 1:10, na calçada.', 'quarteirao', 27, 'intenso', 'natural', 66],
  ['Caos intenso na rua', 'Dois atropelados, em 0:50 e 0:51.', 'quarteirao', 1, 'intenso', 'novas', 46],
  ['Mesma rodada, golpe carregado', 'É a rodada “A briga fica no bar” com o tempo de golpe da versão 3.', 'quarteirao', 34, 'carregado', 'natural', 18],
  ['Boteco clássico', 'O bar da versão 3, sem mudança.', 'boteco', 8, 'v3', 'natural', 30],
];
const linhas = LISTA.map(([titulo, repare, mapa, semente, perfil, rotas, t]) => {
  const r: Rodada = { ...rodadaPadrao(mapa, semente), rotas, ajustes: doPerfil(perfil) }, m = criarMundo(r);
  while (m.tick < Math.round(t * 60)) { m.passo(); m.drenar(); }
  return `  { titulo: '${titulo}', repare: '${repare}',\n    codigo: '${escreverCodigo(r, m)}' },`;
});
writeFileSync(new URL('../src/jogo/escolhidas.ts', import.meta.url), `/** Rodadas separadas por medição, para ver casos bem diferentes sem procurar. Gerado por testes/escolher.ts. */
export interface Escolhida { titulo: string; repare: string; codigo: string }
export const ESCOLHIDAS: readonly Escolhida[] = [\n${linhas.join('\n')}\n];\n`);
console.log(`${linhas.length} rodadas escolhidas`);
