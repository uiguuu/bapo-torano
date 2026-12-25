
import type { Mundo } from './mundo.ts';

/**
 * Cópia de tudo que muda numa rodada, para voltar a um instante e seguir de lá exatamente igual.
 * O que é derivado (vizinhança, aberturas das vidraças) é refeito; o que é fixo (planta, ajustes) nem entra.
 */
const MUDA = [
  't', 'tick', 'pessoas', 'objetos', 'pocas', 'vidros', 'botijoes', 'carros', 'rodados', 'chamas', 'brigada', 'tiros',
  'registro', 'mortes', 'fase', 'direcao', 'tViolencia', 'tPrimeiroGolpe', 'tFim', 'tGol', 'sujou', 'contagem',
  'violenciaEm', 'envolvidosEm'
] as const satisfies readonly (keyof Mundo)[];
type Muda = Pick<Mundo, (typeof MUDA)[number]>;

export interface Foto { tick: number; dados: Muda; sorte: number; chao: Uint16Array }

export function fotografar(m: Mundo): Foto {
  const dados = {} as Record<string, unknown>;
  for (const k of MUDA) dados[k] = m[k];
  return { tick: m.tick, dados: structuredClone(dados) as unknown as Muda, sorte: m.rng.estado, chao: m.grade.guardar() };
}

/** Devolve o mundo ao instante da foto. A foto continua valendo e pode ser usada de novo. */
export function revelar(m: Mundo, f: Foto): void {
  Object.assign(m, structuredClone(f.dados));
  m.rng.estado = f.sorte; m.grade.repor(f.chao); m.recontarVidros(); m.drenar();
  // Quem desenha pergunta por vizinhos antes do próximo passo, e os bombeiros podem ter deixado de existir
  m.gentePerto.anotar(m.pessoas); m.moveisPerto.anotar(m.objetos, m.quantosMoveis);
}
