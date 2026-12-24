import type { Carro } from '../ambiente/carro.ts';
import { viaDe } from '../ambiente/faixa.ts';
import type { Via } from '../bairro/tipos.ts';
import { cosseno, sen } from '../contas.ts';
import type { Mundo } from '../mundo.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, type Ponto } from '../util.ts';

/** Quem está em qual banco. Uma pessoa só está num carro se os dois lados concordam: o carro guarda o id no lugar, e a pessoa está no estado 'embarcado'. */

/** Ligação de uma pessoa com um carro. É a mesma pessoa de sempre, com nome, vida e pontos: nada é copiado. */
export interface Carona {
  /** Carro em que está e banco, ou -1. */ em: number; lugar: number;
  /** Carro que está indo buscar, com o banco já guardado, ou -1. */ quer: number;
  fase: 'fora' | 'entrando' | 'dentro' | 'saindo';
  /** De onde veio ou para onde vai, a pé, enquanto a porta está aberta. */ x: number; z: number;
  /** Desceu assustada: sai correndo em vez de voltar à rotina. */ susto: boolean;
}
export const aPe = (): Carona => ({ em: -1, lugar: -1, quer: -1, fase: 'fora', x: 0, z: 0, susto: false });

/** Metros à frente e à direita do meio do carro. O primeiro é o do motorista. */
export const LUGARES: readonly { f: number; l: number }[] = [{ f: 0.3, l: -0.37 }, { f: 0.3, l: 0.37 }, { f: -0.62, l: -0.37 }, { f: -0.62, l: 0.37 }];
/** Altura do assento acima do asfalto e segundos para passar pela porta. */
export const BANCO = 0.34, PORTA = { entra: 0.55, sai: 0.5, pressa: 0.32 } as const;
/** Vagas do lado de lá da rua, entre os carros que nunca saem do lugar e longe da faixa e dos botijões. Os x são o meio do carro, com espaço na frente e atrás para entrar e sair de bico. */
export const VAGAS = { z: 11.4, x: [-17.8, -2, 3.9, 17.6] as readonly number[] } as const;
export const vagasDe = (v: Via) => (v.vagas ? { z: VAGAS.z + (v.dz ?? 0), x: v.vagas } : VAGAS);
/** Carros a mais que a via da versão 6, porque alguns ficam parados à espera de motorista. */
export const CARROS_A_MAIS = 1;

export function noCarro(c: Carro, f: number, l: number): Ponto { const s = sen(c.dir), k = cosseno(c.dir); return { x: c.x + s * f - k * l, z: c.z + k * f + s * l }; }
export const ocupado = (c: Carro) => c.lugares.some((id) => id >= 0);
/** Quem está sentado neste banco, já com a porta fechada. */
export const sentadoEm = (m: Mundo, c: Carro, lugar: number): Pessoa | null => { const p = m.pessoas[c.lugares[lugar]]; return p && p.carona.em === c.id && p.carona.fase === 'dentro' ? p : null; };
/** Deu a volta no quarteirão e ainda não reapareceu: está no jogo, mas não há o que desenhar. */
export const dandoAVolta = (m: Mundo, p: Pessoa) => p.carona.em >= 0 && m.carros[p.carona.em].estado === 'fora';
export const motorista = (m: Mundo, c: Carro) => sentadoEm(m, c, 0);
/** Apoiado nas quatro rodas? */
export const emPe = (c: Carro) => c.vtomb === 0 && cosseno(c.tomb) > 0.95;
/** Dá para ligar e sair com ele? Carro amassado anda; tombado, em chamas ou atravessado, não. */
export function dirigivel(m: Mundo, c: Carro): boolean {
  const dz = viaDe(m, c).dz ?? 0;
  return c.tipo === 'comum' && c.estado === 'parado' && c.tEstoura === Infinity && emPe(c) && sen(c.dir) > 0.35 && c.z > 7.2 + dz && c.z < 12.8 + dz && !m.chamas.some((f) => Math.abs(f.x - c.x) < 2.6 && Math.abs(f.z - c.z) < 2.2);
}
/** Outro carro parado logo à frente do bico, dos dois lados da pista? Numa vaga sempre dá para sair de lado. */
export function fechado(m: Mundo, c: Carro): boolean {
  const dz = viaDe(m, c).dz ?? 0; return c.vaga < 0 && m.carros.some((o) => o !== c && o.estado !== 'fora' && o.estado !== 'andando' && o.x > c.x && o.x < c.x + 5 && o.z > 6.6 + dz && o.z < 11 + dz);
}
export function largarLugar(c: Carro, p: Pessoa): void { const i = c.lugares.indexOf(p.id); if (i >= 0) c.lugares[i] = -1; p.carona.em = p.carona.lugar = p.carona.quer = -1; p.carona.fase = 'fora'; }

/** Pontos de pé ao lado das portas em que cabe um corpo, do melhor para o pior. Em volta de um carro batido, tenta também a frente e a traseira. */
const LADOS: readonly [f: number, l: number][] = [[0.1, 1.32], [-0.7, 1.32], [0.1, -1.32], [-0.7, -1.32], [0.9, 1.4], [0.9, -1.4], [-2.3, 0], [2.3, 0], [-1.6, 1.5], [-1.6, -1.5]];
export function aoLado(m: Mundo, c: Carro, perto?: Ponto): Ponto | null {
  const l = m.planta.limite, y = m.chao(c.x, c.z); let melhor: Ponto | null = null, nota = Infinity;
  LADOS.forEach(([f, d], i) => {
    const q = noCarro(c, f, d); if (q.x < l.x0 + 0.4 || q.x > l.x1 - 0.4 || q.z < l.z0 + 0.4 || q.z > l.z1 - 0.4 || Math.abs(m.chao(q.x, q.z) - y) > 0.9 || !m.passa(c.x, c.z, q.x, q.z)) return;
    if (m.planta.fixosPerto(q.x, q.z).some((r) => q.x > r.x0 - 0.3 && q.x < r.x1 + 0.3 && q.z > r.z0 - 0.3 && q.z < r.z1 + 0.3) || m.carros.some((o) => o !== c && o.estado !== 'fora' && Math.abs(o.x - q.x) < 2.2 && Math.abs(o.z - q.z) < 1.1)) return;
    const n = i * 0.3 + (perto ? dist(perto, q) : 0); if (n < nota) { nota = n; melhor = q; }
  });
  return melhor;
}
