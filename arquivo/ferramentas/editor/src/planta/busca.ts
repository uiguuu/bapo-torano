import { camada, portaOcupa, porNaParede } from '../modelo/acoes.ts';
import { comprimento, contem, LADOS, NORMAL, paraDentro, pegada, retDoTerreno, unir } from '../modelo/geometria.ts';
import { retDaParede } from '../analise/solidos.ts';
import { sobreposicoes } from '../analise/avisos.ts';
import type { PortaEscolhida } from '../app/loja.ts';
import type { Edificio, Item, Lado, Mapa, Porta, Ret } from '../modelo/tipos.ts';

/** Perguntas da planta: o que está sob o ponteiro, em que parede cabe uma porta, onde encaixa. */

export function itemEm(mapa: Mapa, x: number, z: number, folga = 0): Item | null {
  let melhor: Item | null = null;
  for (const i of mapa.itens) if (contem(pegada(i, mapa), x, z, i.tipo === 'movel' ? folga : 0) && (!melhor || camada(i) >= camada(melhor))) melhor = i;
  return melhor;
}
/** Porta de edifício sob o ponteiro, contando a seta desenhada do lado de fora. */
export function portaEm(mapa: Mapa, x: number, z: number, folga: number): PortaEscolhida | null {
  for (const e of mapa.itens) {
    if (e.tipo !== 'edificio' || !contem(pegada(e, mapa), x, z, 0.7)) continue;
    const [lx, lz] = paraDentro(e, x, z);
    const indice = e.portas.findIndex((p) => { const r = retDaParede(e, p.lado, p.posicao - p.largura / 2, p.posicao + p.largura / 2), [nx, nz] = NORMAL[p.lado], f = Math.min(folga, 0.25); return contem({ x0: r.x0 + Math.min(0, nx * 0.6), x1: r.x1 + Math.max(0, nx * 0.6), z0: r.z0 + Math.min(0, nz * 0.6), z1: r.z1 + Math.max(0, nz * 0.6) }, lx, lz, f); });
    if (indice >= 0) return { item: e.id, indice };
  }
  return null;
}
export interface LugarDePorta { edificio: Edificio; porta: Porta; serve: boolean }
/** Parede mais próxima do ponteiro onde a porta caberia. */
export function paredePerto(mapa: Mapa, x: number, z: number, largura: number, encaixar: (v: number) => number, so?: PortaEscolhida, alcance = 1.5): LugarDePorta | null {
  let melhor: LugarDePorta | null = null, menor = alcance;
  for (const e of mapa.itens) {
    if (e.tipo !== 'edificio' || (so && e.id !== so.item) || (!so && !contem(pegada(e, mapa), x, z, alcance))) continue;
    const [lx, lz] = paraDentro(e, x, z);
    for (const lado of LADOS as Lado[]) {
      const [nx, nz] = NORMAL[lado], ao = nx ? lz : lx, longe = Math.abs(nx ? lx - (nx * e.largura) / 2 : lz - (nz * e.profundidade) / 2), fora = Math.max(0, Math.abs(ao) - comprimento(e, lado) / 2), d = Math.hypot(longe, fora);
      if (d >= (so && !melhor ? Infinity : menor)) continue;
      const porta = porNaParede(e, lado, encaixar(ao), largura); if (!porta) continue;
      menor = d; melhor = { edificio: e, porta, serve: !portaOcupa(e, porta, so?.indice ?? -1) };
    }
  }
  return melhor;
}
/** A peça que está para ser posta bate em algo? Só olha a vizinhança dela. */
export function atrapalha(mapa: Mapa, novo: Item): boolean {
  const r = pegada(novo, mapa), id = '\0novo', perto = mapa.itens.filter((i) => { const q = pegada(i, mapa); return q.x0 - 2 < r.x1 && q.x1 + 2 > r.x0 && q.z0 - 2 < r.z1 && q.z1 + 2 > r.z0; });
  return sobreposicoes({ ...mapa, itens: [...perto, { ...novo, id }] }).some((a) => a.itens.includes(id));
}
export function tudo(mapa: Mapa): Ret { return unir([retDoTerreno(mapa), ...mapa.itens.map((i) => pegada(i, mapa))])!; }
