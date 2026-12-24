import type { Mundo } from '../sim/mundo.ts';
import type { Evento, TipoEvento } from '../sim/tipos.ts';
import { INICIO, juntar } from './textos.ts';

/** Uma linha por acontecimento: quem, em quem, com o quê, onde, por quê e quem leva o crédito. */
export const lugarDe = (m: Mundo, regiao: number): string => m.planta.bairro?.regioes[regiao]?.nome ?? (m.planta.nome === 'boteco' ? 'Boteco' : `Salão ${regiao + 1}`);

const COISA = { cadeira: 'a cadeira', garrafa: 'a garrafa', mesa: 'a mesa' } as const;
const CURTO: Partial<Record<TipoEvento, string>> = {
  golpe: '{a} acertou {b}', errou: '{a} errou {b}', arremesso: '{a} jogou {o} em {b}', impacto: '{o} de {a} acertou {b}', bloqueou: '{a} se defendeu com uma cadeira', agarrou: '{a} ergueu {b}', jogou: '{a} jogou {b}',
  bateu: '{a} bateu na parede', caiu: '{a} caiu', trombada: '{a} trombou em {b}', quebrou: 'Garrafa quebrou', 'mesa-virou': '{a} virou a mesa', tropecou: '{a} tropeçou', escorregou: '{a} escorregou',
  desmaiou: '{a} apagou', morreu: '{a} foi eliminado', acordou: '{a} acordou', fugiu: '{a} fugiu', escapou: '{a} escapou', desistiu: '{a} desistiu', vidro: 'Vidraça quebrou', trincou: 'Vidraça trincou', vazou: 'Botijão começou a chiar', explodiu: 'Botijão explodiu', freou: 'Carro freou', colidiu: 'Carro bateu', capotou: 'Carro capotou', atropelou: '{a} foi atropelado',
  discussao: '{a} bateu boca com {b}', 'deixa-pra-la': '{a} deixou pra lá', apaziguou: '{a} acalmou {b}', comprou: '{a} comprou briga com {b}', fim: 'Fim da rodada', gol: 'Gol na TV',
};
export function descrever(e: Evento, m: Mundo): string {
  const nome = (i: number) => m.pessoas[i]?.nome ?? 'ninguém';
  if (e.tipo === 'incidente') return (INICIO[e.causa!] ?? '{a} provocou {b}').replace('{a}', nome(e.a)).replace('{b}', nome(e.b));
  if (e.tipo === 'entrou') return `Briga chegou: ${lugarDe(m, e.regiao)}`;
  let t = (e.carro ? 'Carro explodiu' : CURTO[e.tipo] ?? e.tipo).replace('{o}', e.objeto ? COISA[e.objeto] : 'o objeto').replace('{a}', nome(e.a)).replace('{b}', nome(e.b));
  t = t[0].toUpperCase() + t.slice(1);
  const extra: string[] = [];
  if (e.tipo === 'golpe' || e.tipo === 'impacto') { if (e.c >= 0 && e.c !== e.b) extra.push(`mirava ${nome(e.c)}`); }
  if (e.tipo === 'morreu' || e.tipo === 'atropelou' || e.tipo === 'capotou' || e.tipo === 'colidiu' || e.tipo === 'vidro' || e.tipo === 'explodiu' || e.tipo === 'vazou' || e.tipo === 'caiu' || e.tipo === 'desmaiou' || e.tipo === 'mesa-virou') {
    const de = e.credito ?? (e.tipo === 'morreu' || e.tipo === 'desmaiou' ? e.b : -1);
    if (de >= 0 && de !== e.a) extra.push(`por ${nome(de)}`); else if (de >= 0 && e.tipo !== 'morreu' && e.tipo !== 'mesa-virou' && e.tipo !== 'desmaiou' && e.tipo !== 'caiu') extra.push(`por ${nome(de)}`);
  }
  return extra.length ? `${t} (${juntar(extra)})` : t;
}
