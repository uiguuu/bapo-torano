import { novosIds, viaNova } from './acoes.ts';
import { comAlturas } from './relevo.ts';
import type { Edificio, Giro, Item, Lado, Ligacao, Mapa, Terreno, Trajeto } from './tipos.ts';

/** Altura entre a rua de baixo e a de cima. */
const MORRO = 6;
/**
 * Pedaço de morro: rua embaixo na frente, rua em cima no fundo, seis metros acima. No meio, um patamar a três metros para a escadaria;
 * à direita, um corte reto para o elevador público.
 */
function terreno(): Terreno {
  return comAlturas({ largura: 52, profundidade: 44, piso: 'grama' }, (x, z) => {
    if (x >= 20) return z >= 1.9 ? 0 : MORRO;
    if (x >= 3 && x <= 16) return z >= 9 ? 0 : z >= 1 ? (3 * (9 - z)) / 8 : z >= -1 ? 3 : z >= -9 ? 3 + (3 * (-1 - z)) / 8 : MORRO;
    return (MORRO * (9 - Math.min(9, Math.max(-9, z)))) / 18;
  });
}

/** Ladeira de bairro com escadaria, elevador público, laje e prédio que sai em duas ruas. É um mapa comum: tudo pode ser mudado. */
export function ladeiraDeExemplo(): Mapa {
  const itens: Item[] = [];
  const chao = (tipo: 'rua' | 'calcada', x0: number, x1: number, z0: number, z1: number, piso: 'ondas' | 'cimento' | 'praca' = 'ondas') => { const base = { id: '', x: (x0 + x1) / 2, z: (z0 + z1) / 2, largura: x1 - x0, profundidade: z1 - z0 }; itens.push(tipo === 'rua' ? { ...base, tipo, piso: 'asfalto' } : { ...base, tipo, piso }); };
  const casa = (nome: string, x0: number, x1: number, z0: number, z1: number, cor: string, corPiso: string, resto: Partial<Edificio>) => itens.push({ id: '', tipo: 'edificio', nome, x: (x0 + x1) / 2, z: (z0 + z1) / 2, giro: 0, largura: x1 - x0, profundidade: z1 - z0, altura: 3, cor, corPiso, telhado: 'laje', portas: [], ...resto });
  const poe = (movel: string, x: number, z: number, giro: Giro = 0, andar = 0) => itens.push({ id: '', tipo: 'movel', movel, x, z, giro, ...(andar && { andar }) });
  const liga = (forma: Ligacao['forma'], x: number, z: number, giro: Giro, largura: number, profundidade: number, andar = 0, ate = 0, resto: Partial<Ligacao> = {}) => itens.push({ id: '', tipo: 'ligacao', forma, x, z, giro, largura, profundidade, ...(andar && { andar }), ...(ate !== andar && { ate }), ...resto });
  const esquina = (z: number, ladeira: Lado) => itens.push({ id: '', tipo: 'cruzamento', x: -19.5, z, giro: 0, largura: 6, calcada: 2.5, raio: 1.5, piso: 'asfalto', bracos: ['direita', ladeira], faixas: true });
  const roda = (x: number, z: number, andar: number, lados: readonly Giro[] = [0, 2]) => { poe('mesa', x, z, 0, andar); for (const g of lados) { const [dx, dz] = ([[0, -1], [-1, 0], [0, 1], [1, 0]] as const)[g]; poe('cadeira', x + dx * 0.75, z + dz * 0.75, g, andar); } };

  // As duas ruas e a ladeira de paralelepípedo que junta uma na outra.
  chao('rua', -14, 26, 12, 18); chao('calcada', -14, 26, 9.5, 12); chao('calcada', -14, 26, 18, 20.5);
  chao('rua', -14, 26, -18, -12); chao('calcada', -14, 26, -12, -9.5); chao('calcada', -14, 26, -20.5, -18);
  esquina(15, 'fundo'); esquina(-15, 'frente');
  itens.push({ ...viaNova([[-19.5, 9.5], [-19.5, 7], [-20, 3], [-19, -3], [-19.5, -7], [-19.5, -9.5]]), piso: 'paralelepipedo', calcada: 2.5 });
  poe('faixa', 5, 15, 1); poe('faixa', 5, -15, 1);

  // Prédio encostado no morro: entra embaixo pelo térreo e sai em cima pelo segundo andar.
  casa('Galeria do Morro', -9, 1, -9, 9, '#e9b384', '#e8e4d8', { andares: 3, telhado: 'terraco', portas: [{ lado: 'frente', posicao: 1.5, largura: 2.4 }, { lado: 'fundo', posicao: 1.5, largura: 2, andar: 2 }] });
  liga('escada', -7.9, 2, 0, 1.4, 4.5, 0, 1); liga('escada', -6, 2, 2, 1.4, 4.5, 1, 2); liga('escada', -7.9, 2, 0, 1.4, 4.5, 2, 3); liga('elevador', -7.7, -4, 1, 2, 2, 0, 3);
  poe('gondola', -2.5, -2); poe('gondola', -2.5, -4.5); poe('balcao', -1, 3, 1); poe('geladeira', -3, -8.2); poe('prateleira', -0.5, -8.4);
  roda(-2, 5, 1); roda(-2, 1, 1); roda(-2, -3, 1); poe('jukebox', -0.2, -7, 3, 1); poe('sinuca', -2.5, 2, 0, 2); poe('banco', -2, 7.8, 2, 2);
  roda(-2, 4, 3, [0, 1, 2, 3]); roda(-2, -3, 3, [0, 1, 2, 3]); poe('canteiro', -4, 8, 0, 3); poe('banco', -7.5, 7.5, 2, 3);

  // Escadaria pública, com um patamar no meio.
  liga('escada', 5, 5, 0, 3, 8); liga('escada', 5, -5, 0, 3, 8); chao('calcada', 3, 8, -1, 1, 'cimento'); poe('poste', 7.3, 0.7); poe('lixeira', 3.4, 0.6);

  // Casa no patamar, com puxadinho e laje de churrasco.
  casa('Casa da Dona Nair', 8, 15, -3.5, 3.5, '#9cc3d5', '#c98f5f', { andares: 2, telhado: 'terraco', cota: 3, portas: [{ lado: 'esquerda', posicao: 0, largura: 1.2 }], janelas: [
    { lado: 'direita', posicao: 0, largura: 1.6, altura: 1.1, peitoril: 0.95 }, { lado: 'esquerda', posicao: -2, largura: 1.2, altura: 1.1, peitoril: 0.95 }, { lado: 'esquerda', posicao: 0, largura: 2, altura: 1.4, peitoril: 0.8, andar: 1, quebra: 'fraca' }, { lado: 'frente', posicao: -1.5, largura: 1.2, altura: 1.1, peitoril: 0.95, andar: 1 }, { lado: 'frente', posicao: 1.5, largura: 1.2, altura: 1.1, peitoril: 0.95, andar: 1 }, { lado: 'fundo', posicao: 0, largura: 1.2, altura: 1.1, peitoril: 0.95, andar: 1 }] });
  liga('escada', 13.9, 0.5, 0, 1.2, 4.2, 0, 1); liga('escada', 12.4, 0.5, 2, 1.2, 4.2, 1, 2);
  roda(10, 1.7, 0); poe('geladeira', 9, -2.8); poe('prateleira', 10.6, -2.9); roda(9.8, -1.8, 1); roda(9.8, 1.5, 2, [0, 1, 2, 3]); poe('balcao', 10, -2.7, 0, 2);

  // Comércio nas duas ruas.
  casa('Boteco da Ladeira', 8, 18, 4.5, 9, '#f0c987', '#e3ab84', { telhado: 'telha', portas: [{ lado: 'frente', posicao: 2, largura: 2.4 }], janelas: [{ lado: 'frente', posicao: -2.4, largura: 2.8, altura: 1.5, peitoril: 0.8, quebra: 'fraca' }], quebras: [{ lado: 'esquerda', posicao: 0, largura: 2.5, quebra: 'media' }] });
  poe('balcao', 10, 5.6); poe('geladeira', 12.4, 5.2); roda(10.5, 7.6, 0, [1, 3]); roda(16.5, 6.2, 0);
  casa('Padaria do Alto', 8, 18, -9, -4.5, '#e98f7a', '#e8e4d8', { portas: [{ lado: 'fundo', posicao: 0, largura: 2 }] });
  poe('balcao', 11.6, -5.6); poe('prateleira', 14, -5); poe('gondola', 16.3, -6.7, 1); poe('geladeira', 9, -5.3);

  // Elevador público e o mirante lá em cima.
  chao('calcada', 20, 25, 2, 9.5, 'praca'); chao('calcada', 20, 25, -9.5, 0, 'praca'); liga('elevador', 22.5, 1, 0, 2, 2);
  poe('banco', 21, -2.5, 1); poe('coqueiro', 24, -4.5); poe('canteiro', 21.5, -6.5); poe('barraca', 24, 6.5, 3); poe('banco', 20.8, 6, 1);

  poe('ponto', -8, 10.4); poe('orelhao', 12, 11.4, 2); poe('poste', -3, 11.6); poe('poste', 19, 11.6); poe('poste', -3, -11.6, 2); poe('poste', 19, -11.6, 2); poe('arvore', -11.5, 6); poe('arvore', -11, -5); poe('coqueiro', 2, 19.4); poe('arvore', 21, -19.3);
  poe('carro', -2, 16.4); poe('perua', 14, 13.6, 2); poe('carro', 12, -13.6, 2);

  const mapa: Mapa = { nome: 'Ladeira do Morro', terreno: terreno(), itens: [], modulos: [], trajetos: [] }, rotas: Omit<Trajeto, 'id'>[] = [
    { de: { x: -1, z: 10.7 }, para: { x: -1, z: -10.7 } }, { de: { x: 3, z: 10.7 }, para: { x: 10.8, z: -0.2, andar: 2 } }, { de: { x: 22.5, z: 10.7 }, para: { x: 20, z: -10.7 } }, { de: { x: -19.5, z: 20 }, para: { x: -3.6, z: 0, andar: 3 } }];
  const ids = novosIds(mapa, itens.length + rotas.length);
  return { ...mapa, itens: itens.map((i, k) => ({ ...i, id: ids[k] })), trajetos: rotas.map((t, k) => ({ ...t, id: ids[itens.length + k] })) };
}
