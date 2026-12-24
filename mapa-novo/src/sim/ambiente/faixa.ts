import { arco } from '../contas.ts';
import { deitado, vivo } from '../estados.ts';
import type { Via } from '../bairro/tipos.ts';
import type { Mundo } from '../mundo.ts';
import { DT, TRANSITO as C } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { lim } from '../util.ts';
import type { Carro } from './carro.ts';

/** O que o motorista enxerga na frente e por que lado resolve passar. */

const DO_QUARTEIRAO: Via = { pista: C.pista, velocidade: C.velocidade, intervalo: C.intervalo, carros: 1 };
/** Todas as avenidas do mapa. Quase sempre é uma só. */
export const viasDe = (m: Mundo): readonly Via[] => m.planta.vias ?? [m.planta.via ?? DO_QUARTEIRAO];
/** A avenida deste carro: a da faixa que ele escolheu por último. Batido ou não, ele nunca muda de avenida. */
export function viaDe(m: Mundo, c?: Carro): Via {
  const { vias } = m.planta; if (!vias || !c) return m.planta.via ?? DO_QUARTEIRAO;
  return vias.reduce((a, b) => (Math.abs(b.pista - c.faixa) < Math.abs(a.pista - c.faixa) ? b : a));
}
export const mesmaVia = (m: Mundo, a: Carro, b: Carro) => !m.planta.vias || viaDe(m, a) === viaDe(m, b);

/** Até aqui do meio da pista, a pessoa está na frente do carro. Quem espera, espera fora disso, senão os dois ficam se olhando para sempre. */
export const NA_FRENTE = C.raio + 0.42;
/** Tanto tempo parado por causa de um móvel ou de um corpo no asfalto, e o motorista empurra com o para-choque. */
const PACIENCIA = 6, EMPURRANDO = 1.6;

/** Já esperou 2 s: por 4 s quem está na calçada é que dá a vez. Depois passam as pessoas, e assim por diante, porque o que segura o carro pode nunca sair da frente. */
export const minhaVez = (c: Carro) => c.tipo === 'bombeiros' || c.tBloqueado % 8 > 2 && c.tBloqueado % 8 < 6;

/** Nem correndo ou voando alguém entra na pista vindo de mais longe que isto no tempo que o motorista prevê. */
const LONGE_DA_PISTA = 30;
/** Espaço livre até o primeiro obstáculo numa faixa e quem é, contando quem está a ponto de entrar nela. imovel: não vai sair dali sozinho. */
export interface Livre { d: number; quem: Pessoa | null; imovel: boolean; movel: boolean }
export function livre(m: Mundo, c: Carro, pista = c.faixa): Livre {
  const v = Math.max(1, c.vx), r: Livre = { d: 99, quem: null, imovel: false, movel: false };
  for (const p of m.pessoas) {
    const dx = p.x - c.x - C.frente; if (dx < -0.6 || dx > 14 || Math.abs(p.z - pista) > LONGE_DA_PISTA || p.estado === 'embarcado' || p.y - m.chao(p.x, p.z) > 1) continue;
    const t = Math.min(1.1, Math.max(0, dx) / v), z = p.z + p.vz * t, agora = Math.abs(p.z - pista) < NA_FRENTE, depois = Math.abs(z - pista) < NA_FRENTE || (p.z - pista) * (z - pista) < 0;
    if ((agora || (depois && !minhaVez(c))) && dx - p.raio < r.d) { r.d = dx - p.raio; r.quem = p; r.imovel = deitado(p); }
  }
  for (const o of m.objetos) {
    if (o.tipo === 'garrafa' || o.estado === 'mao' || o.estado === 'voando' || o.estado === 'quebrada') continue;
    const dx = o.x - c.x - C.frente; if (dx > -0.6 && dx < 14 && Math.abs(o.z - pista) < C.raio + o.raio && dx - o.raio < r.d) { r.d = dx - o.raio; r.imovel = r.movel = true; }
  }
  for (const o of m.rodados) {
    const dx = o.x - c.x - C.frente; if (dx > -0.6 && dx < 14 && Math.abs(o.z - pista) < C.raio + 0.4 && dx - 0.4 < r.d) { r.d = dx - 0.4; r.quem = o.ocupante >= 0 ? m.pessoas[o.ocupante] : null; r.movel = o.ocupante < 0; r.imovel = r.movel; }
  }
  for (const o of m.carros) {
    const dx = o.x - c.x - C.frente * 2; if (o !== c && o.estado !== 'fora' && dx > -C.frente && dx < 14 && Math.abs(o.z - pista) < C.raio * 2.1 && dx < r.d) { r.d = dx; r.quem = null; r.imovel = o.estado === 'parado' || o.estado === 'queimado'; r.movel = false; }
  }
  return r;
}

/** Tanto tempo parado atrás de algo que não vai sair dali, e o motorista tenta também rente à guia, tantos metros para fora da pista. */
const SEM_SAIDA = 3, RENTE = 0.6, CABE = 3;
/** Um corpo no meio da rua fecha as duas faixas por um palmo. Antes de empurrar, tenta passar sem encostar. */
function passarRente(m: Mundo, c: Carro, l: Livre): Livre {
  const { pista, contorno = pista } = viaDe(m, c); let melhor = l;
  for (const z of [pista, contorno, pista - RENTE]) {
    if (z === c.faixa) continue;
    const la = livre(m, c, z); if (la.d > melhor.d + (melhor === l ? CABE : 0)) { melhor = la; c.faixa = z; }
  }
  return melhor;
}

/** Corpo no chão, mesa ou carro batido na pista: passa pelo outro lado se der, e volta depois. */
export function escolherFaixa(m: Mundo, c: Carro, l: Livre): Livre {
  const { pista, contorno } = viaDe(m, c);
  if (contorno === undefined || c.manobra || c.destino >= 0) return l; // quem vai estacionar já escolheu por onde
  if (m.planta.vias && m.tick % 12 === 0 && l.imovel && c.tBloqueado > SEM_SAIDA) return passarRente(m, c, l);
  if (m.tick % 12 === 0) {
    const outra = c.faixa === pista ? contorno : pista, la = livre(m, c, outra);
    if (c.faixa === pista ? l.imovel && l.d < 10 && la.d > l.d + 5 : la.d > 9 && !m.carros.some((o) => o !== c && o.estado !== 'fora' && Math.abs(o.x - c.x) < 4)) { c.faixa = outra; return la; }
  }
  return l;
}

/** Quanto pode andar agora, já contando a paciência com um móvel caído e, onde há mais de uma avenida, com um corpo que não vai sair dali. */
export function velocidadeSegura(m: Mundo, c: Carro, l: Livre): number {
  const { velocidade, contorno } = viaDe(m, c);
  if (contorno !== undefined && (l.movel || (m.planta.vias && l.quem && !vivo(l.quem))) && c.tBloqueado > PACIENCIA) return EMPURRANDO;
  return Math.min(velocidade, Math.sqrt(2 * C.freio * 0.8 * Math.max(0, l.d - 0.5)), c.parar < Infinity ? Math.sqrt(2 * C.freio * 0.5 * Math.max(0, c.parar - c.x)) : Infinity);
}

/** Escorrega para a faixa escolhida enquanto anda e aponta o bico para onde vai. */
export function seguirFaixa(m: Mundo, c: Carro): void {
  if (viaDe(m, c).contorno === undefined) return;
  const vira = c.manobra ? 1 : 0.5; c.vz = lim((c.faixa - c.z) * 2.2, -vira * c.vx, vira * c.vx);
  c.z += c.vz * DT;
  const rumo = arco(Math.max(0.5, c.vx), c.vz); c.dir = c.manobra ? c.dir + (rumo - c.dir) * Math.min(1, 7 * DT) : rumo;
}
