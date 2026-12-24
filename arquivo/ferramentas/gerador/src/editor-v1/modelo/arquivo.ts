import { itemDoCatalogo } from './catalogo.ts';
import { comprimento } from './geometria.ts';
import { citar, Leitor, type Cru } from './leitor.ts';
import { LIMITES, PAREDE } from './limites.ts';
import { FORMATO_MODULOS, lerBiblioteca, lerModulo, type LeituraDeModulos } from './modulos.ts';
import type { Edificio, Giro, Item, Mapa, Modulo, Ponto, Porta, Trajeto } from './tipos.ts';

export const FORMATO_MAPA = 'bapo-mapa-1';

/** Arquivo recusado. problemas diz onde e por quê, uma linha para cada. */
export class ArquivoRecusado extends Error {
  problemas: string[];
  constructor(mensagem: string, problemas: string[] = []) { super(mensagem); this.problemas = problemas; }
}

function lerItem(v: unknown, onde: string, l: Leitor): Item | null {
  const o = l.objeto(v, onde); if (!o) return null;
  const tipo = l.escolha(o, 'tipo', onde, ['rua', 'calcada', 'edificio', 'movel', 'modulo'] as const);
  const base = { id: l.texto(o, 'id', onde, LIMITES.id), x: l.numero(o, 'x', onde, LIMITES.coordenada), z: l.numero(o, 'z', onde, LIMITES.coordenada) };
  const giro = (): Giro => { const g = l.numero(o, 'giro', onde, [0, 3], 0); if (!Number.isInteger(g)) l.falha(`${onde}.giro`, 'deveria ser 0, 1, 2 ou 3'); return g as Giro; };
  const medida = (campo: string, faixa: readonly [number, number]) => l.numero(o, campo, onde, faixa);
  switch (tipo) {
    case 'rua': return { ...base, tipo, largura: medida('largura', LIMITES.area), profundidade: medida('profundidade', LIMITES.area), piso: l.escolha(o, 'piso', onde, ['asfalto', 'paralelepipedo', 'terra'] as const, 'asfalto') };
    case 'calcada': return { ...base, tipo, largura: medida('largura', LIMITES.area), profundidade: medida('profundidade', LIMITES.area), piso: l.escolha(o, 'piso', onde, ['ondas', 'cimento', 'praca'] as const, 'ondas') };
    case 'movel': {
      const movel = l.texto(o, 'movel', onde, LIMITES.id);
      if (movel && !itemDoCatalogo(movel)) l.falha(`${onde}.movel`, `${citar(movel)} não existe neste editor`);
      return { ...base, tipo, giro: giro(), movel };
    }
    case 'modulo': return { ...base, tipo, giro: giro(), modulo: l.texto(o, 'modulo', onde, LIMITES.id) };
    case 'edificio': {
      const e: Edificio = {
        ...base, tipo, giro: giro(), largura: medida('largura', LIMITES.edificio), profundidade: medida('profundidade', LIMITES.edificio), altura: medida('altura', LIMITES.alturaEdificio),
        nome: l.texto(o, 'nome', onde, LIMITES.texto, true, ''), cor: l.cor(o, 'cor', onde, '#f0c987'), corPiso: l.cor(o, 'corPiso', onde, '#e3ab84'), telhado: l.escolha(o, 'telhado', onde, ['telha', 'laje'] as const, 'telha'), portas: [],
      };
      const portas = l.lista(o, 'portas', onde, LIMITES.portasPorEdificio, true).map((c, i) => lerPorta(c, `${onde}.portas[${i}]`, e, l)).filter((p) => p !== null);
      return { ...e, portas };
    }
  }
}
function lerPorta(v: unknown, onde: string, e: Edificio, l: Leitor): Porta | null {
  const o = l.objeto(v, onde); if (!o) return null;
  const p: Porta = { lado: l.escolha(o, 'lado', onde, ['frente', 'direita', 'fundo', 'esquerda'] as const), posicao: l.numero(o, 'posicao', onde, [-100, 100]), largura: l.numero(o, 'largura', onde, LIMITES.porta) };
  if (Math.abs(p.posicao) + p.largura / 2 > comprimento(e, p.lado) / 2 - PAREDE + 0.001) l.falha(onde, 'não cabe na parede');
  return p;
}
function lerPonto(o: Cru, campo: string, onde: string, l: Leitor): Ponto {
  const p = l.objeto(o[campo], `${onde}.${campo}`);
  return p ? { x: l.numero(p, 'x', `${onde}.${campo}`, LIMITES.coordenada), z: l.numero(p, 'z', `${onde}.${campo}`, LIMITES.coordenada) } : { x: 0, z: 0 };
}

/** Confere e monta um mapa a partir do que veio do arquivo. Ou entra inteiro, ou é recusado inteiro. */
export function lerMapa(v: unknown): Mapa {
  const l = new Leitor(), o = l.objeto(v, 'arquivo');
  if (!o) throw new ArquivoRecusado('Este arquivo não é um mapa do Bapo Torano.');
  if (o.formato !== FORMATO_MAPA) {
    if (typeof o.formato === 'string' && /^bapo-mapa-\d+$/.test(o.formato)) throw new ArquivoRecusado(`Este mapa foi salvo no formato ${citar(o.formato)}. Este editor só abre “${FORMATO_MAPA}”.`);
    throw new ArquivoRecusado(`Este arquivo não é um mapa do Bapo Torano. O campo “formato” precisa ser “${FORMATO_MAPA}”.`);
  }
  const nome = l.texto(o, 'nome', '', LIMITES.texto, true, '');
  const t = l.objeto(o.terreno, 'terreno') ?? {};
  const terreno = { largura: l.numero(t, 'largura', 'terreno', LIMITES.terreno), profundidade: l.numero(t, 'profundidade', 'terreno', LIMITES.terreno), piso: l.escolha(t, 'piso', 'terreno', ['grama', 'terra', 'cimento'] as const, 'grama') };
  const modulos = l.lista(o, 'modulos', '', LIMITES.modulos, true).map((m, i) => lerModulo(m, `modulos[${i}]`, l)).filter((m): m is Modulo => m !== null);
  const itens = l.lista(o, 'itens', '', LIMITES.itens).map((c, i) => lerItem(c, `itens[${i}]`, l)).filter((i): i is Item => i !== null);
  const trajetos = l.lista(o, 'trajetos', '', LIMITES.trajetos, true).map((c, i): Trajeto | null => {
    const onde = `trajetos[${i}]`, q = l.objeto(c, onde);
    return q && { id: l.texto(q, 'id', onde, LIMITES.id), de: lerPonto(q, 'de', onde, l), para: lerPonto(q, 'para', onde, l) };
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
const emOrdem = (o: object, campos: readonly string[]): Cru => Object.fromEntries(campos.filter((c) => c in o).map((c) => [c, (o as Cru)[c]]));

/** Texto do arquivo. Por padrão leva só os módulos que o mapa usa, então ele abre sozinho em outro computador. */
export function escreverMapa(mapa: Mapa, todosOsModulos = false): string {
  const usados = new Set(mapa.itens.map((i) => (i.tipo === 'modulo' ? i.modulo : '')));
  const modulos = todosOsModulos ? mapa.modulos : mapa.modulos.filter((m) => usados.has(m.id));
  const itens = mapa.itens.map((i) => emOrdem(i.tipo === 'edificio' ? { ...i, portas: i.portas.map((p) => emOrdem(p, ['lado', 'posicao', 'largura'])) } : i, ['id', 'tipo', 'movel', 'modulo', 'nome', 'x', 'z', 'giro', 'largura', 'profundidade', 'altura', 'piso', 'cor', 'corPiso', 'telhado', 'portas']));
  // Uma peça por linha: dá para ler e comparar versões sem virar um arquivo gigante.
  const linhas = (l: readonly unknown[]) => (l.length ? `[\n${l.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]` : '[]');
  return `{\n  "formato": ${JSON.stringify(FORMATO_MAPA)},\n  "nome": ${JSON.stringify(mapa.nome)},\n  "terreno": ${JSON.stringify(emOrdem(mapa.terreno, ['largura', 'profundidade', 'piso']))},\n  "itens": ${linhas(itens)},\n  "trajetos": ${linhas(mapa.trajetos)},\n  "modulos": ${linhas(modulos)}\n}\n`;
}

export type Conteudo = { tipo: 'mapa'; mapa: Mapa } | ({ tipo: 'modulos' } & LeituraDeModulos);
/** Porta de entrada de qualquer arquivo: descobre o que é e confere tudo antes de devolver. */
export function lerTexto(texto: string): Conteudo {
  if (texto.length > LIMITES.arquivo) throw new ArquivoRecusado(`O arquivo passa do limite de ${Math.round(LIMITES.arquivo / 1e6)} MB.`);
  let v: unknown;
  try { v = JSON.parse(texto.replace(/^\ufeff/, '')); } catch { throw new ArquivoRecusado('O arquivo não é um JSON válido. Ele pode estar cortado ou ter sido editado à mão.'); }
  const formato = typeof v === 'object' && v !== null ? (v as Cru).formato : undefined;
  if (formato === FORMATO_MODULOS) { try { return { tipo: 'modulos', ...lerBiblioteca(v) }; } catch (e) { throw new ArquivoRecusado((e as Error).message); } }
  if (typeof formato !== 'string' || !formato.startsWith('bapo-')) throw new ArquivoRecusado(`Este arquivo não é um mapa nem uma biblioteca de módulos do Bapo Torano. O campo “formato” deveria ser “${FORMATO_MAPA}” ou “${FORMATO_MODULOS}”.`);
  return { tipo: 'mapa', mapa: lerMapa(v) };
}
