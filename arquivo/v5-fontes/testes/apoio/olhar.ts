// thread do espiar.ts: uma rodada por item, com a ficha completa para comparar perfis.
import { parentPort, workerData } from 'node:worker_threads';
import { QUARTEIRAO } from '../../src/sim/bairro/quarteirao.ts';
import { hostil, vivo } from '../../src/sim/estados.ts';
import { focos } from '../../src/sim/focos.ts';
import { Mundo } from '../../src/sim/mundo.ts';
import { AJUSTES_PADRAO } from '../../src/sim/parametros.ts';
import { Fiscal } from './fiscal.ts';

const { itens, limite = 600 } = workerData;
export type Olhada = ReturnType<typeof olhar>;
function olhar({ s, ajustes = {}, habitantes = 120, rotas = 'natural' }: { s: number; ajustes?: object; habitantes?: number; rotas?: 'natural' | 'novas' }) {
  const m = new Mundo(s, { planta: QUARTEIRAO, habitantes, rotas, ajustes: { ...AJUSTES_PADRAO, ...ajustes } }), f = new Fiscal(m);
  let erro = '', maisFocos = 0, somaFocos = 0, amostras = 0, pilha = 0, golpes = 0, presas = 0;
  const ultima = m.pessoas.map(() => ({ t: -9, n: 0, agiu: true })), t0 = performance.now();
  try {
    while (m.fase !== 'fim' && m.t < limite) {
      for (const e of f.passo()) {
        if (e.tipo === 'golpe') { // sequência presa: três ou mais golpes seguidos sem a vítima conseguir agir
          const u = ultima[e.b]; golpes++;
          u.n = m.t - u.t < 1.6 && !u.agiu ? u.n + 1 : 1; if (u.n >= 3) presas++;
          u.t = m.t; u.agiu = false;
        }
        if (['golpe', 'errou', 'fugiu', 'arremesso', 'bloqueou', 'agarrou'].includes(e.tipo)) ultima[e.a].agiu = true;
      }
      if (m.tick % 30 === 0 && m.fase === 'confusao') {
        const g = focos(m); amostras++; somaFocos += g.length; maisFocos = Math.max(maisFocos, g.length);
        for (const p of m.pessoas) if (hostil(p)) pilha = Math.max(pilha, m.pessoas.filter((q) => vivo(q) && Math.hypot(q.x - p.x, q.z - p.z) < 1.5).length);
      }
    }
    f.final(limite);
  } catch (e) { erro = (e as Error).message.split('\n')[0]; }
  const fora = m.registro.find((e) => e.regiao !== 0), n = m.pessoas.length;
  return {
    s, tipo: m.direcao.tipo, t: Math.round(m.tFim), env: Math.round((100 * m.registro.length) / n), mortos: Math.round((100 * m.mortes.length) / n), mortosEnv: m.registro.length ? Math.round((100 * m.mortes.length) / m.registro.length) : 0,
    apag: m.contagem.apagoes, fora: fora ? Math.round(fora.t) : -1, regioes: m.envolvidosEm.filter((x) => x).length, focos: maisFocos, focosMedia: +(somaFocos / (amostras || 1)).toFixed(1), pilha, golpes, presas, trav: f.travados.length, onde: f.travados.map((x) => `${m.pessoas[x.quem].papel} ${x.estado}@${x.x.toFixed(1)},${x.z.toFixed(1)} t${x.t.toFixed(0)}`), em: m.envolvidosEm.join(' '), ms: +((performance.now() - t0) / m.tick).toFixed(2), erro,
  };
}
parentPort!.postMessage(itens.map(olhar));
