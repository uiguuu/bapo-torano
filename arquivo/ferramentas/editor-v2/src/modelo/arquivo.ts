import { citar, Leitor, type Cru } from './leitor.ts';
import { lerItem, lerRelevo } from './leituraDeItens.ts';
import { LIMITES } from './limites.ts';
import { FORMATO_MODULOS, lerBiblioteca, lerModulo, moduloNoArquivo, type LeituraDeModulos } from './modulos.ts';
import type { Item, Mapa, Modulo, PontoNoAndar, Terreno, Trajeto } from './tipos.ts';
import { extensoes } from './versoes.ts';

/** O primeiro é o da V1. O segundo tem tudo dele e mais relevo, andares, ligações, curvas, janelas e marcas. */
export const FORMATO_MAPA = 'bapo-mapa-1', FORMATO_MAPA_2 = 'bapo-mapa-2';

/** Arquivo recusado. problemas diz onde e por quê, uma linha para cada. */
export class ArquivoRecusado extends Error {
  problemas: string[];
  constructor(mensagem: string, problemas: string[] = []) { super(mensagem); this.problemas = problemas; }
}
function lerPonto(o: Cru, campo: string, onde: string, l: Leitor, v2: boolean): PontoNoAndar {
  const aqui = `${onde}.${campo}`, p = l.objeto(o[campo], aqui); if (!p) return { x: 0, z: 0 };
  const andar = v2 ? l.inteiro(p, 'andar', aqui, LIMITES.andar, 0) : 0; return { x: l.numero(p, 'x', aqui, LIMITES.coordenada), z: l.numero(p, 'z', aqui, LIMITES.coordenada), ...(andar && { andar }) };
}

/** Confere e monta um mapa a partir do que veio do arquivo. Ou entra inteiro, ou é recusado inteiro. */
export function lerMapa(v: unknown): Mapa {
  const l = new Leitor(), o = l.objeto(v, 'arquivo');
  if (!o) throw new ArquivoRecusado('Este arquivo não é um mapa do Bapo Torano.');
  if (o.formato !== FORMATO_MAPA && o.formato !== FORMATO_MAPA_2) {
    if (typeof o.formato === 'string' && /^bapo-mapa-\d+$/.test(o.formato)) throw new ArquivoRecusado(`Este mapa foi salvo no formato ${citar(o.formato)}. Este editor só abre “${FORMATO_MAPA}” e “${FORMATO_MAPA_2}”.`);
    throw new ArquivoRecusado(`Este arquivo não é um mapa do Bapo Torano. O campo “formato” precisa ser “${FORMATO_MAPA}” ou “${FORMATO_MAPA_2}”.`);
  }
  const v2 = o.formato === FORMATO_MAPA_2, nome = l.texto(o, 'nome', '', LIMITES.texto, true, '');
  const t = l.objeto(o.terreno, 'terreno') ?? {};
  const terreno: Terreno = { largura: l.numero(t, 'largura', 'terreno', LIMITES.terreno), profundidade: l.numero(t, 'profundidade', 'terreno', LIMITES.terreno), piso: l.escolha(t, 'piso', 'terreno', ['grama', 'terra', 'cimento'] as const, 'grama') };
  if (v2 && t.relevo !== undefined) { const r = lerRelevo(t.relevo, l); if (r) terreno.relevo = r; }
  const modulos = l.lista(o, 'modulos', '', LIMITES.modulos, true).map((m, i) => lerModulo(m, `modulos[${i}]`, l)).filter((m): m is Modulo => m !== null);
  const itens = l.lista(o, 'itens', '', LIMITES.itens).map((c, i) => lerItem(c, `itens[${i}]`, l, v2)).filter((i): i is Item => i !== null);
  const trajetos = l.lista(o, 'trajetos', '', LIMITES.trajetos, true).map((c, i): Trajeto | null => {
    const onde = `trajetos[${i}]`, q = l.objeto(c, onde);
    return q && { id: l.texto(q, 'id', onde, LIMITES.id), de: lerPonto(q, 'de', onde, l, v2), para: lerPonto(q, 'para', onde, l, v2) };
  }).filter((q): q is Trajeto => q !== null);

  if (!l.problemas.length) {
    const ids = new Set<string>(), mods = new Set<string>();
    if (modulos.reduce((n, m) => n + m.pecas.length, 0) > LIMITES.pecasNoTotal) l.falha('modulos', `passaram do limite de ${LIMITES.pecasNoTotal} caixas`);
    modulos.forEach((m, i) => { if (mods.has(m.id)) l.falha(`modulos[${i}].id`, `${citar(m.id)} está repetido`); mods.add(m.id); });
    [...itens.map((q, i) => [q.id, `itens[${i}].id`]), ...trajetos.map((q, i) => [q.id, `trajetos[${i}].id`])].forEach(([id, onde]) => { if (ids.has(id)) l.falha(onde, `${citar(id)} está repetido`); ids.add(id); });
    itens.forEach((q, i) => { if (q.tipo === 'modulo' && !mods.has(q.modulo)) l.falha(`itens[${i}].modulo`, `usa ${citar(q.modulo)}, que não veio na lista de módulos do arquivo`); });
  }
  if (l.problemas.length) throw new ArquivoRecusado('O mapa tem dados que este editor não aceita. Nada foi aberto.', l.problemas);
  return { nome, terreno, itens, modulos, trajetos };
}

/** Mesmos dados, mesma ordem de campos: abrir e exportar de novo dá um arquivo idêntico. */
const emOrdem = (o: object, campos: readonly string[]): Cru => Object.fromEntries(campos.filter((c) => c in o && (o as Cru)[c] !== undefined).map((c) => [c, (o as Cru)[c]]));
const CAMPOS = ['id', 'tipo', 'movel', 'modulo', 'forma', 'classe', 'nome', 'x', 'z', 'giro', 'andar', 'ate', 'cota', 'largura', 'profundidade', 'altura', 'patamar', 'andares', 'calcada', 'raio', 'piso', 'bracos', 'faixas', 'pontos', 'cor', 'corPiso', 'telhado', 'portas', 'janelas', 'quebras'], VAO = ['andar', 'lado', 'posicao', 'largura', 'altura', 'peitoril', 'quebra'];

/** Texto do arquivo. Por padrão leva só os módulos que o mapa usa. Um mapa sem nada da V2 sai em bapo-mapa-1, igual ao que a V1 escreveria. */
export function escreverMapa(mapa: Mapa, todosOsModulos = false): string {
  const usados = new Set(mapa.itens.map((i) => (i.tipo === 'modulo' ? i.modulo : ''))), modulos = todosOsModulos ? mapa.modulos : mapa.modulos.filter((m) => usados.has(m.id));
  const vaos = (l?: readonly object[]) => l?.map((p) => emOrdem(p, VAO));
  const itens = mapa.itens.map((i) => emOrdem(i.tipo === 'edificio' ? { ...i, portas: vaos(i.portas), janelas: vaos(i.janelas), quebras: vaos(i.quebras) } : i, CAMPOS));
  // Uma peça por linha: dá para ler e comparar versões sem virar um arquivo gigante.
  const linhas = (l: readonly unknown[], recuo = '    ') => (l.length ? `[\n${l.map((x) => `${recuo}${JSON.stringify(x)}`).join(',\n')}\n${recuo.slice(2)}]` : '[]');
  const { relevo } = mapa.terreno, plano = JSON.stringify(emOrdem(mapa.terreno, ['largura', 'profundidade', 'piso']));
  const terreno = relevo ? `${plano.slice(0, -1)},"relevo":{"colunas":${relevo.colunas},"linhas":${relevo.linhas},"alturas":${linhas(relevo.alturas)}}}` : plano;
  return `{\n  "formato": ${JSON.stringify(extensoes(mapa).length ? FORMATO_MAPA_2 : FORMATO_MAPA)},\n  "nome": ${JSON.stringify(mapa.nome)},\n  "terreno": ${terreno},\n  "itens": ${linhas(itens)},\n  "trajetos": ${linhas(mapa.trajetos)},\n  "modulos": ${linhas(modulos.map(moduloNoArquivo))}\n}\n`;
}

/** Campos que vieram no arquivo e não têm lugar no editor, com o nome do primeiro lugar de cada um. */
export function camposDeFora(cru: unknown, lido: unknown): string[] {
  const achados = new Map<string, number>();
  const andar = (a: unknown, b: unknown, onde: string): void => {
    if (Array.isArray(a)) { if (Array.isArray(b) && a.length === b.length) a.forEach((x, i) => andar(x, b[i], onde)); return; }
    if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return;
    for (const k of Object.keys(a)) { if (k === 'formato') continue; if (!Object.hasOwn(b, k)) { const vazio = (a as Cru)[k] === 0 && ['andar', 'giro'].includes(k); if (!vazio) achados.set(`${onde}${k}`, (achados.get(`${onde}${k}`) ?? 0) + 1); } else andar((a as Cru)[k], (b as Cru)[k], `${onde}${k}.`); }
  };
  andar(cru, lido, ''); return [...achados].map(([k, n]) => (n > 1 ? `${k} (${n} vezes)` : k)).map((k) => (k.length > 80 ? `${k.slice(0, 80)}…` : k));
}

export type Conteudo = { tipo: 'mapa'; mapa: Mapa; deFora: string[] } | ({ tipo: 'modulos'; deFora: string[] } & LeituraDeModulos);
/** Porta de entrada de qualquer arquivo: descobre o que é e confere tudo antes de devolver. */
export function lerTexto(texto: string): Conteudo {
  if (texto.length > LIMITES.arquivo) throw new ArquivoRecusado(`O arquivo passa do limite de ${Math.round(LIMITES.arquivo / 1e6)} MB.`);
  let v: unknown;
  try { v = JSON.parse(texto.replace(/^\ufeff/, '')); } catch { throw new ArquivoRecusado('O arquivo não é um JSON válido. Ele pode estar cortado ou ter sido editado à mão.'); }
  const formato = typeof v === 'object' && v !== null ? (v as Cru).formato : undefined;
  if (formato === FORMATO_MODULOS) { try { const b = lerBiblioteca(v), porId = new Map(b.modulos.map((m) => [m.id, m])), crus = ((v as Cru).modulos as Cru[]).filter((m) => porId.has(m?.id as string)); return { tipo: 'modulos', ...b, deFora: camposDeFora({ m: crus }, { m: crus.map((m) => moduloNoArquivo(porId.get(m.id as string)!)) }).map((k) => k.slice(2)) }; } catch (e) { throw new ArquivoRecusado((e as Error).message); } }
  if (typeof formato !== 'string' || !formato.startsWith('bapo-')) throw new ArquivoRecusado(`Este arquivo não é um mapa nem uma biblioteca de módulos do Bapo Torano. O campo “formato” deveria ser “${FORMATO_MAPA}”, “${FORMATO_MAPA_2}” ou “${FORMATO_MODULOS}”.`);
  const mapa = lerMapa(v); return { tipo: 'mapa', mapa, deFora: camposDeFora(v, { ...mapa, modulos: mapa.modulos.map(moduloNoArquivo) }) };
}
