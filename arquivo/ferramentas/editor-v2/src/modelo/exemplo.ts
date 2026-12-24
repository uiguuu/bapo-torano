import { novosIds } from './acoes.ts';
import type { Edificio, Giro, Item, Mapa, PisoCalcada } from './tipos.ts';

/** Esquina de bairro para abrir com alguma coisa na mesa. É um mapa comum: tudo aqui pode ser mudado ou apagado. */
export function mapaDeExemplo(): Mapa {
  const itens: Item[] = [];
  const chao = (tipo: 'rua' | 'calcada', x0: number, x1: number, z0: number, z1: number, piso?: PisoCalcada) => {
    const base = { id: '', x: (x0 + x1) / 2, z: (z0 + z1) / 2, largura: x1 - x0, profundidade: z1 - z0 };
    itens.push(tipo === 'rua' ? { ...base, tipo, piso: 'asfalto' } : { ...base, tipo, piso: piso ?? 'ondas' });
  };
  const casa = (nome: string, x: number, z: number, largura: number, profundidade: number, giro: Giro, cor: string, corPiso: string, resto: Partial<Edificio>) => itens.push({ id: '', tipo: 'edificio', nome, x, z, giro, largura, profundidade, altura: 3, cor, corPiso, telhado: 'telha', portas: [], ...resto });
  const poe = (movel: string, x: number, z: number, giro: Giro = 0) => itens.push({ id: '', tipo: 'movel', movel, x, z, giro });
  /** Mesa com cadeiras em volta, todas viradas para ela. */
  const roda = (x: number, z: number, lados: readonly Giro[] = [0, 1, 2, 3]) => { poe('mesa', x, z); for (const g of lados) { const [dx, dz] = ([[0, -1], [-1, 0], [0, 1], [1, 0]] as const)[g]; poe('cadeira', x + dx * 0.75, z + dz * 0.75, g); } };

  chao('rua', -24, 24, 1, 7); chao('rua', 8, 14, -16, 1);
  chao('calcada', -24, 8, -2, 1); chao('calcada', 14, 24, -2, 1); chao('calcada', -24, 24, 7, 10);
  chao('calcada', 5, 8, -16, -2, 'cimento'); chao('calcada', 14, 17, -16, -2, 'cimento');
  chao('calcada', -24, -4, 10, 16, 'praca'); chao('calcada', 9, 24, 10, 16, 'cimento');
  poe('faixa', -6, 4); poe('faixa', 11, -0.5, 1);

  casa('Boteco do Torresmo', -13, -6.5, 12, 9, 0, '#f0c987', '#e3ab84', { portas: [{ lado: 'frente', posicao: -2.5, largura: 2.4 }, { lado: 'direita', posicao: 1.5, largura: 1.2 }] });
  poe('balcao', -15.5, -9); poe('balcao', -12.5, -9); poe('geladeira', -9, -10.3); poe('jukebox', -18.3, -5, 1);
  roda(-16.5, -6.5); roda(-13.5, -5.8, [1, 3]); roda(-17, -3.6, [0, 1, 3]); poe('sinuca', -9.8, -6.8);
  casa('Mercadinho Boa Sorte', -0.5, -5.5, 9, 7, 0, '#e98f7a', '#e8e4d8', { telhado: 'laje', portas: [{ lado: 'frente', posicao: 2, largura: 2 }] });
  poe('gondola', -3, -5.4); poe('gondola', -0.8, -5.4); poe('geladeira', 2.6, -8.3); poe('prateleira', -2.5, -8.5); poe('balcao', 3.2, -5.2, 1);
  casa('Casa da Lurdes', 20, -7, 8, 6, 3, '#9cc3d5', '#c98f5f', { portas: [{ lado: 'frente', posicao: 0, largura: 1.2 }] });
  poe('mesa', 20.5, -7); poe('cadeira', 20.5, -7.75); poe('cadeira', 20.5, -6.25, 2); poe('prateleira', 22.5, -9, 3);
  casa('Barbearia Régua', 3, 13, 7, 6, 2, '#a9c99a', '#ece7db', { portas: [{ lado: 'frente', posicao: 0, largura: 1.6 }] });
  poe('banco', 5.6, 13.5, 3); poe('balcao', 1, 14, 1);

  poe('fonte', -14, 13); poe('coqueiro', -22, 14); poe('coqueiro', -6, 14.5); poe('arvore', -18.5, 11.5); poe('arvore', -9.5, 11.5);
  poe('banco', -14, 15.4, 2); poe('banco', -17, 13, 1); poe('banco', -11, 13, 3); poe('canteiro', -21.5, 11);
  poe('barraca', 12, 13.5, 2); poe('barraca', 15.5, 13.5, 2); poe('barraca', 19, 13.5, 2); poe('arvore', 22.5, 14.5);
  poe('ponto', 18, 8.8, 2); poe('orelhao', 6.8, 9.3); poe('lixeira', -2.5, 9.5); poe('poste', -21, 7.5, 2); poe('poste', -9.5, 7.5, 2); poe('poste', 9, 7.5, 2);
  poe('poste', -20.5, 0.5); poe('poste', 4, 0.5); poe('banca', 21.5, -0.9); poe('arvore', 15.5, -13); poe('botijao', 5.5, -8.5);
  poe('carro', -15, 5.6); poe('perua', 3, 5.6); poe('carro', 18.5, 2.4, 2); poe('cone', 9, -12.5); poe('cone', 10, -12.5);

  const mapa: Mapa = { nome: 'Esquina do Torresmo', terreno: { largura: 48, profundidade: 32, piso: 'grama' }, itens: [], modulos: [], trajetos: [] };
  const ids = novosIds(mapa, itens.length + 2);
  return {
    ...mapa, itens: itens.map((i, k) => ({ ...i, id: ids[k] })),
    trajetos: [{ id: ids[itens.length], de: { x: -20, z: 12.5 }, para: { x: 1.5, z: -7 } }, { id: ids[itens.length + 1], de: { x: 21, z: 8 }, para: { x: -15, z: -4.5 } }],
  };
}
