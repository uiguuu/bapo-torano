import type { Mundo } from './mundo.ts';
import type { Causa } from './tipos.ts';

/** O que a rodada anota para o resultado e para as medidas. Nada aqui muda a briga. */
export const novaContagem = () => ({
  golpes: 0, errados: 0, arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, garrafas: 0, apagoes: 0, mortes: 0,
  fugas: 0, escaparam: 0, desistencias: 0, separacoes: 0, escorregoes: 0, tropecos: 0, emCadeia: 0, pancadas: 0,
  agarroes: 0, jogados: 0, bloqueios: 0, vidros: 0, explosoes: 0, atropelamentos: 0, capotagens: 0, despencaram: 0,
  rolaram: 0, noCarro: 0, quedasAltas: 0, rodadas: 0, empurradas: 0, chamas: 0, molhados: 0, tiros: 0, baleados: 0,
  esquivas: 0, voadoras: 0, cadeiradas: 0, socorros: 0, embarques: 0, desembarques: 0, fugasDeCarro: 0, cuspidos: 0
});

/** Primeira participação de alguém na briga: por causa de quem entrou, e em que geração da cadeia. */
export function anotarEntrada(m: Mundo, quem: number, papel: 'deu' | 'recebeu', outro: number, causa: Causa): void {
  const p = m.pessoas[quem];
  if (m.tPrimeiroGolpe < 0) m.tPrimeiroGolpe = m.t;
  if (p.envolvido) return;
  p.envolvido = true;
  const base = papel === 'deu' && p.causadoPor >= 0 ? p.causadoPor : papel === 'recebeu' ? outro : -1;
  const g = base >= 0 ? m.pessoas[base].geracao + 1 : 0;
  p.geracao = m.registro.length < 2 ? 0 : g;
  const motivo = papel === 'deu' ? p.causa : causa;
  m.registro.push({ t: m.t, quem, papel, outro, causa: motivo, porCausaDe: base, geracao: p.geracao, regiao: p.regiao });
  m.envolvidosEm[p.regiao]++;
  m.evento('entrou', quem, outro, { causa: motivo });
}
