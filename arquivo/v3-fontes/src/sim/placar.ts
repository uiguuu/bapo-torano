import { vivo } from './estados.ts';
import { pontos } from './regras/bagunca.ts';
import type { Morte, Pessoa } from './tipos.ts';

export interface Colocado { pessoa: Pessoa; pontos: number; /** Pessoas diferentes que sofreram com a bagunça. É o desempate. */ vitimas: number; posicao: number }
export interface Placar {
  /** Sobreviventes que pontuaram, do maior para o menor. Empate completo divide a posição. */
  ranking: Colocado[];
  /** Todos os primeiros colocados. Vazio se ninguém sobreviveu pontuando. */
  vencedores: Colocado[];
  semBagunca: Pessoa[];
  /** Fora do ranking. Também do mais bagunceiro para o menos. */
  eliminados: (Colocado & { morte: Morte })[];
  /** Eliminados que fizeram mais bagunça que qualquer sobrevivente. */
  superaramOsVivos: Colocado[];
}

const ordem = (a: Colocado, b: Colocado) => b.pontos - a.pontos || b.vitimas - a.vitimas || a.pessoa.id - b.pessoa.id;
const empatam = (a: Colocado, b: Colocado) => a.pontos === b.pontos && a.vitimas === b.vitimas;

function colocar(pessoas: Pessoa[]): Colocado[] {
  const lista = pessoas.map((p) => ({ pessoa: p, pontos: pontos(p), vitimas: p.bagunca.vitimas.size, posicao: 0 })).sort(ordem);
  lista.forEach((c, i) => { c.posicao = i > 0 && empatam(c, lista[i - 1]) ? lista[i - 1].posicao : i + 1; });
  return lista;
}

/** Classifica a rodada. Só sobrevivente disputa; pontos decidem, depois o número de vítimas, e o que sobrar é empate mesmo. */
export function classificar(pessoas: readonly Pessoa[], mortes: readonly Morte[]): Placar {
  const vivos = colocar(pessoas.filter(vivo)), ranking = vivos.filter((c) => c.pontos > 0);
  const eliminados = colocar(pessoas.filter((p) => !vivo(p))).map((c) => ({ ...c, morte: mortes.find((x) => x.quem === c.pessoa.id)! }));
  const melhor = ranking[0]?.pontos ?? 0;
  return {
    ranking, vencedores: ranking.filter((c) => c.posicao === 1), semBagunca: vivos.filter((c) => c.pontos === 0).map((c) => c.pessoa),
    eliminados, superaramOsVivos: eliminados.filter((c) => c.pontos > melhor),
  };
}
