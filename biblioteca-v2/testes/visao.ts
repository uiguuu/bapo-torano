import { planta } from '../src/base/rotas.ts';
import { MORADOR, type Lado, type Modulo } from '../src/base/tipos.ts';

/**
 * Quanto do interior a câmera do jogo enxerga. De cada lugar onde alguém pode ficar de pé sai uma linha
 * da altura do rosto até a câmera; se uma caixa sem transparência corta a linha, o rosto está tapado.
 * quartos: em que quarto de volta o módulo foi posto no mapa.
 */
const YAW = 0.36, PITCH = 0.7, ROSTO = MORADOR.altura * 0.74;
export function visto(m: Modulo, quartos: number, { recorte = false, vidroOpaco = false } = {}): number {
  const a = YAW - (quartos * Math.PI) / 2, d = [Math.sin(a) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(a) * Math.cos(PITCH)], chao = planta(m);
  const tapa: Record<Lado, boolean> = { fundo: d[2] < -0.18, frente: d[2] > 0.18, direita: d[0] > 0.18, esquerda: d[0] < -0.18 };
  const caixas = m.pecas.filter((p) => (vidroOpaco || p.opacidade === undefined) && !(recorte && p.corte && tapa[p.corte]) && p.y + p.altura / 2 > ROSTO);
  let total = 0, livre = 0;
  for (let x = -m.largura / 2 + 0.3; x < m.largura / 2; x += 0.3) for (let z = -m.profundidade / 2 + 0.3; z < m.profundidade / 2; z += 0.3) {
    if (!chao.chega(x, z)) continue; total++; const o = [x, ROSTO, z];
    if (!caixas.some((p) => { let t0 = 0, t1 = 1e9; const c = [p.x, p.y, p.z], s = [p.largura / 2, p.altura / 2, p.profundidade / 2]; for (let e = 0; e < 3; e++) { const u = (c[e] - s[e] - o[e]) / d[e], v = (c[e] + s[e] - o[e]) / d[e]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1; })) livre++;
  }
  return livre / total;
}
