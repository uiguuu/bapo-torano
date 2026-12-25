import { vivo } from './estados.ts';
import { derrubadas } from './regras/bagunca.ts';
import type { Morte, Pessoa } from './tipos.ts';

export interface Colocado {
  pessoa: Pessoa; nivel: number;
  /** Quantas vezes derrubou alguém: o primeiro desempate. */
  derrubou: number;
  /** Quantas pessoas diferentes atingiu: o segundo. */
  atingiu: number;
  posicao: number;
}
export interface Placar {
  /** Sobreviventes que derrubaram alguém, do maior nível para o menor. Empate completo divide a posição. */
  ranking: Colocado[];
  /** Todos os primeiros colocados. Vazio se ninguém que derrubou alguém sobreviveu. */
  vencedores: Colocado[];
  /** Sobreviventes que não derrubaram ninguém. */
  semDerrubar: Pessoa[];
  /** Fora do ranking, na mesma ordem. */
  eliminados: (Colocado & { morte: Morte })[];
  /** Eliminados que ficariam na frente de qualquer sobrevivente. */
  superaramOsVivos: Colocado[];
}

/** Menor que zero se a vem antes de b. Zero é empate mesmo. */
const comparar = (a: Colocado, b: Colocado) => b.nivel - a.nivel || b.derrubou - a.derrubou || b.atingiu - a.atingiu;

function colocar(pessoas: Pessoa[]): Colocado[] {
  const lista = pessoas.map((p) => ({ pessoa: p, nivel: p.nivel, derrubou: derrubadas(p), atingiu: p.bagunca.vitimas.size, posicao: 0 }));
  lista.sort((a, b) => comparar(a, b) || a.pessoa.id - b.pessoa.id);
  lista.forEach((c, i) => { c.posicao = i > 0 && !comparar(c, lista[i - 1]) ? lista[i - 1].posicao : i + 1; });
  return lista;
}

/**
 * Classifica a rodada. Só sobrevivente disputa: vence o maior nível, depois quem derrubou mais, depois quem atingiu mais gente. O que sobrar é empate mesmo.
 */
export function classificar(pessoas: readonly Pessoa[], mortes: readonly Morte[]): Placar {
  const vivos = colocar(pessoas.filter(vivo)), ranking = vivos.filter((c) => c.derrubou > 0);
  const eliminados = colocar(pessoas.filter((p) => !vivo(p))).map((c) => ({ ...c, morte: mortes.find((x) => x.quem === c.pessoa.id)! }));
  return {
    ranking, vencedores: ranking.filter((c) => c.posicao === 1), semDerrubar: vivos.filter((c) => !c.derrubou).map((c) => c.pessoa),
    eliminados, superaramOsVivos: eliminados.filter((c) => c.derrubou > 0 && (!ranking.length || comparar(c, ranking[0]) < 0)),
  };
}
