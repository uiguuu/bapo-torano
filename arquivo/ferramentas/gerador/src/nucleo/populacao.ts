import { CHAO, type Malha } from '../editor-v1/analise/malha.ts';
import { contem, paraFora } from '../editor-v1/modelo/geometria.ts';
import type { Item, Mapa } from '../editor-v1/modelo/tipos.ts';
import type { Acaso } from './acaso.ts';
import type { Lote, Obra } from './obra.ts';

export type Onde = 'casa' | 'comercio' | 'praca' | 'rua';
export interface Pessoa { x: number; z: number; onde: Onde; /** Posição na lista de lotes, ou -1 na rua. */ lote: number; uso: string }
export interface Populacao {
  pedida: number; pessoas: Pessoa[];
  porOnde: Record<Onde, number>;
  /** Quanta gente cabe com folga em cada lugar. */
  conforto: Record<Onde, number>;
  porLote: number[];
}
/** Partida para uma tarde comum. É um palpite de trabalho, não uma medição: está escrito assim também na tela. */
export const PARTE: Record<Onde, number> = { casa: 0.3, comercio: 0.38, praca: 0.12, rua: 0.2 };
const TIPOS: readonly Onde[] = ['casa', 'comercio', 'praca', 'rua'];
const TRABALHO = new Set(['atendente', 'caixa', 'trabalhar', 'cozinhar', 'mecanico', 'frentista']);
const PERTO = 0.62;

/** Reparte um inteiro em partes proporcionais sem passar do teto de cada uma. A soma sempre fecha, até o limite dos tetos. */
export function ratear(total: number, pesos: readonly number[], tetos: readonly number[]): number[] {
  const s = pesos.map(() => 0); let falta = Math.min(total, tetos.reduce((a, b) => a + b, 0));
  while (falta > 0) {
    const abertos = pesos.map((_, i) => i).filter((i) => s[i] < tetos[i]), soma = abertos.reduce((a, i) => a + (pesos[i] || 1e-6), 0);
    const cotas = abertos.map((i) => ({ i, q: Math.min(tetos[i] - s[i], (falta * (pesos[i] || 1e-6)) / soma) }));
    let deu = 0;
    for (const c of cotas) { const n = Math.floor(c.q); s[c.i] += n; deu += n; }
    falta -= deu;
    if (deu === 0) for (const c of cotas.sort((a, b) => b.q - a.q || a.i - b.i)) if (falta > 0 && s[c.i] < tetos[c.i]) { s[c.i]++; falta--; }
  }
  return s;
}

/** Distribui a população pretendida por casas, comércios, praças e calçadas. Ninguém fica dentro de móvel nem num lugar sem saída. */
export function povoar(quantos: number, mapa: Mapa, obra: Obra, m: Malha, r: Acaso): Populacao {
  const lotes = obra.lotes, itens = new Map(mapa.itens.map((i) => [i.id, i])), dono = donos(lotes, m), cestas: number[][] = lotes.map(() => []), rua: number[] = [];
  for (let c = 0; c < m.livre.length; c++) if (m.livre[c] && m.publicas.has(m.regiao[c])) { if (dono[c] >= 0) cestas[dono[c]].push(c); else if (m.chao[c] === CHAO.calcada) rua.push(c); }
  const conforto: Record<Onde, number> = { casa: 0, comercio: 0, praca: 0, rua: Math.floor(rua.length / 16 / 5) };
  const tetoDoLote = lotes.map((l, i) => Math.min(l.lotacao, Math.floor(cestas[i].length / 6)));
  lotes.forEach((l, i) => { conforto[ondeDo(l)] += tetoDoLote[i]; });
  // Primeiro até a lotação confortável. O que passar aperta calçadas e praças, até uma pessoa por metro e meio quadrado.
  const n = ratear(quantos, TIPOS.map((t) => PARTE[t]), TIPOS.map((t) => conforto[t]));
  const resto = quantos - n.reduce((a, b) => a + b, 0), folgaPraca = lotes.map((l, i) => (l.tipo === 'praca' ? Math.floor(cestas[i].length / 24) : tetoDoLote[i]));
  const aperto = ratear(resto, [1, 3], [lotes.reduce((s, l, i) => s + (l.tipo === 'praca' ? Math.max(0, folgaPraca[i] - tetoDoLote[i]) : 0), 0), Math.max(0, Math.floor(rua.length / 24) - conforto.rua)]);
  n[2] += aperto[0]; n[3] += aperto[1];

  const pessoas: Pessoa[] = [], quadro = new Map<number, Pessoa[]>(), chave = (x: number, z: number) => Math.floor(x) * 4096 + Math.floor(z);
  const vago = (x: number, z: number): boolean => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of quadro.get(chave(x + a, z + b)) ?? []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < PERTO * PERTO) return false; return true; };
  const por = (p: Pessoa) => { pessoas.push(p); const k = chave(p.x, p.z), l = quadro.get(k); if (l) l.push(p); else quadro.set(k, [p]); };
  /** Espalha gente por células livres. chance deixa um lugar mais cheio que outro. */
  const espalhar = (celulas: readonly number[], q: number, onde: Onde, lote: number, chance: (x: number, z: number) => number = () => 1): number => {
    let feitos = 0;
    for (let k = 0, lim = Math.max(400, q * 60); k < lim && feitos < q && celulas.length; k++) { const [x, z] = m.centro(celulas[Math.floor(r.num() * celulas.length)]); if (!vago(x, z) || (k < lim * 0.7 && !r.chance(chance(x, z)))) continue; por({ x, z, onde, lote, uso: '' }); feitos++; }
    return feitos;
  };
  const porLote = lotes.map(() => 0);
  let sobrou = 0;
  for (const t of ['comercio', 'casa', 'praca'] as const) {
    const meus = lotes.map((l, i) => (ondeDo(l) === t ? i : -1)).filter((i) => i >= 0), tetos = meus.map((i) => (t === 'praca' ? Math.max(tetoDoLote[i], folgaPraca[i]) : tetoDoLote[i]));
    // Se der, ninguém fica com a loja vazia: uma pessoa em cada lugar antes de repartir o resto.
    const cota = n[TIPOS.indexOf(t)], um = tetos.map((v) => (cota >= meus.length ? Math.min(1, v) : 0)), resto = ratear(cota - um.reduce<number>((a, b) => a + b, 0), meus.map((i) => lotes[i].lotacao * r.entre(0.7, 1.3)), tetos.map((v, k) => v - um[k])), partes = resto.map((v, k) => v + um[k]);
    meus.forEach((i, k) => { const quer = partes[k], feitos = noModulo(i, quer) + 0, mais = feitos < quer ? espalhar(cestas[i], quer - feitos, t, i) : 0; porLote[i] = feitos + mais; sobrou += quer - porLote[i]; });
  }
  const portas = lotes.filter((l) => l.tipo !== 'casa').map((l) => ({ x: (l.r.x0 + l.r.x1) / 2, z: (l.r.z0 + l.r.z1) / 2 }));
  // Perto de comércio e praça passa mais gente.
  espalhar(rua, n[3] + sobrou, 'rua', -1, (x, z) => { let d = 1e9; for (const p of portas) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return d < 150 ? 1 : d < 500 ? 0.55 : 0.25; });
  const porOnde: Record<Onde, number> = { casa: 0, comercio: 0, praca: 0, rua: 0 }; for (const p of pessoas) porOnde[p.onde]++;
  return { pedida: quantos, pessoas, porOnde, conforto, porLote };

  /** Usa os pontos de rotina que vieram no módulo: quem trabalha entra primeiro. */
  function noModulo(i: number, quer: number): number {
    const mod = lotes[i].lugar?.modulo, item = itens.get(lotes[i].item) as Item; if (!mod || !quer) return 0;
    const pontos = r.baralho(mod.pontos).sort((a, b) => Number(TRABALHO.has(b.uso)) - Number(TRABALHO.has(a.uso))); let feitos = 0;
    for (const p of pontos) {
      if (feitos >= quer) break;
      const [x, z] = paraFora(item, p.x, p.z), c = m.livrePerto(x, z, 0.8, (k) => m.publicas.has(m.regiao[k]) && contem(lotes[i].r, ...m.centro(k))); if (c < 0) continue;
      const aqui = m.indice(x, z), [a, b] = aqui >= 0 && m.livre[aqui] ? [x, z] : m.centro(c); if (!vago(a, b)) continue;
      por({ x: a, z: b, onde: ondeDo(lotes[i]), lote: i, uso: p.uso }); feitos++;
    }
    return feitos;
  }
}
const ondeDo = (l: Lote): Onde => (l.tipo === 'igreja' ? 'comercio' : l.tipo);
/** De qual lote é cada célula. Só conta quem está inteiro do lado de dentro. */
function donos(lotes: readonly Lote[], m: Malha): Int32Array {
  const d = new Int32Array(m.livre.length).fill(-1);
  lotes.forEach((l, i) => m.varrer(l.r, -0.2, (c) => { d[c] = i; }));
  // A beirada do lote não é de ninguém: evita contar na calçada quem está encostado na parede.
  lotes.forEach((l) => { if (l.tipo !== 'praca') m.varrer(l.r, 0, (c) => { if (d[c] < 0) d[c] = -2; }); });
  return d;
}
