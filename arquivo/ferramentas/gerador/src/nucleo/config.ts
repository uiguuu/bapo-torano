import { limpar } from '../editor-v1/modelo/leitor.ts';
import type { Acervo } from './acervo.ts';

export const DENSIDADES = ['baixa', 'media', 'alta'] as const;
export const TRACADOS = ['xadrez', 'avenida', 'desencontrado', 'vila', 'matriz'] as const;
export const COMERCIOS = ['pouco', 'meio', 'muito'] as const;
export type Densidade = (typeof DENSIDADES)[number];
export type Tracado = (typeof TRACADOS)[number];
export type Comercio = (typeof COMERCIOS)[number];

export interface Config {
  semente: string; largura: number; profundidade: number;
  tracado: Tracado; densidade: Densidade; comercio: Comercio; populacao: number;
  /** Ids dos tipos de comércio aceitos. null quer dizer todos os que a biblioteca tiver. */
  tipos: readonly string[] | null;
}
export const NOMES = {
  tracado: { xadrez: 'Xadrez', avenida: 'Avenida larga', desencontrado: 'Desencontrado', vila: 'Vila com becos', matriz: 'Praça da matriz' },
  densidade: { baixa: 'Espalhado', media: 'Normal', alta: 'Apertado' },
  comercio: { pouco: 'Mais casas', meio: 'Misturado', muito: 'Mais comércio' },
} as const;
export const FAIXAS = { largura: [40, 200], profundidade: [40, 200], populacao: [10, 1000] } as const;
/** Menor terreno em que cada traçado ainda cabe com quadras utilizáveis. */
export const MINIMO: Record<Tracado, readonly [number, number]> = { xadrez: [40, 40], avenida: [48, 48], desencontrado: [40, 40], vila: [48, 40], matriz: [76, 68] };
export const PADRAO: Config = { semente: 'TORRESMO', largura: 104, profundidade: 80, tracado: 'xadrez', densidade: 'media', comercio: 'meio', populacao: 160, tipos: null };

/** Letras e números sem acento, até 12. É o que aparece no código do mapa. */
export const limparSemente = (t: string): string => t.normalize('NFD').replace(/[^0-9a-z]/gi, '').toUpperCase().slice(0, 12);

export interface Exame { erros: string[]; avisos: string[] }
/** O que impede de gerar, com a saída sugerida, e o que só merece atenção. */
export function examinar(c: Config, acervo: Acervo): Exame {
  const erros: string[] = [], avisos: string[] = [];
  if (!c.semente || c.semente !== limparSemente(c.semente)) erros.push('A semente precisa ter de 1 a 12 letras ou números, sem acento nem espaço.');
  const medida = (nome: string, v: number, [a, b]: readonly [number, number], un: string): boolean => {
    if (Number.isInteger(v) && v >= a && v <= b) return true;
    erros.push(`${nome} precisa ser um número inteiro de ${a} a ${b}${un}.`); return false;
  };
  const okL = medida('A largura', c.largura, FAIXAS.largura, ' m'), okP = medida('A profundidade', c.profundidade, FAIXAS.profundidade, ' m');
  medida('A população', c.populacao, FAIXAS.populacao, ' pessoas');
  if (!TRACADOS.includes(c.tracado) || !DENSIDADES.includes(c.densidade) || !COMERCIOS.includes(c.comercio)) { erros.push('Traçado, ocupação ou mistura desconhecidos.'); return { erros, avisos }; }
  if (okL && okP) {
    const [l, p] = MINIMO[c.tracado];
    if (c.largura < l || c.profundidade < p) erros.push(`O traçado “${NOMES.tracado[c.tracado]}” precisa de um terreno de pelo menos ${l} × ${p} m. Aumente o terreno ou escolha “Xadrez”, que cabe a partir de 40 × 40 m.`);
    if (c.populacao > c.largura * c.profundidade / 6) erros.push(`${c.populacao} pessoas não cabem num terreno de ${c.largura} × ${c.profundidade} m. Aí cabem no máximo ${Math.floor(c.largura * c.profundidade / 6)}, já bem apertadas.`);
  }
  const usaveis = new Set(acervo.comercios.map((t) => t.id));
  if (c.tipos) {
    if (!c.tipos.length) avisos.push('Nenhum tipo de comércio escolhido. O bairro sai só com casas e praças.');
    const fora = c.tipos.filter((t) => !usaveis.has(t));
    if (fora.length) avisos.push(`A biblioteca aberta não tem: ${fora.map(limpar).join(', ')}.`);
  } else if (!usaveis.size) avisos.push('A biblioteca aberta não tem comércio que dê para usar. O bairro sai só com casas e praças.');
  return { erros, avisos };
}

// Código do mapa: G1-SEMENTE-104x80-xmm-160-T-ABCDE
// G1 é a versão do gerador; xmm são traçado, ocupação e mistura; T são todos os tipos, ou uma máscara; o fim identifica a biblioteca.
export const VERSAO = 'G1';
const L_TRACADO: Record<Tracado, string> = { xadrez: 'x', avenida: 'a', desencontrado: 'd', vila: 'v', matriz: 'p' };
const L_DENS: Record<Densidade, string> = { baixa: 'b', media: 'm', alta: 'a' };
const L_COM: Record<Comercio, string> = { pouco: 'c', meio: 'm', muito: 'l' };
const volta = <T extends string>(m: Record<T, string>, letra: string): T | undefined => (Object.keys(m) as T[]).find((k) => m[k] === letra.toLowerCase());

export function codigoDe(c: Config, acervo: Acervo): string {
  const ids = acervo.comercios.map((t) => t.id);
  let tipos = 'T';
  if (c.tipos) {
    const tem = new Set(c.tipos);
    if (!ids.every((i) => tem.has(i))) { let n = 0n; ids.forEach((i, k) => { if (tem.has(i)) n |= 1n << BigInt(k); }); tipos = `S${n.toString(16).toUpperCase()}`; }
  }
  return `${VERSAO}-${c.semente}-${c.largura}x${c.profundidade}-${L_TRACADO[c.tracado]}${L_DENS[c.densidade]}${L_COM[c.comercio]}-${c.populacao}-${tipos}-${acervo.marca}`;
}
export interface Lido { config: Config; aviso: string | null }
/** Lê um código colado. Lança erro em português se ele não servir. */
export function lerCodigo(texto: string, acervo: Acervo): Lido {
  const p = texto.trim().replace(/^.*#/, '').split('-');
  if (/^G\d+$/i.test(p[0] ?? '') && p[0].toUpperCase() !== VERSAO) throw new Error(`Este código é de outra versão do gerador (${p[0].toUpperCase()}). Esta só refaz códigos ${VERSAO}.`);
  const m = p.length === 7 && p[0].toUpperCase() === VERSAO ? /^(\d{1,3})x(\d{1,3})$/i.exec(p[2]) : null;
  const t = m && volta(L_TRACADO, p[3][0] ?? ''), d = m && volta(L_DENS, p[3][1] ?? ''), c = m && volta(L_COM, p[3][2] ?? '');
  if (!m || !t || !d || !c || p[3].length !== 3 || !/^[0-9A-Z]{1,12}$/i.test(p[1]) || !/^\d{1,4}$/.test(p[4]) || !/^(T|S[0-9A-F]{1,100})$/i.test(p[5])) throw new Error('Este código não está completo ou tem alguma letra trocada. Ele se parece com G1-TORRESMO-104x80-xmm-160-T-ABCDE.');
  let tipos: string[] | null = null;
  if (p[5].toUpperCase() !== 'T') { const n = BigInt(`0x${p[5].slice(1)}`); tipos = acervo.comercios.filter((_, k) => (n >> BigInt(k)) & 1n).map((q) => q.id); }
  const config: Config = { semente: p[1].toUpperCase(), largura: +m[1], profundidade: +m[2], tracado: t, densidade: d, comercio: c, populacao: +p[4], tipos };
  return { config, aviso: p[6].toUpperCase() === acervo.marca ? null : 'O código foi feito com outra biblioteca de módulos. As ruas saem iguais, mas os comércios podem mudar.' };
}
