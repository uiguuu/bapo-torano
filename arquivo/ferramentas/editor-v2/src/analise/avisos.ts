import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { alturasDe, andarDe, andaresDe, ateDe } from '../modelo/alturas.ts';
import { contem, dentro, invasao, nomeDoItem, paraFora, acharModulo, passagens, pegada, retDoTerreno, type Passagem } from '../modelo/geometria.ts';
import { PAREDE } from '../modelo/limites.ts';
import { caixaDosPontos, dentroDaMancha, ehMancha, invasaoNaMancha, manchas, manchasDoChao } from '../modelo/manchas.ts';
import { fundura, quadra } from '../modelo/poligonos.ts';
import type { Cruzamento, Item, Mapa, Ret, Via } from '../modelo/tipos.ts';
import { niveis } from './niveis.ts';
import type { Malha } from './malha.ts';
import { solidosDe, type Solido } from './solidos.ts';

export interface Aviso {
  id: string; nivel: 'problema' | 'atencao'; grupo: 'sobreposicao' | 'entrada' | 'altura';
  texto: string; itens: string[]; x: number; z: number;
}
/** Encostar não é sobrepor. */
const FOLGA = 0.02;
/** Porta mais estreita que isto não deixa passar o corpo com sobra. */
const PORTA_MINIMA = 0.85;
export const metros = (v: number) => `${(Math.round(v * 100) / 100).toLocaleString('pt-BR')}\u00a0m`;
export const aspas = (i: Item, mapa: Mapa) => `“${nomeDoItem(i, mapa)}”`;

interface Ficha { i: Item; r: Ret; s: Solido[]; caixa: Ret }
export const construcao = (i: Item) => i.tipo === 'edificio' || i.tipo === 'modulo';

/** Peças que ocupam o mesmo lugar ou saem do terreno. */
export function sobreposicoes(mapa: Mapa): Aviso[] {
  const saida: Aviso[] = [], t = retDoTerreno(mapa), alturas = alturasDe(mapa);
  const fichas: Ficha[] = mapa.itens.map((i) => { const r = pegada(i, mapa), s = solidosDe(i, mapa), caixa = { ...r }; for (const q of s) { caixa.x0 = Math.min(caixa.x0, q.x0); caixa.x1 = Math.max(caixa.x1, q.x1); caixa.z0 = Math.min(caixa.z0, q.z0); caixa.z1 = Math.max(caixa.z1, q.z1); } return { i, r, s, caixa }; });
  const por = (nivel: Aviso['nivel'], texto: string, a: Ficha, b: Ficha | null, x: number, z: number) => saida.push({ id: `s:${a.i.id}:${b?.i.id ?? 'terreno'}`, nivel, grupo: 'sobreposicao', texto, itens: b ? [a.i.id, b.i.id] : [a.i.id], x, z });
  for (const f of fichas) if (!dentro(f.r, t, FOLGA) && !(f.i.tipo === 'via' && dentro(f.r, { x0: t.x0 - 1.5, x1: t.x1 + 1.5, z0: t.z0 - 1.5, z1: t.z1 + 1.5 }))) por('problema', `${aspas(f.i, mapa)} passa da borda do terreno.`, f, null, f.i.x, f.i.z);

  // Varredura da esquerda para a direita: só compara quem pode se encontrar.
  const ordem = [...fichas].sort((a, b) => a.caixa.x0 - b.caixa.x0), abertas: Ficha[] = [], cobertos = new Set<string>();
  for (const f of ordem) {
    for (let k = abertas.length - 1; k >= 0; k--) { if (abertas[k].caixa.x1 <= f.caixa.x0 + FOLGA) { abertas.splice(k, 1); continue; } comparar(abertas[k], f); }
    abertas.push(f);
  }
  // Uma faixa está no lugar certo se alguma rua passa embaixo dela inteira.
  for (const f of fichas) if (f.i.tipo === 'movel' && f.i.movel === 'faixa' && !cobertos.has(f.i.id)) por('atencao', `${aspas(f.i, mapa)} não está toda em cima de uma rua.`, f, null, f.i.x, f.i.z);
  return saida;

  function base(i: Item): number { return alturas.de(i); }
  function comparar(a: Ficha, b: Ficha): void {
    if (!mesmoNivel(a.i, b.i)) return;
    const [p, q] = peso(a.i) >= peso(b.i) ? [a, b] : [b, a], [w, d] = invasao(p.r, q.r), toca = w > FOLGA && d > FOLGA;
    const x = (Math.max(p.r.x0, q.r.x0) + Math.min(p.r.x1, q.r.x1)) / 2, z = (Math.max(p.r.z0, q.r.z0) + Math.min(p.r.z1, q.r.z1)) / 2;
    const P = aspas(p.i, mapa), Q = aspas(q.i, mapa), tq = q.i.tipo, tp = p.i.tipo;
    if (tp === 'movel') {
      const c = itemDoCatalogo(p.i.movel);
      if (c?.chao) { if (tq === 'rua' ? dentro(p.r, q.r, FOLGA) : ehMancha(q.i) && todaNaRua(p.r, q.i)) cobertos.add(p.i.id); return; }
      if (tq === 'rua') { if (toca && c?.solido && !c.veiculo && c.id !== 'cone' && p.s.some((s) => bateNoChao(s, q.r))) por('atencao', `${P} está no meio da rua.`, p, q, p.i.x, p.i.z); return; }
      if (tq === 'calcada') return;
      if (ehMancha(q.i)) { if (c?.solido && !c.veiculo && c.id !== 'cone' && manchas(q.i).some((m) => m.classe === 'rua' && p.s.some((s) => invasaoNaMancha(s, m.poli) > FOLGA)) && !naCalcada(p.r, q.i)) por('atencao', `${P} está no meio da rua.`, p, q, p.i.x, p.i.z); return; }
      if (q.i.tipo === 'ligacao' && !q.s.length) { if (p.s.some((s) => bateNoChao(s, q.r))) por('atencao', `${P} está em cima de ${Q}.`, p, q, x, z); return; }
      const choque = p.s.flatMap((s) => q.s.filter((o) => bate(s, o)).map((o) => [s, o] as const))[0];
      if (!choque) return;
      const [s, o] = choque, cx = (Math.max(s.x0, o.x0) + Math.min(s.x1, o.x1)) / 2, cz = (Math.max(s.z0, o.z0) + Math.min(s.z1, o.z1)) / 2;
      por('atencao', tq === 'movel' ? `${P} e ${Q} ocupam o mesmo lugar.` : tq === 'edificio' ? `${P} atravessa a parede de ${Q}.` : `${P} bate numa peça de ${Q}.`, p, q, cx, cz);
      return;
    }
    if (!toca) return;
    if (tp === 'ligacao') {
      if (tq === 'rua' || (ehMancha(q.i) && manchas(q.i).some((m) => m.classe === 'rua' && invasaoNaMancha(p.r, m.poli) > FOLGA))) por('problema', `${P} está no meio da rua.`, p, q, x, z);
      else if (tq === 'ligacao') por('problema', `${P} e ${Q} ocupam o mesmo lugar.`, p, q, x, z);
      else if (tq === 'edificio' && q.s.some((s) => bateNoChao(s, p.r) && s.y1 > base(p.i) + 0.4 && s.y0 < base(p.i) + 1)) por('atencao', `${P} atravessa a parede de ${Q}.`, p, q, x, z);
      return;
    }
    if (ehMancha(p.i) || ehMancha(q.i)) { chaoCurvo(p, q); return; }
    if (construcao(p.i) && construcao(q.i) && (andarDe(p.i) || andarDe(q.i))) { if (p.s.some((s) => q.s.some((o) => bate(s, o)))) por('atencao', `${P} atravessa a parede de ${Q}.`, p, q, x, z); return; }
    if (construcao(p.i) && construcao(q.i)) por('problema', `${P} e ${Q} ocupam o mesmo lugar, num trecho de ${metros(w)} por ${metros(d)}.`, p, q, x, z);
    else if (construcao(p.i) && tq === 'rua') por('problema', `${P} invade a rua em ${metros(Math.min(w, d))}.`, p, q, x, z);
    else if (construcao(p.i) && tq === 'calcada') { if (!dentro(p.r, q.r)) por('atencao', `${P} avança ${metros(Math.min(w, d))} sobre a calçada.`, p, q, x, z); }
    else if (tp === 'calcada' && tq === 'rua') por('atencao', `${P} e rua ocupam o mesmo lugar, num trecho de ${metros(w)} por ${metros(d)}. A calçada aparece por cima.`, p, q, x, z);
  }
  /** Construção ou calçada reta contra rua em curva ou cruzamento, pedaço por pedaço. */
  function chaoCurvo(p: Ficha, q: Ficha): void {
    if (!ehMancha(q.i) && !ehMancha(p.i)) return; const P = aspas(p.i, mapa); let fundo = { rua: 0, calcada: 0 }, onde = { x: p.i.x, z: p.i.z };
    if (!construcao(p.i)) { // calçada reta que entra na rua de uma curva
      const [c, v] = p.i.tipo === 'calcada' ? [p, q] : q.i.tipo === 'calcada' ? [q, p] : [null, null]; if (!c || !ehMancha(v.i) || v.i.tipo === 'cruzamento') return;
      const ruim = manchas(v.i).find((m) => m.classe === 'rua' && invasaoNaMancha(c.r, m.poli) > 0.3); if (ruim) { const r = caixaDosPontos(ruim.poli); por('atencao', `${aspas(c.i, mapa)} e rua ocupam o mesmo lugar. A calçada aparece por cima.`, c, v, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); } return;
    }
    for (const m of manchasDoChao(q.i as Via | Cruzamento)) if (m.classe !== 'faixa') { const f = invasaoNaMancha(p.r, m.poli) <= FOLGA ? 0 : q.i.tipo === 'via' ? fundura(quadra(p.r), m.poli, m.poli[1], m.poli[2]) : invasaoNaMancha(p.r, m.poli); if (f > fundo[m.classe]) { fundo = { ...fundo, [m.classe]: f }; if (m.classe === 'rua' || !fundo.rua) { const r = caixaDosPontos(m.poli); onde = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }; } } }
    if (fundo.rua > FOLGA && !(q.i.tipo === 'cruzamento' && !passaDaCalcada(p.r, q.i))) por('problema', `${P} invade a rua em ${metros(fundo.rua)}.`, p, q, onde.x, onde.z); else if (fundo.calcada > FOLGA) por('atencao', `${P} avança ${metros(fundo.calcada)} sobre a calçada.`, p, q, onde.x, onde.z);
  }
}
/** A construção chega ao asfalto do cruzamento, além da esquina? */
const passaDaCalcada = (r: Ret, c: Cruzamento) => { const l = c.largura / 2 - 0.02; return invasao(r, { x0: c.x - l, x1: c.x + l, z0: c.z - l - c.calcada, z1: c.z + l + c.calcada }).some((v) => v > FOLGA) || invasao(r, { x0: c.x - l - c.calcada, x1: c.x + l + c.calcada, z0: c.z - l, z1: c.z + l }).some((v) => v > FOLGA); };
const bateNoChao = (a: Ret, b: Ret) => { const [x, z] = invasao(a, b); return x > FOLGA && z > FOLGA; };
const bate = (a: Solido, b: Solido) => bateNoChao(a, b) && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > FOLGA;
const peso = (i: Item) => (i.tipo === 'movel' ? 5 : i.tipo === 'ligacao' ? 4 : construcao(i) ? 3 : i.tipo === 'calcada' ? 2 : 1);
/** De que andar a que andar a peça vai. Só quem divide algum pode bater. */
const faixa = (i: Item): [number, number] => (i.tipo === 'edificio' ? [0, andaresDe(i)] : i.tipo === 'ligacao' ? [andarDe(i), i.forma === 'elevador' ? ateDe(i) : Math.max(andarDe(i), ateDe(i) - 1)] : [andarDe(i), andarDe(i)]);
const mesmoNivel = (a: Item, b: Item): boolean => { const [p, q] = faixa(a), [r, s] = faixa(b); return p <= s && r <= q; };
const cantos = (r: Ret) => [[r.x0 + 0.05, r.z0 + 0.05], [r.x1 - 0.05, r.z0 + 0.05], [r.x1 - 0.05, r.z1 - 0.05], [r.x0 + 0.05, r.z1 - 0.05], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]] as const;
const todaNaRua = (r: Ret, i: Via | Cruzamento) => cantos(r).every(([x, z]) => manchas(i).some((m) => m.classe === 'rua' && dentroDaMancha(m.poli, x, z)));
/** No cruzamento a rua passa por baixo das esquinas: em cima da calçada dele não é no meio da rua. */
const naCalcada = (r: Ret, i: Via | Cruzamento) => i.tipo === 'cruzamento' && cantos(r).every(([x, z]) => manchas(i).some((m) => m.classe === 'calcada' && dentroDaMancha(m.poli, x, z)));

const DE_ONDE = { calcada: 'uma calçada', rua: 'uma rua', borda: 'a borda do terreno' } as const;

/** Portas que não abrem, não levam a lugar nenhum ou ninguém alcança. */
export function entradas(mapa: Mapa, m: Malha): Aviso[] {
  const alturas = alturasDe(mapa), saida: Aviso[] = [], porId = new Map(mapa.itens.map((i) => [i.id, i])), t = m.limite;
  const nome = (id: string | null) => { const i = id ? porId.get(id) : undefined; return i ? aspas(i, mapa) : 'um obstáculo'; };
  for (const i of mapa.itens) {
    if (!construcao(i)) continue;
    const eu = aspas(i, mapa), portas = passagens(i, mapa), mod = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined;
    if (i.tipo === 'edificio' && !portas.length) { saida.push({ id: `e:${i.id}:sem`, nivel: 'problema', grupo: 'entrada', texto: `${eu} não tem entrada.`, itens: [i.id], x: i.x, z: i.z }); continue; }
    for (const p of portas) { const motivo = conferir(p, i.tipo === 'edificio'); if (motivo) saida.push({ id: `e:${i.id}:${p.indice}`, nivel: 'problema', grupo: 'entrada', texto: `${portas.length > 1 ? `Entrada ${p.indice + 1}` : 'A entrada'} de ${eu} ${motivo}`, itens: [i.id], x: p.x, z: p.z }); }
    mod?.pontos.forEach((p, k) => {
      const [x, z] = paraFora(i, p.x, p.z), casa = pegada(i, mapa), interno = contem(casa, x, z);
      // Ponto em cima de uma cadeira ou rente ao balcão vale se der para chegar ao lado dele, sem contar quem está do outro lado da parede.
      if (m.livrePerto(x, z, 0.8, (c) => m.publicas.has(m.regiao[c]) && (!interno || contem(casa, ...m.centro(c))), andarDe(i)) < 0) saida.push({ id: `e:${i.id}:ponto${k}`, nivel: 'atencao', grupo: 'entrada', texto: `Ninguém chega ao ponto “${p.uso}” de ${eu}.`, itens: [i.id], x, z });
    });
  }
  return saida;

  /** Altura do piso em que a passagem abre. */
  function piso(p: Passagem): number { const i = porId.get(p.item)!; return alturas.de(i) + (i.tipo === 'edificio' ? p.andar * i.altura : 0); }
  /** Amostras ao longo do vão, de um lado da parede. */
  function lado(p: Passagem, longe: number): { celulas: number[]; pontos: [number, number][] } {
    const meio = Math.max(0, p.largura / 2 - 0.3), n = Math.max(1, Math.ceil((meio * 2) / 0.2)), pontos: [number, number][] = [];
    for (let k = 0; k <= n; k++) { const u = -meio + (meio * 2 * k) / n; pontos.push([p.x + p.nx * longe + p.nz * u, p.z + p.nz * longe + p.nx * u]); }
    return { pontos, celulas: pontos.map(([x, z]) => m.naAltura(x, z, piso(p))).filter((c) => c >= 0 && m.livre[c]) };
  }
  function conferir(p: Passagem, oca: boolean): string | null {
    const fora = lado(p, 0.45);
    if (p.largura < PORTA_MINIMA) return `é estreita demais: ${metros(p.largura)}. Precisa de ${metros(PORTA_MINIMA)}.`;
    if (fora.pontos.every(([x, z]) => x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1)) return 'abre para fora do terreno.';
    const vizinhos = fora.pontos.filter(([x, z]) => m.indice(x, z) >= 0);
    if (m.y && vizinhos.every(([x, z]) => m.naAltura(x, z, piso(p)) < 0)) { const [x, z] = vizinhos[vizinhos.length >> 1], d = piso(p) - alturas.terreno(x, z); return `${p.andar ? `do ${p.andar}º andar ` : ''}fica ${metros(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} do chão de fora. Ponha uma escada ou acerte o terreno.`; }
    if (!fora.celulas.length) { const [x, z] = fora.pontos[fora.pontos.length >> 1]; return `está tapada do lado de fora por ${nome(barra(fora.pontos, p) ?? m.quemBarra(x, z, undefined, undefined, piso(p)))}.`; }
    const chega = fora.celulas.filter((c) => m.publicas.has(m.regiao[c]));
    if (!chega.length) return `não tem caminho até ${DE_ONDE[m.referencia]}.`;
    if (!oca) return null;
    const dentroDela = lado(p, -PAREDE - 0.45);
    if (!dentroDela.celulas.length) return `está tapada do lado de dentro por ${nome(barra(dentroDela.pontos, p))}.`;
    const regioes = new Set(chega.map((c) => m.regiao[c]));
    return dentroDela.celulas.some((c) => regioes.has(m.regiao[c])) ? null : `está com o vão tapado por ${nome(barra(lado(p, -PAREDE / 2).pontos, p))}.`;
  }
  function barra(pontos: [number, number][], p: Passagem): string | null { for (const [x, z] of pontos) { const q = m.quemBarra(x, z, undefined, p.item, piso(p)); if (q) return q; } return null; }
}

export function analisar(mapa: Mapa, m: Malha): Aviso[] {
  const nivel = { problema: 0, atencao: 1 };
  return [...entradas(mapa, m), ...niveis(mapa, m), ...sobreposicoes(mapa)].sort((a, b) => nivel[a.nivel] - nivel[b.nivel]);
}
