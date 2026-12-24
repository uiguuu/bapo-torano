import type { Ferramenta } from '../app/loja.ts';
import { ligacaoNova, VAO_NOVO, type Que } from '../modelo/acoes.ts';
import { alturasDe } from '../modelo/alturas.ts';
import { paraFora } from '../modelo/geometria.ts';
import { pontosNoMapa } from '../modelo/manchas.ts';
import type { Cruzamento, Forma, Giro, Ligacao, Mapa, Ponto, PontoNoAndar, Vao, Via } from '../modelo/tipos.ts';
import type { Olho } from './olho.ts';

/** Peças que nascem sabendo o que têm em volta. */

/** Que lista da parede cada ferramenta mexe. */
export const LISTA_DA_FERRAMENTA: Partial<Record<Ferramenta['tipo'], Que>> = { entrada: 'portas', janela: 'janelas', quebra: 'quebras' };
export const vaoNovo = (que: Que, p: Vao): Vao => (que === 'portas' ? p : { ...p, ...VAO_NOVO[que] });

/** Escada, rampa ou elevador no ponto. Dentro de um prédio, sobe para o próximo piso; na rua, vai para o prédio encostado no topo ou só vence o desnível. */
export function ligacaoPara(mapa: Mapa, forma: Forma, p: Ponto, giro: Giro, andar: number): Ligacao {
  const a = alturasDe(mapa), de = a.ate(p.x, p.z, andar).andar, casa = a.plataformaEm(p.x, p.z, de);
  if (casa) { const l = ligacaoNova(forma, p.x, p.z, giro, de, Math.min(casa.pisos - 1, de + 1)); return comFolga(l, casa.pe); }
  const l = ligacaoNova(forma, p.x, p.z, giro, 0, 0), [tx, tz] = paraFora(l, 0, -l.profundidade / 2 - 0.4), vizinha = a.plataformaEm(tx, tz, 1, 0.3), pe = a.terreno(...paraFora(l, 0, l.profundidade / 2 + 0.3));
  if (vizinha) for (let k = 1; k < vizinha.pisos; k++) { const sobe = vizinha.base + k * vizinha.pe - pe; if (sobe > 1 && sobe < 4.5) return comFolga({ ...l, ate: k }, sobe); }
  return l;
}
/** Comprida o bastante para não nascer íngreme. */
const comFolga = (l: Ligacao, sobe: number): Ligacao => { const min = l.forma === 'escada' ? sobe / 0.85 : l.forma === 'rampa' ? sobe / 0.34 : 0; return { ...l, profundidade: Math.max(l.profundidade, Math.ceil(min * 2) / 2) }; };
export const cruzamentoNovo = (x: number, z: number, giro: Giro): Cruzamento => ({ id: '', tipo: 'cruzamento', x, z, giro, largura: 6, calcada: 2, raio: 1.5, piso: 'asfalto', bracos: ['frente', 'direita', 'fundo', 'esquerda'], faixas: true });
/** Ponto no piso que se está olhando, se ele existe ali; senão, no que estiver embaixo. */
export function noAndar(mapa: Mapa, p: Ponto, andar: number): PontoNoAndar { const n = andar ? alturasDe(mapa).ate(p.x, p.z, andar).andar : 0; return n ? { x: p.x, z: p.z, andar: n } : { x: p.x, z: p.z }; }
/** Ponto de uma rua em curva sob o ponteiro. */
export function noEm(v: Via | null, olho: Olho, px: number, py: number): number { if (!v) return -1; let melhor = -1, d = 11; pontosNoMapa(v).forEach(([x, z], k) => { const [a, b] = olho.naTela(x, z), q = Math.hypot(a - px, b - py); if (q < d) { d = q; melhor = k; } }); return melhor; }
