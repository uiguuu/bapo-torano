// Igual ao correr.ts, mas para o quarteirão. fontes diz de qual cópia do código vem a simulação.
import { parentPort, workerData } from 'node:worker_threads';
export interface Caso { semente: number; perfil: string; habitantes: number; rotas: string; limite: number }
export interface Marca { assinatura: string; fase: string; pontos: string; contagem: string }

const { itens, fontes } = workerData as { itens: Caso[]; fontes: string }, de = (f: string) => import(new URL(f, fontes).href);
const { Mundo } = await de('sim/mundo.ts'), { QUARTEIRAO } = await de('sim/bairro/quarteirao.ts'), { doPerfil } = await de('sim/perfis.ts'), { pontos } = await de('sim/regras/bagunca.ts');
/** Só o que a versão 4 contava: contagens novas podem aparecer, sempre zeradas nos mapas antigos. */
const CONTAVA = ['golpes', 'errados', 'arremessos', 'acertos', 'terceiros', 'mesas', 'garrafas', 'apagoes', 'mortes', 'fugas', 'tropecos', 'jogados', 'vidros', 'explosoes', 'atropelamentos', 'capotagens'];
parentPort!.postMessage(itens.map((c): Marca => {
  const m = new Mundo(c.semente, { planta: QUARTEIRAO, habitantes: c.habitantes, rotas: c.rotas, ajustes: doPerfil(c.perfil) });
  while (m.fase !== 'fim' && m.t < c.limite) { m.passo(); m.drenar(); }
  return { assinatura: m.assinatura(), fase: m.fase, pontos: m.pessoas.map(pontos).join(','), contagem: CONTAVA.map((k) => m.contagem[k]).join(',') };
}));
