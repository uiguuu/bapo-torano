import { pecaDe } from '../pecas/catalogo.ts';
import { ENCAIXES, type Encaixe } from '../pecas/tipos.ts';

/** O arquivo de visual. Tudo que entra passa por aqui, seja de arquivo, texto colado ou do que ficou guardado no navegador. */
export const FORMATO = 'bapinho-visual', FORMATO_COLECAO = 'bapinho-visuais', VERSAO = 1;
export const LIMITES = { bytes: 262_144, nome: 28, colecao: 200 } as const;

export interface Vestida { id: string; cores: string[] }
export interface Visual { nome: string; pecas: Partial<Record<Encaixe, Vestida>> }
export interface Lido { visuais: Visual[]; avisos: string[]; /** Veio de um arquivo com vários visuais. */ colecao: boolean }

export const original = (): Visual => ({ nome: '', pecas: {} });
export const copiar = (v: Visual): Visual => ({ nome: v.nome, pecas: Object.fromEntries(Object.entries(v.pecas).map(([e, p]) => [e, { id: p.id, cores: [...p.cores] }])) });
export const iguais = (a: Visual, b: Visual) => chaveDe(a) === chaveDe(b);
/** Identifica o visual sem o nome. Serve para não guardar o mesmo favorito duas vezes. */
export const chaveDe = (v: Visual) => ENCAIXES.filter((e) => v.pecas[e]).map((e) => `${v.pecas[e]!.id}:${v.pecas[e]!.cores.join(',')}`).join('|');
export const vestir = (id: string, cores: string[] = []): Vestida => ({ id, cores: pecaDe(id)!.cores.map((c, i) => cores[i] ?? c.valor) });

export function exportar(v: Visual): string { return JSON.stringify({ formato: FORMATO, versao: VERSAO, ...limpo(v) }, null, 2); }
export function exportarColecao(vs: Visual[]): string { return JSON.stringify({ formato: FORMATO_COLECAO, versao: VERSAO, visuais: vs.map(limpo) }, null, 2); }
const limpo = (v: Visual) => ({ nome: v.nome, pecas: Object.fromEntries(ENCAIXES.filter((e) => v.pecas[e]).map((e) => [e, { id: v.pecas[e]!.id, cores: v.pecas[e]!.cores }])) });

/** Erro com texto pronto para mostrar. Quando acontece, nada do arquivo é usado. */
export class ErroDeVisual extends Error {}
const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const tem = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

export function importar(texto: string): Lido {
  if (texto.length > LIMITES.bytes) throw new ErroDeVisual('O arquivo é grande demais para ser um visual.');
  let d: unknown; try { d = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { throw new ErroDeVisual('Isto não é um arquivo JSON válido.'); }
  if (!objeto(d) || (d.formato !== FORMATO && d.formato !== FORMATO_COLECAO)) throw new ErroDeVisual('Este JSON não é de um visual de Bapinho.');
  if (typeof d.versao !== 'number' || !Number.isInteger(d.versao) || d.versao < 1) throw new ErroDeVisual('O arquivo não diz uma versão válida do formato.');
  if (d.versao > VERSAO) throw new ErroDeVisual(`O arquivo é da versão ${d.versao} do formato. Este guarda-roupa lê até a ${VERSAO}.`);
  const avisos: string[] = [];
  if (d.formato === FORMATO) return { visuais: [lerVisual(d, avisos)], avisos, colecao: false };
  if (!Array.isArray(d.visuais) || d.visuais.length === 0) throw new ErroDeVisual('A coleção não tem nenhum visual.');
  if (d.visuais.length > LIMITES.colecao) throw new ErroDeVisual(`A coleção passa de ${LIMITES.colecao} visuais.`);
  return { visuais: d.visuais.map((v) => lerVisual(v, avisos)), avisos, colecao: true };
}

/** A estrutura precisa estar certa. Peça ou cor desconhecida não derruba o resto: vira aviso, e a peça fica de fora ou volta à cor de fábrica. */
function lerVisual(d: unknown, avisos: string[]): Visual {
  if (!objeto(d) || !objeto(d.pecas)) throw new ErroDeVisual('Falta a lista de peças do visual.');
  if (tem(d, 'nome') && typeof d.nome !== 'string') throw new ErroDeVisual('O nome do visual precisa ser um texto.');
  const v: Visual = { nome: arrumarNome((d.nome as string | undefined) ?? ''), pecas: {} };
  for (const k of Object.keys(d.pecas)) if (!(ENCAIXES as readonly string[]).includes(k)) avisos.push(`Encaixe desconhecido ignorado: ${curto(k)}.`);
  for (const e of ENCAIXES) {
    if (!tem(d.pecas, e) || d.pecas[e] === null) continue;
    const x = d.pecas[e]; if (!objeto(x) || typeof x.id !== 'string') throw new ErroDeVisual(`A peça de “${e}” está sem identificação.`);
    if (tem(x, 'cores') && !Array.isArray(x.cores)) throw new ErroDeVisual(`As cores de “${e}” precisam ser uma lista.`);
    const p = pecaDe(x.id); if (!p || p.encaixe !== e) { avisos.push(`Peça desconhecida ignorada: ${curto(x.id)}.`); continue; }
    const cores = (x.cores as unknown[] | undefined) ?? [];
    v.pecas[e] = { id: p.id, cores: p.cores.map((c, i) => { if (cores[i] === undefined) return c.valor; if (corValida(cores[i])) return cores[i].toLowerCase(); avisos.push(`Cor inválida em ${p.nome}: voltou a de fábrica.`); return c.valor; }) };
  }
  return v;
}
export const corValida = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
/** Tira caracteres de controle e espaços sobrando e corta no limite sem partir um emoji. */
export const arrumarNome = (n: string) => [...n.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, LIMITES.nome).join('');
const curto = (s: string) => { const l = arrumarNome(s); return l.length < s.length ? `${l}…` : l; };
