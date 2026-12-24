// Igual ao correr-v4.ts, mas para a ladeira. fontes diz de qual cópia do código vem a simulação.
import { parentPort, workerData } from 'node:worker_threads';
import type { Marca } from './correr-v4.ts';
export interface CasoV5 { semente: number; perfil: string; tiros: number; ensaio?: string }

const { itens, fontes } = workerData as { itens: CasoV5[]; fontes: string }, de = (f: string) => import(new URL(f, fontes).href);
const { Mundo } = await de('sim/mundo.ts'), { LADEIRA } = await de('sim/ladeira/ladeira.ts'), { doPerfil } = await de('sim/perfis.ts'), { pontos } = await de('sim/regras/bagunca.ts');
const CONTAVA = ['golpes', 'errados', 'arremessos', 'acertos', 'terceiros', 'mesas', 'garrafas', 'apagoes', 'mortes', 'fugas', 'tropecos', 'jogados', 'vidros', 'explosoes', 'atropelamentos', 'capotagens', 'despencaram', 'rolaram', 'noCarro', 'chamas', 'molhados', 'tiros', 'baleados'];
parentPort!.postMessage(itens.map((c): Marca => {
  const m = new Mundo(c.semente, { planta: LADEIRA, habitantes: 120, ajustes: { ...doPerfil(c.perfil), tiroteio: c.tiros }, ensaio: c.ensaio ?? null });
  while (m.fase !== 'fim' && m.t < 200) { m.passo(); m.drenar(); }
  return { assinatura: m.assinatura(), fase: m.fase, pontos: m.pessoas.map(pontos).join(','), contagem: CONTAVA.map((k) => m.contagem[k]).join(',') };
}));
