// Igual ao correr-v5.ts, com a briga da versão 6. fontes diz de qual cópia do código vem a simulação.
import { parentPort, workerData } from 'node:worker_threads';
import type { Marca } from './correr-v4.ts';
import type { CasoV6 } from './casos-v6.ts';

const { itens, fontes } = workerData as { itens: CasoV6[]; fontes: string }, de = (f: string) => import(new URL(f, fontes).href);
const { Mundo } = await de('sim/mundo.ts'), { LADEIRA } = await de('sim/ladeira/ladeira.ts'), { LADEIRA_V6 } = await de('sim/perfis.ts'), { pontos } = await de('sim/regras/bagunca.ts');
const CONTAVA = ['golpes', 'errados', 'arremessos', 'mesas', 'apagoes', 'mortes', 'fugas', 'jogados', 'vidros', 'explosoes', 'atropelamentos', 'capotagens', 'rolaram', 'noCarro', 'chamas', 'molhados', 'tiros', 'baleados', 'esquivas', 'voadoras', 'cadeiradas', 'socorros'];
parentPort!.postMessage(itens.map((c): Marca => {
  const m = new Mundo(c.semente, { planta: LADEIRA, habitantes: c.moradores ?? 120, ajustes: { ...LADEIRA_V6 }, ensaio: c.ensaio ?? null });
  while (m.fase !== 'fim' && m.t < 240) { m.passo(); m.drenar(); }
  return { assinatura: m.assinatura(), fase: m.fase, pontos: m.pessoas.map(pontos).join(','), contagem: CONTAVA.map((k) => m.contagem[k]).join(',') };
}));
