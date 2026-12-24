import type { VagaDeRodado } from '../rodas/rodado.ts';
import { indexarFixos, type Limite, type Mesa, type Planta, type Ret, type Salao } from '../planta.ts';
import { Celulas } from '../celulas.ts';
import { cruza } from '../geometria.ts';
import { dist, lim, type Ponto } from '../util.ts';
import { criarRelevo, type Piso, type Relevo, veSobreORelevo } from '../relevo.ts';
import { caminhadaPorPassagens } from './passagens.ts';
import type { Bairro, Equipe, Parada, Porta, Regiao, Trecho, Via, Vidraca } from './tipos.ts';

/** Transforma o desenho de um bairro, feito à mão, na planta que a simulação usa. Não sorteia nada. */

const GROSSURA = 0.3, ALTURA = 2.75;

/** Parede reta. eixo 'x' corre na horizontal, na altura z = em; 'z' corre em profundidade, em x = em. */
export interface Muro { eixo: 'x' | 'z'; em: number; de: number; ate: number; baixa: boolean; /** Chão em que se apoia. Sem valor, o do meio da parede. */ base?: number; portas?: { de: number; ate: number; liga: number[] }[]; vidros?: { de: number; ate: number; liga: number[] }[] }
export interface Desenho {
  nome: Planta['nome']; limite: Limite; boteco: Salao;
  regioes: { nome: string; fechada: boolean; areas: Limite[]; atracao: number }[];
  muros: Muro[]; moveis: Ret[]; mesas: Mesa[]; garrafas: Ponto[];
  paradas: Parada[]; equipes: Equipe[]; refugios: (Ponto & { regiao: number })[];
  rua: Limite; faixas: Limite[]; botijoes: Ponto[];
  /** Só com mais de uma avenida. */
  ruas?: Limite[]; vias?: Via[]; insiste?: Planta['insiste']; assenta?: boolean;
  /** Gente própria deste mapa. */
  moradores?: Bairro['moradores'];
  /** Só nos mapas com altura. Alturas de paredes e móveis no desenho são sempre a partir do chão. */
  relevo?: Piso[]; via?: Via; beirais?: Ponto[]; rodados?: VagaDeRodado[];
  /** Aberturas largas entre regiões ao ar livre: topo da escada, entrada do largo. */
  passagens?: { x: number; z: number; largura: number; liga: [number, number] }[];
  /** Onde nasce quem não coube em nenhuma parada. */
  calcadas?: Limite[];
}

const dentro = (a: Limite, x: number, z: number) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1;

function baseDoMuro(m: Muro, relevo: Relevo | null): number { const meio = (m.de + m.ate) / 2; return m.base ?? (m.eixo === 'x' ? relevo?.altura(meio, m.em) : relevo?.altura(m.em, meio)) ?? 0; }

/** Separa a parede nos pedaços que sobram entre portas e vidraças. */
export function trechos(m: Muro, relevo: Relevo | null): Trecho[] {
  const saida: Trecho[] = [], g = GROSSURA / 2, base = baseDoMuro(m, relevo);
  let de = m.de;
  for (const p of [...(m.portas ?? []), ...(m.vidros ?? []), { de: m.ate, ate: m.ate }].sort((a, b) => a.de - b.de)) {
    if (p.de - de > 0.01) saida.push({ nome: 'parede', h: base + ALTURA, ...(relevo && { base }), eixo: m.eixo, baixa: m.baixa, ...(m.eixo === 'x' ? { x0: de, x1: p.de, z0: m.em - g, z1: m.em + g } : { x0: m.em - g, x1: m.em + g, z0: de, z1: p.de }) });
    de = p.ate;
  }
  return saida;
}

export const vidracas = (m: Muro, relevo: Relevo | null): Vidraca[] => (m.vidros ?? []).map((v) => ({
  nome: 'vidro', h: baseDoMuro(m, relevo) + 2.3, ...(relevo && { base: baseDoMuro(m, relevo) }), eixo: m.eixo, liga: v.liga, ...(m.eixo === 'x' ? { x0: v.de, x1: v.ate, z0: m.em - 0.05, z1: m.em + 0.05 } : { x0: m.em - 0.05, x1: m.em + 0.05, z0: v.de, z1: v.ate }),
}));

/** A vidraça é fina, e o móvel encosta na parede em volta dela: para saber o que tapa, conta com a grossura da parede. */
const engrossar = (v: Ret): Ret => ({ ...v, x0: v.x0 - 0.11, x1: v.x1 + 0.11, z0: v.z0 - 0.11, z1: v.z1 + 0.11 });

/** Marca os lados encostados e escolhe para onde escorrega o que cair em cima, para nada ficar preso entre o móvel e a parede. Com sempreSai, se tudo estiver tapado fica aberto o lado que tem alguma fresta. */
function encostos(r: Ret, todos: readonly Ret[], l: Limite, sempreSai: boolean): Ret {
  const cheio = (x: number, z: number) => !dentro(l, x, z) || todos.some((o) => o !== r && dentro(o, x, z));
  const lado = (ponto: (f: number) => [number, number]) => [0.2, 0.5, 0.8].filter((f) => cheio(...ponto(f))).length, F = 0.3;
  const emX = (x: number) => lado((f) => [x, r.z0 + (r.z1 - r.z0) * f]), emZ = (z: number) => lado((f) => [r.x0 + (r.x1 - r.x0) * f, z]);
  const quanto = [emX(r.x0 - F), emX(r.x1 + F), emZ(r.z0 - F), emZ(r.z1 + F)] as const, cercado = sempreSai && quanto.every((n) => n > 1), t = (n: number) => n > (cercado ? 2 : 1);
  const tapado = [t(quanto[0]), t(quanto[1]), t(quanto[2]), t(quanto[3])] as const;
  const cai = !tapado[3] ? { x: 0, z: 1 } : !tapado[1] ? { x: 1, z: 0 } : !tapado[0] ? { x: -1, z: 0 } : { x: 0, z: -1 };
  return { ...r, tapado, cai };
}

/** Quem está dentro de um comércio sai pela porta que der o menor caminho; do lado de fora o chão é um só. */
function caminhada(regioes: readonly Regiao[], regiaoEm: Bairro['regiaoEm']): Bairro['caminhada'] {
  return (de, ate, aberturas) => {
    const saidasDe = (r: number): (Porta | null)[] => (!regioes[r].fechada ? [null] : aberturas?.[r]?.length ? [...regioes[r].portas, ...aberturas[r]] : regioes[r].portas);
    const a = regiaoEm(de.x, de.z), b = regiaoEm(ate.x, ate.z), direto = { d: dist(de, ate), por: ate };
    if (a === b || (!regioes[a].fechada && !regioes[b].fechada)) return direto;
    let melhor = { d: Infinity, por: ate };
    const saidas = saidasDe(a), entradas = saidasDe(b);
    for (const s of saidas) for (const e of entradas) {
      const d = (s ? dist(de, s) : 0) + dist(s ?? de, e ?? ate) + (e ? dist(e, ate) : 0);
      if (d < melhor.d) melhor = { d, por: s ?? e ?? ate };
    }
    return melhor;
  };
}

/** Móvel do desenho, com altura a partir do chão, vira altura absoluta. */
function erguer(r: Ret, relevo: Relevo | null): Ret {
  if (!relevo) return r;
  const base = r.base ?? relevo.altura((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
  return { ...r, base, h: base + r.h };
}

export function construir(d: Desenho): Planta {
  const relevo = d.relevo ? criarRelevo(d.relevo, d.limite) : null, paredes = d.muros.flatMap((m) => trechos(m, relevo)), moveis = [...d.boteco.fixos, ...d.moveis].map((r) => erguer(r, relevo)), soltos = [...paredes, ...moveis];
  const vidros = d.muros.flatMap((m) => vidracas(m, relevo)), tapam = d.assenta ? [...soltos, ...vidros.map(engrossar)] : soltos;
  const fixos = [...paredes, ...moveis.map((r) => (r.tapado ? r : encostos(r, tapam, d.limite, !!d.assenta)))];
  const portas = d.regioes.map((): Porta[] => []);
  for (const m of d.muros) for (const p of m.portas ?? []) {
    const meio = (p.de + p.ate) / 2, ponto = { ...(m.eixo === 'x' ? { x: meio, z: m.em } : { x: m.em, z: meio }), largura: p.ate - p.de };
    for (const r of p.liga) portas[r].push(ponto);
  }
  for (const { liga, ...p } of d.passagens ?? []) for (const r of liga) portas[r].push(p);
  const regioes: Regiao[] = d.regioes.map((r, i) => ({ ...r, portas: portas[i] })), rua = d.regioes.length - 1;
  const areas = new Celulas(regioes.slice(0, rua).flatMap((r, i) => r.areas.map((a) => ({ x0: a.x0, x1: a.x1, z0: a.z0, z1: a.z1, i }))), d.limite, 2);
  const regiaoEm = (x: number, z: number) => {
    const px = lim(x, d.limite.x0, d.limite.x1), pz = lim(z, d.limite.z0, d.limite.z1);
    const l = areas.em(px, pz); for (let i = 0; i < l.length; i++) if (dentro(l[i], px, pz)) return l[i].i;
    return rua;
  };
  const bairro: Bairro = { regioes, paredes, paradas: d.paradas, equipes: d.equipes, refugios: d.refugios, rua: d.rua, faixas: d.faixas, regiaoEm, caminhada: relevo ? caminhadaPorPassagens(regioes, regiaoEm) : caminhada(regioes, regiaoEm), calcadas: d.calcadas ?? null, ...(d.ruas && { ruas: d.ruas }), ...(d.moradores && { moradores: d.moradores }) };
  const paredesPerto = new Celulas(paredes, d.limite, 4);
  const semParede = (x0: number, z0: number, x1: number, z1: number) => !paredesPerto.algum(x0, z0, x1, z1, cruza);
  return {
    nome: d.nome, limite: d.limite, saloes: [d.boteco], fixos, fixosPerto: indexarFixos(d.limite, fixos), origens: [0],
    mesas: [...d.boteco.mesas, ...d.mesas], garrafas: [...d.boteco.garrafasBalcao, ...d.garrafas], semParede, enxerga: relevo ? (x0, z0, x1, z1) => semParede(x0, z0, x1, z1) && veSobreORelevo(relevo, x0, z0, x1, z1) : semParede,
    vidros, botijoes: d.botijoes, bairro, relevo, via: d.via ?? null, beirais: d.beirais ?? [], rodados: d.rodados ?? [], ...(d.vias && { vias: d.vias }), ...(d.insiste && { insiste: d.insiste }), ...(d.assenta && { assenta: true }),
  };
}
