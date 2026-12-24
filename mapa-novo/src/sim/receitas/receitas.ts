import { Rng } from '../rng.ts';
import { bar } from './bar.ts';
import { mercado, padaria, restaurante, type Feito } from './comida.ts';
import { conferir } from './conferir.ts';
import { academia, cinema, igreja, samba } from './lazer.ts';
import { VITRINES } from './nomes.ts';
import { Obreiro } from './obreiro.ts';
import { barbearia, farmacia, oficina, saude } from './servicos.ts';
import type { DoBar, Obra, Pedido, Tipo } from './tipos.ts';

type Receita = (o: Obreiro) => Feito & { bar?: DoBar };
const RECEITAS: Record<Tipo, Receita> = { bar, padaria, mercado, farmacia, barbearia, restaurante, igreja, cinema, samba, academia, oficina, saude };
/** Tamanhos de lote em que cada receita sabe trabalhar: [largura, profundidade], do menor ao maior. */
export const LOTES: Record<Tipo, readonly [min: readonly [number, number], max: readonly [number, number]]> = {
  bar: [[15.5, 9], [19, 12]], padaria: [[9, 8.5], [15, 12]], mercado: [[11, 10], [19, 15]], farmacia: [[8.5, 8], [13, 11]], barbearia: [[8, 7], [12, 10]], restaurante: [[11, 10], [17, 14]],
  igreja: [[10, 13], [15, 18]], cinema: [[12.5, 13], [18, 16]], samba: [[14, 13], [21, 16]], academia: [[11, 9.5], [16, 13]], oficina: [[11, 10], [16, 13]], saude: [[12, 10.5], [19, 14]],
};
/** Quantas variações tentar antes de dizer que o lote não serve. */
const TENTATIVAS = 60;

/**
 * Faz um lugar. Mesmo pedido, mesma obra. Se a variação sorteada não passar na conferência, tenta a próxima da mesma semente.
 * As cores e o nome saem da semente, não da tentativa.
 */
export function fazer(p: Pedido): Obra {
  const { nomes, cores } = VITRINES[p.tipo], cara = new Rng(p.semente * 7919 + 17), [nome, placa] = cara.um(nomes), cor = cara.um(cores); let ultima: string[] = [];
  for (let t = 0; t < TENTATIVAS; t++) {
    const o = new Obreiro(p, new Rng(p.semente * 1009 + t * 131 + 3), p.tipo === 'bar' || p.tipo === 'igreja' || p.tipo === 'cinema' || p.tipo === 'samba' ? ['norte'] : undefined), { equipe, estilo, bar: b } = RECEITAS[p.tipo](o), obra = o.entregar(nome, placa, estilo, cor, equipe, t, b);
    ultima = conferir(obra); if (!ultima.length) return obra;
  }
  throw new Error(`Não coube ${p.tipo} em ${p.larg}×${p.prof} (semente ${p.semente}): ${ultima.slice(0, 4).join('; ')}`);
}
