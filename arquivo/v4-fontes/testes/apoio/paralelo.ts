// Divide uma lista entre threads. O arquivo chamado recebe workerData = { itens, ...extra } e devolve uma lista na mesma ordem.
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

export async function emParalelo<I, O>(arquivo: URL, itens: readonly I[], extra: object = {}, threads = Math.max(2, Math.min(8, availableParallelism() - 4))): Promise<O[]> {
  const n = Math.min(threads, itens.length), saida: O[] = new Array(itens.length);
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise<void>((ok, erro) => {
    const meus = itens.map((_, i) => i).filter((i) => i % n === k), w = new Worker(arquivo, { workerData: { ...extra, itens: meus.map((i) => itens[i]) } });
    w.once('message', (r: O[]) => { r.forEach((v, j) => { saida[meus[j]] = v; }); ok(); });
    w.once('error', erro);
  })));
  return saida;
}
