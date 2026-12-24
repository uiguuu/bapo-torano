/** O que dá para pôr no mapa além de ruas, calçadas e edifícios. O desenho de cada um está em cena/moveis.ts, com a mesma chave. */
export interface ItemDeCatalogo {
  id: string; nome: string; grupo: 'Boteco e loja' | 'Rua e praça' | 'Trânsito';
  largura: number; profundidade: number; altura: number;
  /** O que atrapalha a passagem. A copa de uma árvore ocupa espaço, mas só o tronco para alguém. */
  solido: readonly [largura: number, profundidade: number] | null;
  /** Pintado no chão: fica embaixo de tudo e não bate em nada. */
  chao?: boolean;
  veiculo?: boolean;
  cor: string;
}
const B = 'Boteco e loja', R = 'Rua e praça', V = 'Trânsito';
const peca = (id: string, nome: string, grupo: ItemDeCatalogo['grupo'], largura: number, profundidade: number, altura: number, cor: string, solido: ItemDeCatalogo['solido'] = [largura, profundidade], mais: Partial<ItemDeCatalogo> = {}): ItemDeCatalogo => ({ id, nome, grupo, largura, profundidade, altura, cor, solido, ...mais });

export const CATALOGO: readonly ItemDeCatalogo[] = [
  peca('mesa', 'Mesa de plástico', B, 0.86, 0.86, 0.75, '#d9422f'),
  peca('cadeira', 'Cadeira de plástico', B, 0.5, 0.5, 0.88, '#f3b92f'),
  peca('balcao', 'Balcão', B, 3, 0.7, 1.05, '#8c4f2b'),
  peca('geladeira', 'Geladeira de bebidas', B, 1.2, 0.75, 1.95, '#d8432f'),
  peca('prateleira', 'Prateleira', B, 2, 0.5, 1.8, '#7a4022'),
  peca('gondola', 'Gôndola', B, 0.9, 2.4, 1.2, '#c8362a'),
  peca('sinuca', 'Mesa de sinuca', B, 2.5, 1.35, 0.9, '#1f9d58'),
  peca('forno', 'Forno de padaria', B, 1.6, 0.9, 1.7, '#b9bec4'),
  peca('jukebox', 'Jukebox', B, 0.95, 0.65, 1.6, '#7c2f8f'),
  peca('arvore', 'Árvore', R, 1.8, 1.8, 3.1, '#3c9a55', [0.4, 0.4]),
  peca('coqueiro', 'Coqueiro', R, 2.2, 2.2, 3, '#2f8f4e', [0.3, 0.3]),
  peca('poste', 'Poste de luz', R, 0.3, 0.3, 3.4, '#6a6f78', [0.24, 0.24]),
  peca('banco', 'Banco de praça', R, 1.8, 0.6, 0.85, '#8c4f2b'),
  peca('lixeira', 'Lixeira', R, 0.5, 0.5, 0.9, '#2f9d63'),
  peca('orelhao', 'Orelhão', R, 0.9, 0.9, 1.9, '#2f63c9', [0.3, 0.3]),
  peca('canteiro', 'Canteiro', R, 3, 0.8, 0.45, '#46ad5c'),
  peca('fonte', 'Fonte', R, 2.4, 2.4, 1.6, '#63b7cf'),
  peca('ponto', 'Ponto de ônibus', R, 3, 1, 2.4, '#3f7fd0', [3, 0.5]),
  peca('banca', 'Banca de jornal', R, 2.4, 1.4, 1.9, '#2f7d47'),
  peca('barraca', 'Barraca de feira', R, 2, 1.3, 2.1, '#d8432f'),
  peca('botijao', 'Botijão de gás', R, 0.4, 0.4, 0.6, '#3f6fc0'),
  peca('faixa', 'Faixa de pedestres', V, 2.6, 6, 0.01, '#f3efe4', null, { chao: true }),
  peca('carro', 'Carro', V, 3.6, 1.6, 1.4, '#3f8fae', undefined, { veiculo: true }),
  peca('perua', 'Perua', V, 3.8, 1.6, 1.5, '#e0a02c', undefined, { veiculo: true }),
  peca('cone', 'Cone', V, 0.4, 0.4, 0.6, '#f08a2a'),
];
const POR_ID = new Map(CATALOGO.map((c) => [c.id, c]));
export const itemDoCatalogo = (id: string): ItemDeCatalogo | undefined => POR_ID.get(id);
