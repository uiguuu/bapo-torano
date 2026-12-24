// Acontecimentos e jogadas em palavras, para as auditorias. Saiu da tela na versão 9.
import type { Jogada } from './cadeia.ts';
import type { Mundo } from '../../src/sim/mundo.ts';
import type { Evento, TipoEvento } from '../../src/sim/tipos.ts';
import { INICIO, juntar } from '../../src/ui/textos.ts';

/** Uma linha por acontecimento: quem, em quem, com o quê, onde, por quê e quem leva o crédito. */
export const lugarDe = (m: Mundo, regiao: number): string => m.planta.bairro?.regioes[regiao]?.nome ?? (m.planta.nome === 'boteco' ? 'Boteco' : `Salão ${regiao + 1}`);

const COISA = { cadeira: 'a cadeira', garrafa: 'a garrafa', mesa: 'a mesa' } as const;
const COM_RODAS = { cadeira: 'a cadeira de rodas', carrinho: 'o carrinho' } as const;
/** Acidentes: o crédito aparece quando não é da própria pessoa. */
const COM_CREDITO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['morreu', 'atropelou', 'queda-alta', 'despencou', 'rolou', 'caiu-no-carro', 'capotou', 'colidiu', 'cuspido', 'vidro', 'explodiu', 'vazou', 'caiu', 'desmaiou', 'mesa-virou', 'rodas-atropelou', 'rodas-bateu', 'rodas-tombou', 'incendio', 'queimou', 'mangueira-solta']);
const CURTO: Partial<Record<TipoEvento, string>> = {
  golpe: '{a} acertou {b}', errou: '{a} errou {b}', arremesso: '{a} jogou {o} em {b}', impacto: '{o} de {a} acertou {b}', bloqueou: '{a} se defendeu com uma cadeira', agarrou: '{a} ergueu {b}', jogou: '{a} jogou {b}',
  bateu: '{a} bateu na parede', caiu: '{a} caiu', trombada: '{a} trombou em {b}', quebrou: 'Garrafa quebrou', 'mesa-virou': '{a} virou a mesa', tropecou: '{a} tropeçou', escorregou: '{a} escorregou',
  desmaiou: '{a} apagou', morreu: 'Fim da rodada para {a}', acordou: '{a} acordou', fugiu: '{a} fugiu', escapou: '{a} escapou', desistiu: '{a} desistiu', vidro: 'Vidraça quebrou', trincou: 'Vidraça trincou', vazou: 'Botijão começou a chiar', explodiu: 'Botijão explodiu', freou: 'Carro freou', colidiu: 'Carro bateu', capotou: 'Carro capotou', atropelou: 'Carro pegou {a}',
  embarcou: '{a} entrou num carro', partiu: '{a} saiu dirigindo', desembarcou: '{a} desceu do carro', cuspido: '{a} voou para fora do carro',
  despencou: '{a} passou da beirada', 'queda-alta': '{a} caiu lá de cima', rolou: '{a} rolou escada abaixo', 'caiu-no-carro': '{a} caiu em cima de um carro',
  'rodas-soltou': '{a} largou {r}', 'rodas-empurrou': '{a} empurrou {r}', 'rodas-atropelou': '{R} pegou {a}', 'rodas-bateu': '{R} bateu', 'rodas-tombou': '{R} tombou',
  sacou: '{a} mirou em {b}', tiro: '{a} atirou em {b}', 'tiro-acertou': '{b} acertou um tiro em {a}', 'tiro-parou': 'O tiro de {a} parou no caminho',
  incendio: 'Pegou fogo', apagou: 'Uma chama apagou', queimou: '{a} se queimou', sirene: 'Bombeiros a caminho', bombeiros: 'Bombeiros chegaram: {a} e {b}', molhou: '{a} levou um jato de água', 'mangueira-solta': '{a} perdeu a mangueira',
  discussao: '{a} bateu boca com {b}', 'deixa-pra-la': '{a} deixou pra lá', apaziguou: '{a} acalmou {b}', comprou: '{a} comprou briga com {b}', fim: 'Fim da rodada', gol: 'Gol na TV',
};
export function descrever(e: Evento, m: Mundo): string {
  const nome = (i: number) => m.pessoas[i]?.nome ?? 'ninguém';
  if (e.tipo === 'incidente') return (INICIO[e.causa!] ?? '{a} provocou {b}').replace('{a}', nome(e.a)).replace('{b}', nome(e.b));
  if (e.tipo === 'entrou') return `Briga chegou: ${lugarDe(m, e.regiao)}`;
  let t = (e.carro ? (e.tipo === 'vazou' ? 'Carro está fumegando' : 'Carro explodiu') : CURTO[e.tipo] ?? e.tipo).replace('{o}', e.objeto ? COISA[e.objeto] : 'o objeto').replace('{a}', nome(e.a)).replace('{b}', nome(e.b));
  if (e.rodado) t = t.replace(/\{r\}/i, COM_RODAS[e.rodado]);
  t = t[0].toUpperCase() + t.slice(1);
  const extra: string[] = [];
  if (e.tipo === 'golpe' || e.tipo === 'impacto') { if (e.c >= 0 && e.c !== e.b) extra.push(`mirava ${nome(e.c)}`); }
  if (COM_CREDITO.has(e.tipo)) {
    const de = e.credito ?? (e.tipo === 'morreu' || e.tipo === 'desmaiou' ? e.b : -1);
    if (de >= 0 && de !== e.a) extra.push(`por ${nome(de)}`); else if (de >= 0 && e.tipo !== 'morreu' && e.tipo !== 'mesa-virou' && e.tipo !== 'desmaiou' && e.tipo !== 'caiu') extra.push(`por ${nome(de)}`);
  }
  return extra.length ? `${t} (${juntar(extra)})` : t;
}

const PALAVRA: Partial<Record<TipoEvento, string>> = {
  jogou: 'arremesso', vidro: 'vidraça', 'queda-alta': 'queda do alto', rolou: 'escada', 'caiu-no-carro': 'teto do carro', colidiu: 'batida', capotou: 'capotamento', cuspido: 'voo do carro', explodiu: 'explosão', atropelou: 'atropelamento', incendio: 'incêndio', bombeiros: 'bombeiros',
  'mangueira-solta': 'mangueira solta', 'rodas-empurrou': 'rodas na descida', 'rodas-atropelou': 'atropelado por rodas', 'mesa-virou': 'mesa', morreu: 'eliminação', impacto: 'objeto', 'tiro-acertou': 'tiro', despencou: 'beirada', desmaiou: 'nocaute',
};
/** O que sai primeiro do título quando a jogada tem palavras demais. */
const FRACAS = ['nocaute', 'objeto', 'beirada', 'mesa', 'eliminação', 'bombeiros', 'vidraça', 'batida', 'atropelamento', 'escada'];
/** O nome de uma jogada em cadeia, pelos passos dela. */
export function titulo(j: Jogada): string {
  let p = [...new Set(j.passos.map((e) => PALAVRA[e.tipo]).filter((x): x is string => !!x))];
  for (const fraca of FRACAS) if (p.length > (FRACAS.indexOf(fraca) < 3 ? 2 : 5)) p = p.filter((x) => x !== fraca);
  const t = juntar(p.slice(0, 5));
  return t ? t[0].toUpperCase() + t.slice(1) : 'Jogada';
}
