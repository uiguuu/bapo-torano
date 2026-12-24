import { camada, porNaParede, vaoOcupado, type Que } from '../modelo/acoes.ts';
import { andaresDe, aparece } from '../modelo/alturas.ts';
import { LIMITES } from '../modelo/limites.ts';
import { dentroDaMancha, ehMancha, manchas } from '../modelo/manchas.ts';
import { comprimento, contem, LADOS, NORMAL, paraDentro, pegada, retDoTerreno, unir } from '../modelo/geometria.ts';
import { retDaParede } from '../analise/solidos.ts';
import { sobreposicoes } from '../analise/avisos.ts';
import type { PortaEscolhida } from '../app/loja.ts';
import type { Edificio, Item, Lado, Mapa, Ret, Vao } from '../modelo/tipos.ts';

/** Perguntas da planta: o que está sob o ponteiro, em que parede cabe uma porta, onde encaixa. */

/** Só acha o que aparece no piso que se está olhando. */
export function itemEm(mapa: Mapa, x: number, z: number, folga = 0, andar = 0, so = false): Item | null {
  let melhor: Item | null = null;
  for (const i of mapa.itens) if (contem(pegada(i, mapa), x, z, i.tipo === 'movel' ? folga : 0) && (!melhor || camada(i) >= camada(melhor)) && aparece(i, mapa, andar, so) && (!ehMancha(i) || manchas(i).some((m) => dentroDaMancha(m.poli, x, z)))) melhor = i;
  return melhor;
}
/** Porta, janela ou marca de parede sob o ponteiro, contando a seta desenhada do lado de fora da porta. Janela automática não conta. */
export function portaEm(mapa: Mapa, x: number, z: number, folga: number, andar = 0): PortaEscolhida | null {
  for (const e of mapa.itens) {
    if (e.tipo !== 'edificio' || !contem(pegada(e, mapa), x, z, 0.7)) continue;
    const [lx, lz] = paraDentro(e, x, z);
    for (const que of ['portas', 'janelas', 'quebras'] as const) { const fora = que === 'portas' ? 0.6 : 0, indice = (e[que] ?? []).findIndex((p) => { if ((p.andar ?? 0) !== andar) return false; const r = retDaParede(e, p.lado, p.posicao - p.largura / 2, p.posicao + p.largura / 2), [nx, nz] = NORMAL[p.lado], f = Math.min(folga, 0.25); return contem({ x0: r.x0 + Math.min(0, nx * fora), x1: r.x1 + Math.max(0, nx * fora), z0: r.z0 + Math.min(0, nz * fora), z1: r.z1 + Math.max(0, nz * fora) }, lx, lz, f); });
    if (indice >= 0) return { item: e.id, indice, ...(que !== 'portas' && { que }) }; }
  }
  return null;
}
const MINIMA = { portas: 'porta', janelas: 'janela', quebras: 'quebra' } as const;
export interface LugarDePorta { edificio: Edificio; porta: Vao; que: Que; serve: boolean }
/** Parede mais próxima do ponteiro onde a porta caberia. */
export function paredePerto(mapa: Mapa, x: number, z: number, largura: number, encaixar: (v: number) => number, so?: PortaEscolhida, alcance = 1.5, andar = 0, que: Que = 'portas'): LugarDePorta | null {
  let melhor: LugarDePorta | null = null, menor = alcance;
  for (const e of mapa.itens) {
    if (e.tipo !== 'edificio' || (so && e.id !== so.item) || andar >= andaresDe(e) || (!so && !contem(pegada(e, mapa), x, z, alcance))) continue;
    const [lx, lz] = paraDentro(e, x, z);
    for (const lado of LADOS as Lado[]) {
      const [nx, nz] = NORMAL[lado], ao = nx ? lz : lx, longe = Math.abs(nx ? lx - (nx * e.largura) / 2 : lz - (nz * e.profundidade) / 2), fora = Math.max(0, Math.abs(ao) - comprimento(e, lado) / 2), d = Math.hypot(longe, fora);
      if (d >= (so && !melhor ? Infinity : menor)) continue;
      const porta = porNaParede(e, lado, encaixar(ao), largura, andar, LIMITES[MINIMA[que]][0]); if (!porta) continue;
      menor = d; melhor = { edificio: e, porta, que, serve: !vaoOcupado(e, que, porta, so?.indice ?? -1) };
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
