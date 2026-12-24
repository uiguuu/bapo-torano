// Refaz src/jogo/escolhidas.ts: simula cada rodada da lista até o instante e grava o código com a conferência do estado.
// Rode quando uma regra da simulação mudar. Os textos citam números da auditoria; confira-os em medicoes/v5/auditoria.json.
import { writeFileSync } from 'node:fs';
import { escreverCodigo } from '../src/jogo/codigo.ts';
import { criarMundo, type Mapa, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil, type Perfil } from '../src/sim/perfis.ts';

const LISTA: [titulo: string, repare: string, mapa: Mapa, semente: number, perfil: Perfil['id'], rotas: Rodada['rotas'], t: number][] = [
  ['Da janela ao carro em chamas', 'Jogada lá de cima em 0:51, uma pessoa cai na frente do carro. Ele desvia, atropela outra, capota em 0:55 e explode em 0:59. Rodada comum, no modo que abre.', 'ladeira', 194, 'rapido', 'natural', 47],
  ['Pela vidraça, até o teto do carro', 'Atravessa o vidro em 0:30 e cai em cima de um carro andando em 0:31.', 'ladeira', 61, 'rapido', 'natural', 27],
  ['Escada abaixo', 'Quatro quedas na escada entre 0:28 e 0:33. Uma pessoa rola duas vezes.', 'ladeira', 32, 'rapido', 'natural', 26],
  ['Cadeira de rodas na briga', 'Uma pessoa sai pela vidraça em 0:19. Logo depois, em 0:20, a cadeira de rodas atropela outra lá embaixo.', 'ladeira', 27, 'medio', 'natural', 16],
  ['Fogo e bombeiros', 'O carro capota nos botijões em 0:52 e eles explodem. Os bombeiros chegam em 1:08 e um deles perde a mangueira em 1:11.', 'ladeira', 10, 'rapido', 'natural', 48],
  ['Um pouco de tudo', 'Caos médio. Duas pessoas atravessam a vidraça em 0:47, um carro pega uma delas e a rua vira um engavetamento.', 'ladeira', 79, 'medio', 'natural', 43],
  ['Caos intenso na ladeira', 'Botijão em 0:27, vidraça em 0:30 e batidas na rua logo em seguida.', 'ladeira', 22, 'intenso', 'natural', 22],
  ['A ladeira sem briga', 'Discutem, uma pessoa desiste e fica por isso. A rodada acaba em 0:26.', 'ladeira', 39, 'rapido', 'natural', 3],
  ['Quarteirão: a briga fica no bar', 'O mapa da versão 4, igual. Quinze entram e nenhum passa da porta.', 'quarteirao', 34, 'rapido', 'natural', 18],
  ['Quarteirão: três explosões', 'Caos intenso no mapa da versão 4. Explodem em 1:10, na calçada.', 'quarteirao', 27, 'intenso', 'natural', 66],
  ['Quarteirão: golpe carregado', 'A briga no bar com o tempo de golpe da versão 3.', 'quarteirao', 34, 'carregado', 'natural', 18],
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
