import { Malha } from '../editor-v1/analise/malha.ts';
import { testarTrajeto } from '../editor-v1/analise/trajeto.ts';
import { escreverMapa } from '../editor-v1/modelo/arquivo.ts';
import { passagens } from '../editor-v1/modelo/geometria.ts';
import { arredondar } from '../editor-v1/modelo/limites.ts';
import type { Mapa, Ponto, Trajeto } from '../editor-v1/modelo/tipos.ts';
import { Acaso } from './acaso.ts';
import type { Acervo } from './acervo.ts';
import { codigoDe, examinar, type Config } from './config.ts';
import { conferir, nota, type Conferencia } from './conferir.ts';
import { lotear, type Balanco } from './lotes.ts';
import { Cartorio, nomeDoBairro } from './nomes.ts';
import { Obra, type Lote } from './obra.ts';
import { povoar, type Populacao } from './populacao.ts';
import { estacionar, fazerPracas, mobiliarCalcadas, pavimentar, pintarFaixas, plantar } from './ruas.ts';
import { tracar, type Planta } from './tracado.ts';

export interface Bairro {
  config: Config; codigo: string; mapa: Mapa; planta: Planta; lotes: Lote[]; populacao: Populacao; conferencia: Conferencia; balanco: Balanco;
  faixas: number; tentativa: number; avisos: string[];
}
export class Impossivel extends Error { motivos: string[]; constructor(m: string[]) { super(m.join(' ')); this.motivos = m; } }
const TENTATIVAS = 6;

/** Do pedido ao bairro pronto. O mesmo pedido com a mesma biblioteca dá sempre o mesmo resultado. */
export function gerar(c: Config, acervo: Acervo): Bairro {
  const { erros, avisos } = examinar(c, acervo); if (erros.length) throw new Impossivel(erros);
  let melhor: { b: Omit<Bairro, 'populacao' | 'avisos'>; obra: Obra; malha: Malha; v: number; r: Acaso } | null = null;
  for (let k = 0; k < TENTATIVAS && (!melhor || melhor.v > 0); k++) {
    const r = new Acaso(`${c.semente}|${c.largura}x${c.profundidade}|${c.tracado}|${k}`), feito = construir(c, acervo, r, k);
    if (!melhor || feito.v < melhor.v) melhor = { ...feito, r };
  }
  const { b, obra, malha, r } = melhor!, populacao = povoar(c.populacao, b.mapa, obra, malha, r.ramo('gente'));
  const mapa = { ...b.mapa, trajetos: passeios(b.mapa, obra, malha, r.ramo('passeios')) }, ditos = [...avisos], p = populacao, conforto = Object.values(p.conforto).reduce((s, v) => s + v, 0);
  if (b.balanco.foraPorTamanho.length) ditos.push(`Não ${b.balanco.foraPorTamanho.length > 1 ? 'cabem' : 'cabe'} em nenhuma quadra deste terreno: ${b.balanco.foraPorTamanho.join(', ')}. Um terreno maior ou outro traçado resolve.`);
  if (b.balanco.foraPorEspaco.length) ditos.push(`Sem lugar desta vez: ${b.balanco.foraPorEspaco.join(', ')}. ${c.tipos ? 'Aumente o terreno, tire outros tipos ou tente outra semente.' : 'Outra semente, um terreno maior ou “Mais comércio” podem trazer.'}`);
  if (p.pessoas.length < c.populacao) ditos.push(`Só couberam ${p.pessoas.length} das ${c.populacao} pessoas pedidas. Aumente o terreno ou diminua a população.`);
  else if (c.populacao > conforto) ditos.push(`Com ${c.populacao} pessoas, calçadas e praças ficam apertadas. Este bairro recebe bem umas ${conforto}.`);
  if (obra.lotada) ditos.push('O bairro chegou perto do limite de peças do editor, então parte dos móveis ficou de fora.');
  const tortos = new Map<string, number>(); for (const a of b.conferencia.deOrigem) { const i = b.mapa.itens.find((q) => q.id === a.itens[0]); if (i?.tipo === 'modulo') tortos.set(i.modulo, (tortos.get(i.modulo) ?? 0) + 1); }
  for (const id of tortos.keys()) { const l = [...acervo.comercios, ...acervo.moradias].find((q) => q.id === id)!, n = l.semAcesso.size; ditos.push(`O módulo “${l.nome}” já vem com ${n} ${n === 1 ? 'ponto' : 'pontos'} aonde ninguém chega. O editor vai avisar disso.`); }
  if (b.conferencia.avisos.length) ditos.push(`O editor vai mostrar ${b.conferencia.avisos.length === 1 ? 'um aviso' : `${b.conferencia.avisos.length} avisos`} neste mapa. O primeiro: ${b.conferencia.avisos[0].texto}`);
  return { ...b, mapa, populacao, avisos: ditos };
}

function construir(c: Config, acervo: Acervo, r: Acaso, tentativa: number) {
  const W = c.largura / 2, D = c.profundidade / 2, planta = tracar(c, r.ramo('ruas')), obra = new Obra({ x0: -W, x1: W, z0: -D, z1: D }, acervo.modulos), nome = nomeDoBairro(new Acaso(`${c.semente}/nome`));
  pavimentar(planta, obra);
  const faixas = pintarFaixas(planta, obra);
  const balanco = lotear(c, planta, obra, acervo, new Cartorio(r.ramo('nomes')), r.ramo('lotes'));
  fazerPracas(planta, obra, r.ramo('pracas'));
  mobiliarCalcadas(c, planta, obra, r.ramo('calcadas'));
  estacionar(c, planta, obra, r.ramo('carros'));
  plantar(c, planta, obra, r.ramo('verde'));
  const piso = c.densidade === 'baixa' && r.ramo('chao').chance(0.25) ? 'terra' : 'grama';
  let mapa = obra.mapa(nome, piso), malha = new Malha(mapa), conferencia = conferir(mapa, malha, acervo);
  // Rede de segurança: se um móvel atrapalha, sai o móvel.
  for (let k = 0; k < 3 && conferencia.avisos.length; k++) {
    const moveis = new Set(mapa.itens.filter((i) => i.tipo === 'movel').map((i) => i.id)), tirar = new Set(conferencia.avisos.map((a) => a.itens.find((i) => moveis.has(i))).filter((i) => i !== undefined)); if (!tirar.size) break;
    mapa = { ...mapa, itens: mapa.itens.filter((i) => !tirar.has(i.id)) }; malha = new Malha(mapa); conferencia = conferir(mapa, malha, acervo);
  }
  return { b: { config: c, codigo: codigoDe(c, acervo), mapa, planta, lotes: obra.lotes, conferencia, balanco, faixas, tentativa }, obra, malha, v: nota(conferencia) };
}

/** Alguns moradores de exemplo, de casa até um comércio ou praça, para ver andar no 3D e no editor. */
function passeios(mapa: Mapa, obra: Obra, m: Malha, r: Acaso): Trajeto[] {
  const porta = (l: Lote, dentro: number): Ponto | null => { const i = mapa.itens.find((q) => q.id === l.item); if (!i) return null; const p = passagens(i, mapa)[0]; return p ? { x: arredondar(p.x - p.nx * dentro), z: arredondar(p.z - p.nz * dentro) } : { x: arredondar((l.r.x0 + l.r.x1) / 2), z: arredondar(l.r.z0 + 1.5) }; };
  const casas = r.baralho(obra.lotes.filter((l) => l.tipo === 'casa')), alvos = r.baralho(obra.lotes.filter((l) => l.tipo !== 'casa')), s: Trajeto[] = [], reserva: Trajeto[] = [], quer = 4;
  for (let k = 0; k < 9 && s.length < quer && alvos.length; k++) {
    const a = casas.length ? casas[k % casas.length] : alvos[(k + 1) % alvos.length], b = alvos[k % alvos.length]; if (a === b) continue;
    const de = porta(a, 1), para = porta(b, 1); if (!de || !para) continue;
    const t = { id: `t${k + 1}`, de, para }, q = testarTrajeto(t, m, mapa); if (!q.chega || q.metros < 8) continue;
    (q.foraDaFaixa ? reserva : s).push(t);
  }
  return [...s, ...reserva].slice(0, quer);
}
export const exportar = (b: Bairro): string => escreverMapa(b.mapa);
/** Quem está onde, num arquivo à parte: o formato do mapa não tem esse campo e hoje nenhum programa do projeto lê isto. */
export function exportarPopulacao(b: Bairro): string {
  const lugares = b.lotes.map((l, i) => ({ item: l.item, nome: l.nome, tipo: l.tipo, pessoas: b.populacao.porLote[i], lotacao: l.lotacao })), pessoas = b.populacao.pessoas.map((p) => JSON.stringify({ x: arredondar(p.x), z: arredondar(p.z), onde: p.onde, ...(p.lote >= 0 ? { item: b.lotes[p.lote].item } : {}), ...(p.uso ? { uso: p.uso } : {}) }));
  return `{\n  "formato": "bapo-populacao-estimada-1",\n  "aviso": "Estimativa do gerador. Ainda não é lida pelo editor nem pelo jogo.",\n  "codigo": ${JSON.stringify(b.codigo)},\n  "mapa": ${JSON.stringify(b.mapa.nome)},\n  "total": ${pessoas.length},\n  "porOnde": ${JSON.stringify(b.populacao.porOnde)},\n  "lugares": [\n    ${lugares.map((l) => JSON.stringify(l)).join(',\n    ')}\n  ],\n  "pessoas": [\n    ${pessoas.join(',\n    ')}\n  ]\n}\n`;
}
