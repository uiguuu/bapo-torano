import { itemDoCatalogo } from './catalogo.ts';
import { comprimento, contem, dentro, ehChao, giroDe, pegada, retDoTerreno, somarGiro, unir } from './geometria.ts';
import { cabeNoAndar, janelasDe } from './janelas.ts';
import { arredondar, LIMITES, PAREDE, prender } from './limites.ts';
import { comPontos } from './manchas.ts';
import type { Area, Edificio, Forma, Item, Janela, Lado, Ligacao, Mapa, Modulo, Porta, Ret, Trajeto, Vao, Via } from './tipos.ts';

/** Mudanças no mapa. Todas devolvem um mapa novo e deixam o antigo como estava; é isso que o desfazer guarda. */

export const mapaVazio = (nome = 'Mapa sem nome', modulos: readonly Modulo[] = []): Mapa => ({ nome, terreno: { largura: 40, profundidade: 28, piso: 'grama' }, itens: [], modulos, trajetos: [] });

/** Próximo id livre. Conta a partir do que já existe, então o mesmo mapa gera sempre os mesmos ids. */
export function novosIds(mapa: Mapa, quantos: number, letra = 'p'): string[] {
  let n = 0;
  const olhar = (id: string) => { const m = /^[a-z](\d{1,9})$/.exec(id); if (m) n = Math.max(n, +m[1]); };
  mapa.itens.forEach((i) => olhar(i.id)); mapa.trajetos.forEach((t) => olhar(t.id));
  return Array.from({ length: quantos }, () => `${letra}${++n}`);
}

export const acrescentar = (mapa: Mapa, itens: readonly Item[]): Mapa => ({ ...mapa, itens: [...mapa.itens, ...itens] });
export const trocar = (mapa: Mapa, id: string, muda: (i: Item) => Item): Mapa => ({ ...mapa, itens: mapa.itens.map((i) => (i.id === id ? muda(i) : i)) });
export const apagar = (mapa: Mapa, ids: ReadonlySet<string>): Mapa => ({ ...mapa, itens: mapa.itens.filter((i) => !ids.has(i.id)), trajetos: mapa.trajetos.filter((t) => !ids.has(t.id)) });

/** Junta à seleção o que está dentro dos edifícios e módulos escolhidos: mudar a casa de lugar leva a mobília. */
export function comConteudo(mapa: Mapa, ids: ReadonlySet<string>): Set<string> {
  const saida = new Set(ids);
  const casas = mapa.itens.filter((i) => ids.has(i.id) && (i.tipo === 'edificio' || i.tipo === 'modulo')).map((i) => pegada(i, mapa));
  if (casas.length) for (const i of mapa.itens) if (((i.tipo === 'movel' && !ehChao(i)) || i.tipo === 'ligacao') && casas.some((c) => contem(c, i.x, i.z))) saida.add(i.id);
  return saida;
}

export function deslocar(mapa: Mapa, ids: ReadonlySet<string>, dx: number, dz: number): Mapa {
  if (!dx && !dz) return mapa;
  const [a, b] = LIMITES.coordenada, p = (v: number) => prender(arredondar(v), [a, b]);
  return { ...mapa, itens: mapa.itens.map((i) => (ids.has(i.id) ? { ...i, x: p(i.x + dx), z: p(i.z + dz) } : i)) };
}

export const caixaDe = (mapa: Mapa, ids: ReadonlySet<string>): Ret | null => unir(mapa.itens.filter((i) => ids.has(i.id)).map((i) => pegada(i, mapa)));

/** Gira o conjunto em volta do próprio meio. voltas: quartos de volta, positivo leva a frente para a direita. */
export function girarItens(mapa: Mapa, ids: ReadonlySet<string>, voltas: number, eixo = ids): Mapa {
  const c = caixaDe(mapa, eixo); if (!c) return mapa;
  const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, n = somarGiro(0, voltas);
  const um = (i: Item): Item => {
    let x = i.x - cx, z = i.z - cz;
    for (let k = 0; k < n; k++) [x, z] = [z, -x];
    const lugar = { x: arredondar(cx + x), z: arredondar(cz + z) };
    if (i.tipo === 'via') { let pontos = i.pontos; for (let k = 0; k < n; k++) pontos = pontos.map(([a, b]) => [b, -a + 0] as const); return { ...i, ...lugar, pontos }; }
    if ('giro' in i) return { ...i, ...lugar, giro: somarGiro(i.giro, n) };
    return n % 2 ? { ...i, ...lugar, largura: i.profundidade, profundidade: i.largura } : { ...i, ...lugar };
  };
  return { ...mapa, itens: mapa.itens.map((i) => (ids.has(i.id) ? um(i) : i)) };
}

/** Cópias logo ao lado, à direita se couber no terreno. Devolve também os ids novos, na ordem dos originais. */
export function duplicar(mapa: Mapa, ids: ReadonlySet<string>, passo: number): { mapa: Mapa; novos: Map<string, string> } {
  const alvo = mapa.itens.filter((i) => ids.has(i.id)), c = caixaDe(mapa, ids), novos = new Map<string, string>();
  if (!c || mapa.itens.length + alvo.length > LIMITES.itens) return { mapa, novos };
  const t = retDoTerreno(mapa), acima = (v: number) => Math.ceil((v - 1e-6) / passo) * passo, w = acima(c.x1 - c.x0), d = acima(c.z1 - c.z0);
  const opcoes: [number, number][] = [[w, 0], [0, d], [-w, 0], [0, -d]];
  const [dx, dz] = opcoes.find(([x, z]) => dentro({ x0: c.x0 + x, x1: c.x1 + x, z0: c.z0 + z, z1: c.z1 + z }, t)) ?? [passo, passo];
  const lista = novosIds(mapa, alvo.length);
  alvo.forEach((i, k) => novos.set(i.id, lista[k]));
  return { mapa: acrescentar(mapa, alvo.map((i, k) => ({ ...i, id: lista[k], x: arredondar(i.x + dx), z: arredondar(i.z + dz) }))), novos };
}

/** Muda medidas de uma área pelo retângulo que ela deve ocupar no mapa. */
export function encaixarEm(i: Area | Edificio, r: Ret): Item {
  const faixa = i.tipo === 'edificio' ? LIMITES.edificio : LIMITES.area, vira = giroDe(i) % 2 === 1;
  const w = prender(arredondar(r.x1 - r.x0), faixa), d = prender(arredondar(r.z1 - r.z0), faixa);
  const novo = { ...i, x: arredondar((r.x0 + r.x1) / 2), z: arredondar((r.z0 + r.z1) / 2), largura: vira ? d : w, profundidade: vira ? w : d };
  return novo.tipo === 'edificio' ? ajustarPortas(novo) : novo;
}
/** Depois de encolher uma parede, traz as portas para dentro dela e tira as que não cabem mais. */
export function ajustarPortas(e: Edificio): Edificio {
  const pisos = e.andares ?? 1, ajeitar = <T extends Vao>(l: readonly T[], min: number): T[] => l.flatMap((v) => { const p = (v.andar ?? 0) < pisos ? porNaParede(e, v.lado, v.posicao, v.largura, v.andar, min) : null; return p ? [{ ...v, ...p }] : []; });
  // Janela que ficou mais alta que o andar desce, e só então encolhe.
  const naAltura = (l: readonly Janela[]) => l.map((j) => { if (cabeNoAndar(e, j)) return j; const teto = e.altura - 0.05, altura = arredondar(Math.min(j.altura, teto)); return { ...j, altura, peitoril: arredondar(teto - altura) }; });
  return { ...e, portas: ajeitar(e.portas, LIMITES.porta[0]), ...(e.janelas && { janelas: naAltura(ajeitar(e.janelas, LIMITES.janela[0])) }), ...(e.quebras && { quebras: ajeitar(e.quebras, LIMITES.quebra[0]) }) };
}
export function porNaParede(e: Edificio, lado: Lado, posicao: number, largura: number, andar = 0, min: number = LIMITES.porta[0]): Porta | null {
  const util = comprimento(e, lado) - PAREDE * 2, l = Math.min(largura, util);
  if (l < min - 1e-6) return null;
  const m = (util - l) / 2;
  return { lado, largura: arredondar(l), posicao: arredondar(prender(posicao, [-m, m])), ...(andar && { andar }) };
}
/** Listas de coisas que ficam numa parede. Portas e janelas não dividem o mesmo trecho; a marca de destrutível pode cobrir janelas. */
export type Que = 'portas' | 'janelas' | 'quebras';
export const vaos = (e: Edificio, que: Que): readonly Vao[] => (que === 'janelas' ? janelasDe(e) : e[que] ?? []);
export const trocarVaos = (e: Edificio, que: Que, lista: readonly Vao[]): Edificio => { const n = { ...e, [que]: lista }; if (que === 'quebras' && !lista.length) delete n.quebras; return n; };
/** O que sai na mão com cada ferramenta de parede. */
export const VAO_NOVO = { janelas: { altura: 1.1, peitoril: 0.95 }, quebras: { quebra: 'media' } } as const;
export const LARGURA_DO_VAO = { janelas: 1.2, quebras: 2 } as const;
export const MENOR_VAO: Record<Que, number> = { portas: LIMITES.porta[0], janelas: LIMITES.janela[0], quebras: LIMITES.quebra[0] };
const MESMO = { portas: ['portas', 'janelas'], janelas: ['portas', 'janelas'], quebras: ['quebras'] } as const;
/** Já há algo nesse trecho da parede? Janela automática não conta: ela sai do caminho da porta sozinha. */
export const vaoOcupado = (e: Edificio, que: Que, p: Vao, menos = -1): boolean => MESMO[que].some((k) => (e[k] ?? []).some((q, i) => !(k === que && i === menos) && q.lado === p.lado && (q.andar ?? 0) === (p.andar ?? 0) && Math.abs(q.posicao - p.posicao) < (q.largura + p.largura) / 2 - 0.001));
export const portaOcupa = (e: Edificio, p: Porta, menos = -1): boolean => e.portas.some((q, i) => i !== menos && q.lado === p.lado && (q.andar ?? 0) === (p.andar ?? 0) && Math.abs(q.posicao - p.posicao) < (q.largura + p.largura) / 2 - 0.001);

export const comTrajetos = (mapa: Mapa, trajetos: readonly Trajeto[]): Mapa => ({ ...mapa, trajetos });

/** Peça nova com as medidas de fábrica. O id é posto na hora de entrar no mapa. */
export function pecaNova(tipo: 'rua' | 'calcada' | 'edificio', r: Ret): Item {
  const base = { id: '', x: arredondar((r.x0 + r.x1) / 2), z: arredondar((r.z0 + r.z1) / 2), largura: arredondar(r.x1 - r.x0), profundidade: arredondar(r.z1 - r.z0) };
  if (tipo === 'rua') return { ...base, tipo, piso: 'asfalto' };
  if (tipo === 'calcada') return { ...base, tipo, piso: 'ondas' };
  return { ...base, tipo, giro: 0, altura: 3, nome: '', cor: '#f0c987', corPiso: '#e3ab84', telhado: 'telha', portas: [] };
}
export const TAMANHO_DA_LIGACAO: Record<Forma, readonly [number, number]> = { escada: [1.4, 4], rampa: [1.6, 9], elevador: [2, 2] };
/** Escada, rampa ou elevador. Dentro de um prédio sobe um andar; na rua, vence o desnível do terreno. */
export const ligacaoNova = (forma: Forma, x: number, z: number, giro: Ligacao['giro'], andar: number, ate: number): Ligacao => ({ id: '', tipo: 'ligacao', forma, x, z, giro, largura: TAMANHO_DA_LIGACAO[forma][0], profundidade: TAMANHO_DA_LIGACAO[forma][1], ...(andar && { andar }), ...(ate !== andar && { ate }) });
export const viaNova = (pontos: readonly (readonly [number, number])[], classe: Via['classe'] = 'rua'): Via => comPontos({ id: '', tipo: 'via', classe, x: 0, z: 0, piso: classe === 'rua' ? 'asfalto' : 'ondas', largura: classe === 'rua' ? 6 : 2.5, calcada: classe === 'rua' ? 2 : 0, pontos: [] }, pontos);
export const TAMANHO_PADRAO = { rua: [12, 6], calcada: [12, 3], edificio: [8, 6] } as const;

/** Ordem de desenho: o chão embaixo, depois construções, depois móveis. */
export const camada = (i: Item): number => (i.tipo === 'rua' ? 0 : i.tipo === 'calcada' ? 1 : i.tipo === 'via' ? (i.classe === 'calcada' ? 1 : 0) : i.tipo === 'cruzamento' ? 2 : i.tipo === 'movel' ? (itemDoCatalogo(i.movel)?.chao ? 2 : 4) : 3);
