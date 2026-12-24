import { indexarFixos, type Limite, type Mesa, type Planta, type Ret, type Salao } from '../planta.ts';
import { algumCruza } from '../geometria.ts';
import { dist, lim, type Ponto } from '../util.ts';
import type { Bairro, Equipe, Parada, Porta, Regiao, Trecho, Vidraca } from './tipos.ts';

/** Transforma o desenho de um bairro, feito à mão, na planta que a simulação usa. Não sorteia nada. */

const GROSSURA = 0.3, ALTURA = 2.75;

/** Parede reta. eixo 'x' corre na horizontal, na altura z = em; 'z' corre em profundidade, em x = em. */
export interface Muro { eixo: 'x' | 'z'; em: number; de: number; ate: number; baixa: boolean; portas?: { de: number; ate: number; liga: number[] }[]; vidros?: { de: number; ate: number; liga: number[] }[] }
export interface Desenho {
  nome: Planta['nome']; limite: Limite; boteco: Salao;
  regioes: { nome: string; fechada: boolean; areas: Limite[]; atracao: number }[];
  muros: Muro[]; moveis: Ret[]; mesas: Mesa[]; garrafas: Ponto[];
  paradas: Parada[]; equipes: Equipe[]; refugios: (Ponto & { regiao: number })[];
  rua: Limite; faixas: Limite[]; botijoes: Ponto[];
}

const dentro = (a: Limite, x: number, z: number) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1;

/** Separa a parede nos pedaços que sobram entre portas e vidraças. */
function trechos(m: Muro): Trecho[] {
  const saida: Trecho[] = [], g = GROSSURA / 2;
  let de = m.de;
  for (const p of [...(m.portas ?? []), ...(m.vidros ?? []), { de: m.ate, ate: m.ate }].sort((a, b) => a.de - b.de)) {
    if (p.de - de > 0.01) saida.push({ nome: 'parede', h: ALTURA, eixo: m.eixo, baixa: m.baixa, ...(m.eixo === 'x' ? { x0: de, x1: p.de, z0: m.em - g, z1: m.em + g } : { x0: m.em - g, x1: m.em + g, z0: de, z1: p.de }) });
    de = p.ate;
  }
  return saida;
}

const vidracas = (m: Muro): Vidraca[] => (m.vidros ?? []).map((v) => ({
  nome: 'vidro', h: 2.3, eixo: m.eixo, liga: v.liga, ...(m.eixo === 'x' ? { x0: v.de, x1: v.ate, z0: m.em - 0.05, z1: m.em + 0.05 } : { x0: m.em - 0.05, x1: m.em + 0.05, z0: v.de, z1: v.ate }),
}));

/** Marca os lados encostados e escolhe para onde escorrega o que cair em cima, para nada ficar preso entre o móvel e a parede. */
function encostos(r: Ret, todos: readonly Ret[], l: Limite): Ret {
  const cheio = (x: number, z: number) => !dentro(l, x, z) || todos.some((o) => o !== r && dentro(o, x, z));
  const lado = (ponto: (f: number) => [number, number]) => [0.2, 0.5, 0.8].filter((f) => cheio(...ponto(f))).length > 1, F = 0.3;
  const emX = (x: number) => lado((f) => [x, r.z0 + (r.z1 - r.z0) * f]), emZ = (z: number) => lado((f) => [r.x0 + (r.x1 - r.x0) * f, z]);
  const tapado = [emX(r.x0 - F), emX(r.x1 + F), emZ(r.z0 - F), emZ(r.z1 + F)] as const;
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

export function construir(d: Desenho): Planta {
  const paredes = d.muros.flatMap(trechos), soltos = [...paredes, ...d.boteco.fixos, ...d.moveis];
  const fixos = [...paredes, ...[...d.boteco.fixos, ...d.moveis].map((r) => encostos(r, soltos, d.limite))];
  const portas = d.regioes.map((): Porta[] => []);
  for (const m of d.muros) for (const p of m.portas ?? []) {
    const meio = (p.de + p.ate) / 2, ponto = { ...(m.eixo === 'x' ? { x: meio, z: m.em } : { x: m.em, z: meio }), largura: p.ate - p.de };
    for (const r of p.liga) portas[r].push(ponto);
  }
  const regioes: Regiao[] = d.regioes.map((r, i) => ({ ...r, portas: portas[i] })), rua = d.regioes.length - 1;
  const regiaoEm = (x: number, z: number) => {
    const px = lim(x, d.limite.x0, d.limite.x1), pz = lim(z, d.limite.z0, d.limite.z1);
    for (let i = 0; i < rua; i++) for (const a of regioes[i].areas) if (dentro(a, px, pz)) return i;
    return rua;
  };
  const bairro: Bairro = { regioes, paredes, paradas: d.paradas, equipes: d.equipes, refugios: d.refugios, rua: d.rua, faixas: d.faixas, regiaoEm, caminhada: caminhada(regioes, regiaoEm) };
  return {
    nome: d.nome, limite: d.limite, saloes: [d.boteco], fixos, fixosPerto: indexarFixos(d.limite, fixos), origens: [0],
    mesas: [...d.boteco.mesas, ...d.mesas], garrafas: [...d.boteco.garrafasBalcao, ...d.garrafas], enxerga: (x0, z0, x1, z1) => !algumCruza(paredes, x0, z0, x1, z1), vidros: d.muros.flatMap(vidracas), botijoes: d.botijoes, bairro,
  };
}
