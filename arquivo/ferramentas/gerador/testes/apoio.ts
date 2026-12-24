import { readFileSync } from 'node:fs';
import { montarAcervo } from '../src/nucleo/acervo.ts';
import { COMERCIOS, DENSIDADES, MINIMO, PADRAO, TRACADOS, type Config } from '../src/nucleo/config.ts';
import { Acaso } from '../src/nucleo/acaso.ts';

export const ler = (p: string): any => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
export const biblioteca = ler('../dados/Modulos-v1.json');
export const acervo = montarAcervo([biblioteca], 'Biblioteca v1');
export const config = (o: Partial<Config> = {}): Config => ({ ...PADRAO, ...o });
/** Pedidos variados e repetíveis, passando por todos os traçados e pelos tamanhos extremos. */
export function sortear(n: number): Config[] {
  const r = new Acaso('LOTE');
  return Array.from({ length: n }, (_, k) => {
    const tracado = TRACADOS[k % TRACADOS.length], [l, p] = MINIMO[tracado], extremo = k % 11, largura = extremo === 0 ? l : extremo === 1 ? 200 : r.inteiro(l, 200), profundidade = extremo === 0 ? p : extremo === 1 ? 200 : r.inteiro(p, 200);
    return { semente: `S${k}`, largura, profundidade, tracado, densidade: DENSIDADES[Math.floor(k / 5) % 3], comercio: COMERCIOS[Math.floor(k / 15) % 3], populacao: Math.min(1000, Math.floor(largura * profundidade / r.inteiro(20, 200)) + 10), tipos: r.chance(0.25) ? acervo.comercios.filter(() => r.chance(0.4)).map((t) => t.id) : null };
  });
}
