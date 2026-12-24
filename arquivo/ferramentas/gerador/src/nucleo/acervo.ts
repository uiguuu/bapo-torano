import { girar, invasao, ladoDaPorta, LADOS, pegada } from '../editor-v1/modelo/geometria.ts';
import { LIMITES, PEDESTRE } from '../editor-v1/modelo/limites.ts';
import { lerBiblioteca } from '../editor-v1/modelo/modulos.ts';
import type { Giro, Item, Lado, Mapa, Modulo } from '../editor-v1/modelo/tipos.ts';
import { entradas } from '../editor-v1/analise/avisos.ts';
import { Malha } from '../editor-v1/analise/malha.ts';
import { resumo } from './acaso.ts';

/** Um lugar que o gerador sabe pôr na rua. Medidas já com a fachada principal virada para +Z. */
export interface Lugar {
  id: string; nome: string; categoria: string; moradia: boolean;
  /** simples: edifício comum do editor, mobiliado pelo gerador. */
  simples?: 'boteco' | 'venda';
  modulo?: Modulo;
  /** Quanto girar para a entrada principal apontar para +Z. */
  giro: Giro;
  largura: number; profundidade: number;
  /** Espaço livre exigido em cada lado: porta lateral ou peça que passa da borda. */
  sobra: Record<Lado, number>;
  /** Portas de carro, pela posição na lista de portas do módulo. */
  deCarro: ReadonlySet<number>;
  /** Quantas pessoas cabem com um motivo para estar ali. */
  lotacao: number;
  /** Pontos de rotina que já vêm sem acesso no próprio módulo. O editor avisa, mas não é culpa do bairro. */
  semAcesso: ReadonlySet<number>;
}
export interface Acervo { modulos: readonly Modulo[]; comercios: readonly Lugar[]; moradias: readonly Lugar[]; recusados: string[]; marca: string; nome: string }

const CORREDOR = 1.5;
const meioAcima = (v: number): number => Math.ceil(v * 2 - 1e-6) / 2;
const SIMPLES: readonly Lugar[] = [
  { id: '+boteco', nome: 'Boteco simples', simples: 'boteco', lotacao: 10 },
  { id: '+venda', nome: 'Mercearia simples', simples: 'venda', lotacao: 6 },
].map((s) => ({ ...s, categoria: 'Portinha', moradia: false, giro: 0, largura: 7, profundidade: 7, sobra: { frente: 0, fundo: 0, esquerda: 0, direita: 0 }, deCarro: new Set<number>(), semAcesso: new Set<number>() }) as Lugar);

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 40) : '');

/** Examina um módulo sozinho, com uma calçada na frente. Devolve o lugar pronto ou o motivo de não servir. */
function examinar(m: Modulo, cru: Record<string, unknown>): Lugar | string {
  if (!m.portas.length) return `“${m.nome}” não tem porta, então o gerador não tem como virar a frente dele para a rua.`;
  const conta: Record<Lado, number> = { frente: 0, direita: 0, fundo: 0, esquerda: 0 };
  m.portas.forEach((p) => conta[ladoDaPorta(m, p)]++);
  const principal = LADOS.reduce((a, b) => (conta[b] > conta[a] ? b : a)), giro = ({ frente: 0, direita: 3, fundo: 2, esquerda: 1 } as const)[principal];
  const vira = giro % 2 === 1, largura = vira ? m.profundidade : m.largura, profundidade = vira ? m.largura : m.profundidade;
  const sobra: Record<Lado, number> = { frente: 0, direita: 0, fundo: 0, esquerda: 0 };
  // Caixas que passam da borda do piso pedem espaço, se estiverem na altura do corpo.
  let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  for (const p of m.pecas) {
    if (p.y - p.altura / 2 > PEDESTRE.altura && !p.solido) continue;
    const [x, z] = girar(p.x, p.z, giro), w = (vira ? p.profundidade : p.largura) / 2, d = (vira ? p.largura : p.profundidade) / 2;
    x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); z0 = Math.min(z0, z - d); z1 = Math.max(z1, z + d);
  }
  const passa = (v: number, borda: number) => (v > borda + 0.02 ? meioAcima(v - borda) : 0);
  sobra.direita = passa(x1, largura / 2); sobra.esquerda = passa(-x0, largura / 2); sobra.frente = passa(z1, profundidade / 2); sobra.fundo = passa(-z0, profundidade / 2);
  const ordem: Lado[] = ['frente', 'direita', 'fundo', 'esquerda'];
  for (const l of LADOS) if (conta[l] && l !== principal) { const real = ordem[(ordem.indexOf(l) - ordem.indexOf(principal) + 4) % 4]; sobra[real] = Math.max(sobra[real], CORREDOR); if (real === 'fundo') sobra.direita = Math.max(sobra.direita, CORREDOR); }
  const portasCruas = Array.isArray(cru.portas) ? (cru.portas as Record<string, unknown>[]) : [];
  const deCarro = new Set(m.portas.flatMap((p, k) => { const t = portasCruas[k]?.tipo; return t === 'veiculo' || (typeof t !== 'string' && p.largura >= 3.2) ? [k] : []; }));
  const categoria = texto(cru.categoria) || 'Outros', moradia = /morad|resid|casa|habita/i.test(categoria);
  const lotacao = m.pontos.length || Math.max(2, Math.floor((m.largura * m.profundidade) / 12));
  const l: Lugar = { id: m.id, nome: m.nome, categoria, moradia, modulo: m, giro, largura, profundidade, sobra, deCarro, lotacao, semAcesso: new Set() };
  if (m.largura < 2 || m.profundidade < 2) return `“${m.nome}” é pequeno demais para ser um lugar (${m.largura} × ${m.profundidade} m).`;
  if (larguraDoLote(l) > 60 || fundoDoLote(l) > 40) return `“${m.nome}” é grande demais para uma quadra (${m.largura} × ${m.profundidade} m).`;
  const prova = provar(l);
  return typeof prova === 'string' ? `“${m.nome}” ficou de fora: ${prova}` : { ...l, semAcesso: prova, lotacao: Math.max(1, lotacao - prova.size) };
}
export const larguraDoLote = (l: Lugar): number => meioAcima(l.largura + l.sobra.esquerda + l.sobra.direita);
export const fundoDoLote = (l: Lugar): number => meioAcima(l.profundidade + l.sobra.frente + l.sobra.fundo);

/** O editor numera os avisos de ponto como e:<peça>:ponto<n>. Devolve n, ou -1 se for outro aviso. */
export const pontoDoAviso = (id: string): number => { const m = /:ponto(\d+)$/.exec(id); return m ? +m[1] : -1; };

/** O módulo funciona sozinho num terreno vazio? Se nem assim se entra nele, não adianta pôr no bairro. */
function provar(l: Lugar): string | ReadonlySet<number> {
  const m = l.modulo!, lado = Math.ceil(Math.max(m.largura, m.profundidade) + 10), z = l.profundidade / 2 + l.sobra.frente;
  const itens: Item[] = [{ id: 'm', tipo: 'modulo', modulo: m.id, x: 0, z: 0, giro: l.giro }, { id: 'k', tipo: 'calcada', x: 0, z: z + 1.5, largura: lado, profundidade: 3, piso: 'cimento' }];
  const mapa: Mapa = { nome: '', terreno: { largura: lado * 1, profundidade: lado * 1, piso: 'grama' }, itens, modulos: [m], trajetos: [] };
  if (invasao(pegada(itens[0], mapa), pegada(itens[1], mapa))[1] > 0.02) return 'a frente dele não fica livre.';
  const tudo = entradas(mapa, new Malha(mapa)), ruim = tudo.find((a) => a.nivel === 'problema');
  return ruim ? ruim.texto.replace(/ de “[^”]*”/, '') : new Set(tudo.map((a) => pontoDoAviso(a.id)));
}

/** Monta o acervo a partir de um ou mais arquivos bapo-modulos-1. Num id repetido, vale o último. */
export function montarAcervo(arquivos: readonly unknown[], nome: string): Acervo {
  const porId = new Map<string, { m: Modulo; cru: Record<string, unknown> }>(), recusados: string[] = [];
  for (const a of arquivos) {
    const lido = lerBiblioteca(a), crus = (a as { modulos: Record<string, unknown>[] }).modulos;
    recusados.push(...lido.recusados.map((r) => `Módulo com defeito: ${r}.`));
    for (const m of lido.modulos) porId.set(m.id, { m, cru: crus.find((c) => typeof c?.id === 'string' && c.id.trim() === m.id) ?? {} });
  }
  const lugares: Lugar[] = [], modulos: Modulo[] = [];
  let caixas = 0, tamanho = 0;
  for (const { m, cru } of [...porId.values()].sort((a, b) => (a.m.id < b.m.id ? -1 : 1))) {
    const l = examinar(m, cru);
    if (typeof l === 'string') { recusados.push(l); continue; }
    const peso = JSON.stringify(m).length;
    // O mapa leva os módulos dentro, então a soma precisa caber num arquivo que o editor aceite.
    if (caixas + m.pecas.length > LIMITES.pecasNoTotal || tamanho + peso > LIMITES.arquivo - 1_000_000 || lugares.length >= LIMITES.modulos) { recusados.push(`“${m.nome}” ficou de fora: com ele o mapa passaria do que o editor aceita num arquivo.`); continue; }
    caixas += m.pecas.length; tamanho += peso; lugares.push(l); modulos.push(m);
  }
  return { modulos, comercios: [...SIMPLES, ...lugares.filter((l) => !l.moradia)], moradias: lugares.filter((l) => l.moradia), recusados, marca: resumo(JSON.stringify(modulos) + lugares.map((l) => l.categoria + [...l.deCarro].join()).join()), nome };
}
