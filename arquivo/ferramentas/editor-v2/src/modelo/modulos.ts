import { citar, Leitor } from './leitor.ts';
import { LIMITES } from './limites.ts';
import type { Extras, Modulo, Peca, PontoDeModulo, PortaDeModulo } from './tipos.ts';

export const FORMATO_MODULOS = 'bapo-modulos-1';
const POS = [-200, 200] as const, TAM = [0.001, 200] as const;

/** O que veio a mais num objeto do arquivo. Grande demais fica de fora, e quem abre é avisado. */
function extrasDe(o: Record<string, unknown>, sabidos: readonly string[]): { extras?: Extras } {
  const e = Object.fromEntries(Object.entries(o).filter(([k]) => !sabidos.includes(k) && k !== '__proto__' && k !== 'extras')); return Object.keys(e).length && JSON.stringify(e).length <= 4000 ? { extras: e } : {};
}
const solto = <T extends { extras?: Extras }>({ extras, ...o }: T): object => ({ ...o, ...extras });
/** O módulo do jeito que vai para o arquivo, com os campos a mais de volta ao lugar. */
export const moduloNoArquivo = (m: Modulo): object => { const { pecas, portas, pontos, extras, ...o } = m; return { ...o, ...extras, pecas: pecas.map(solto), portas: portas.map(solto), pontos: pontos.map(solto) }; };

/** Um módulo do arquivo. Devolve null se algo estiver errado; os motivos ficam no leitor. */
export function lerModulo(v: unknown, onde: string, l: Leitor): Modulo | null {
  const antes = l.problemas.length, o = l.objeto(v, onde);
  if (!o) return null;
  const id = l.texto(o, 'id', onde, LIMITES.id), nome = l.texto(o, 'nome', onde, LIMITES.id);
  const largura = l.numero(o, 'largura', onde, LIMITES.modulo), profundidade = l.numero(o, 'profundidade', onde, LIMITES.modulo);
  const pecas = l.lista(o, 'pecas', onde, LIMITES.pecas).map((c, i): Peca | null => {
    const aqui = `${onde}.pecas[${i}]`, p = l.objeto(c, aqui);
    return p && {
      tipo: l.escolha(p, 'tipo', aqui, ['caixa'] as const),
      x: l.numero(p, 'x', aqui, POS), y: l.numero(p, 'y', aqui, POS), z: l.numero(p, 'z', aqui, POS),
      largura: l.numero(p, 'largura', aqui, TAM), altura: l.numero(p, 'altura', aqui, TAM), profundidade: l.numero(p, 'profundidade', aqui, TAM),
      cor: l.cor(p, 'cor', aqui), solido: l.logico(p, 'solido', aqui), ...extrasDe(p, ['tipo', 'x', 'y', 'z', 'largura', 'altura', 'profundidade', 'cor', 'solido']),
    };
  });
  const portas = l.lista(o, 'portas', onde, LIMITES.portasDeModulo).map((c, i): PortaDeModulo | null => {
    const aqui = `${onde}.portas[${i}]`, p = l.objeto(c, aqui);
    return p && { x: l.numero(p, 'x', aqui, POS), z: l.numero(p, 'z', aqui, POS), largura: l.numero(p, 'largura', aqui, [0.1, 100]), ...extrasDe(p, ['x', 'z', 'largura']) };
  });
  const pontos = l.lista(o, 'pontos', onde, LIMITES.pontos).map((c, i): PontoDeModulo | null => {
    const aqui = `${onde}.pontos[${i}]`, p = l.objeto(c, aqui);
    return p && { x: l.numero(p, 'x', aqui, POS), z: l.numero(p, 'z', aqui, POS), uso: l.texto(p, 'uso', aqui, LIMITES.id), ...extrasDe(p, ['x', 'z', 'uso']) };
  });
  if (l.problemas.length > antes) return null;
  return { id, nome, largura, profundidade, pecas: pecas as Peca[], portas: portas as PortaDeModulo[], pontos: pontos as PontoDeModulo[], ...extrasDe(o, ['id', 'nome', 'largura', 'profundidade', 'pecas', 'portas', 'pontos']) };
}

export interface LeituraDeModulos { modulos: Modulo[]; recusados: string[] }
/** Lê a biblioteca inteira. Um módulo com defeito fica de fora, com o motivo; os bons entram. Só lança erro se o arquivo não for uma biblioteca. */
export function lerBiblioteca(v: unknown): LeituraDeModulos {
  const l = new Leitor(), o = l.objeto(v, 'arquivo');
  if (!o || o.formato !== FORMATO_MODULOS) throw new Error(`Este arquivo não é uma biblioteca de módulos. O campo “formato” precisa ser “${FORMATO_MODULOS}”.`);
  const lista = l.lista(o, 'modulos', '', LIMITES.modulos);
  if (l.problemas.length) throw new Error(`A biblioteca não pôde ser lida. ${l.problemas[0]}.`);
  const modulos: Modulo[] = [], recusados: string[] = [], vistos = new Set<string>();
  let total = 0;
  lista.forEach((c, i) => {
    const q = new Leitor(), m = lerModulo(c, `modulos[${i}]`, q);
    if (!m) { recusados.push(q.problemas.length > 1 ? `${q.problemas[0]} (e mais ${q.problemas.length - 1})` : q.problemas[0]); return; }
    if (vistos.has(m.id)) { recusados.push(`modulos[${i}]: o id ${citar(m.id)} já apareceu antes neste arquivo`); return; }
    if (total + m.pecas.length > LIMITES.pecasNoTotal) { recusados.push(`modulos[${i}]: passou do limite de ${LIMITES.pecasNoTotal} caixas por arquivo`); return; }
    total += m.pecas.length; vistos.add(m.id); modulos.push(m);
  });
  return { modulos, recusados };
}

/** Põe módulos novos na lista e troca os de mesmo id. Quem não mudou continua sendo o mesmo objeto. */
export function juntarModulos(atuais: readonly Modulo[], novos: readonly Modulo[]): { modulos: Modulo[]; novos: number; trocados: string[] } {
  const saida = [...atuais], trocados: string[] = [];
  let quantos = 0;
  for (const m of novos) {
    const i = saida.findIndex((a) => a.id === m.id);
    if (i < 0) { saida.push(m); quantos++; } else if (JSON.stringify(saida[i]) !== JSON.stringify(m)) { saida[i] = m; trocados.push(m.id); }
  }
  return { modulos: saida, novos: quantos, trocados };
}
