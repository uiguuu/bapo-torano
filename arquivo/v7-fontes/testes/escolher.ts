// Refaz src/jogo/escolhidas.ts: simula cada rodada da lista até o instante e grava o código com a conferência do estado.
// Rode quando uma regra da simulação mudar. Os textos citam números da auditoria; confira os da briga nova com testes/apoio/marcos-v6.ts e os da antiga em medicoes/v5/auditoria.json.
import { writeFileSync } from 'node:fs';
import { escreverCodigo } from '../src/jogo/codigo.ts';
import { criarMundo, type Mapa, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil, LADEIRA_V5, LADEIRA_V6, LADEIRA_V7, type Perfil } from '../src/sim/perfis.ts';

const LISTA: [titulo: string, repare: string, mapa: Mapa, semente: number, perfil: Perfil['id'] | 'v7' | 'v6' | 'v5', rotas: Rodada['rotas'], t: number][] = [
  ['Briga lotada', 'Entre 0:24 e 0:28, dez a doze pessoas brigam juntas no bar, e a câmera fica quieta.', 'ladeira', 17, 'v7', 'natural', 22],
  ['Dois amigos pegam um carro', 'Em 0:13 duas pessoas da mesma turma entram, uma de cada lado, e saem dirigindo em 0:14.', 'ladeira', 2, 'v7', 'natural', 10],
  ['Dos botijões ao carro', 'Em 1:14 três botijões explodem quase juntos, e o carro ao lado vai logo atrás.', 'ladeira', 136, 'v7', 'natural', 71],
  ['Fugiu de carro', 'Em 0:39 alguém larga a briga e corre para um carro vazio. Quem vinha atrás fica para trás, e outra pessoa ainda pula de carona.', 'ladeira', 7, 'v7', 'natural', 38],
  ['Capotou, e quem dirigia voou', 'Em 0:23 o carro desvia de um pedestre, acerta a lixeira e capota. Quem dirigia é jogado para fora e quem estava de carona vai rolando junto.', 'ladeira', 116, 'v7', 'natural', 20],
  ['Só porrada', 'Briga comum, sem acidente de carro nem tiro. Uma pessoa sai pela vidraça em 0:27, há cadeirada em 0:59 e golpes de troco a rodada toda.', 'ladeira', 118, 'v6', 'natural', 17],
  ['Só porrada, com a briga antiga', 'A mesma rodada, do mesmo instante, com a briga da versão 5.', 'ladeira', 118, 'v5', 'natural', 17],
  ['A briga dá a volta no bairro', 'Começa no bar em 0:22 e em 1:29 já passou pelos 13 lugares do mapa. A câmera automática (C) acompanha.', 'ladeira', 124, 'v6', 'natural', 22],
  ['Tiro escada abaixo', 'Em 0:43 uma bala sai do alto da escada e desce até a rua.', 'ladeira', 12, 'v6', 'natural', 38],
  ['Capotou na porta do bar', 'Alguém sai pela vidraça em 0:24. O carro atropela, capota em 0:27 e pega fogo.', 'ladeira', 101, 'v6', 'natural', 20],
  ['Três na escada', 'Tombos na escadaria em 0:51, 0:54 e 0:56, no meio da maior confusão.', 'ladeira', 132, 'v6', 'natural', 48],
  ['Da janela ao carro em chamas', 'Jogada lá de cima em 0:51, uma pessoa cai na frente do carro. Ele desvia, atropela outra, capota em 0:55 e explode em 0:59. No Golpe rápido.', 'ladeira', 194, 'rapido', 'natural', 47],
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
  const r: Rodada = { ...rodadaPadrao(mapa, semente), rotas, ajustes: perfil === 'v7' ? { ...LADEIRA_V7 } : perfil === 'v6' ? { ...LADEIRA_V6 } : perfil === 'v5' ? { ...LADEIRA_V5 } : doPerfil(perfil) }, m = criarMundo(r);
  while (m.tick < Math.round(t * 60)) { m.passo(); m.drenar(); }
  const nota = mapa === 'ladeira' && perfil !== 'v7' && perfil !== 'v6' && perfil !== 'v5' ? `${repare} Briga da versão 5.` : perfil === 'v6' ? `${repare} Trânsito da versão 6.` : repare;
  return `  { titulo: '${titulo}', repare: '${nota}',\n    codigo: '${escreverCodigo(r, m)}' },`;
});
writeFileSync(new URL('../src/jogo/escolhidas.ts', import.meta.url), `/** Rodadas separadas por medição, para ver casos bem diferentes sem procurar. Gerado por testes/escolher.ts. */
export interface Escolhida { titulo: string; repare: string; codigo: string }
export const ESCOLHIDAS: readonly Escolhida[] = [\n${linhas.join('\n')}\n];\n`);
console.log(`${linhas.length} rodadas escolhidas`);
