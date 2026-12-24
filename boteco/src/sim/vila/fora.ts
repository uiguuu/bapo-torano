import type { Parada } from '../bairro/tipos.ts';
import type { Limite, Ret } from '../planta.ts';
import type { Ponto } from '../util.ts';
import { type Conversa, conversar, criarPassagens, longeDas, type Ocupado, type Passagem, refugiar, type Refugio } from './espalhar.ts';
import { LOTES } from './lotes.ts';
import { BOTIJOES_DE_FORA, MESAS_DE_FORA, MOVEIS } from './moveis.ts';
import { PEDACOS } from './regioes.ts';
import { ARRIMOS } from './terreno.ts';

/**
 * A rua, a praça e os becos são os mesmos em todo bairro, então as conversas, os refúgios e as passagens de lá são calculados uma vez só, com os lotes fechados.
 * Cada bairro só tira o que ficou na frente das suas portas ou em cima dos seus carrinhos e cadeiras de rodas.
 */
export const FIXOS_DE_FORA: readonly Ret[] = [...ARRIMOS, ...MOVEIS];
export const gas = (b: Ponto): Limite => ({ x0: b.x - 0.2, x1: b.x + 0.2, z0: b.z - 0.2, z1: b.z + 0.2 });
const FECHADO: readonly Limite[] = [...LOTES, ...FIXOS_DE_FORA];
export const RUA: Ocupado = { fixos: [...FECHADO, ...BOTIJOES_DE_FORA.map(gas)], mesas: MESAS_DE_FORA, vaos: [] };

interface Fora { conversas: Conversa[]; refugios: Refugio[]; passagens: Passagem[] }
let pronto: Fora | null = null;
function calcular(): Fora { const abertas = PEDACOS.flatMap((p, i) => (p.fechada ? [] : [i])); return { conversas: conversar(abertas, RUA), refugios: abertas.flatMap((i) => refugiar(i, RUA)), passagens: criarPassagens(FECHADO) }; }

const DO_RODADO = 0.9;
export function deFora(portas: readonly Ponto[], rodados: readonly Ponto[]): { paradas: Parada[]; refugios: Refugio[]; passagens: Passagem[] } {
  const { conversas, refugios, passagens } = (pronto ??= calcular()), livre = (q: Ponto) => longeDas(portas, q) && longeDas(rodados, q, DO_RODADO);
  return { passagens, refugios: refugios.filter(livre), paradas: conversas.filter((c) => longeDas(portas, c.meio) && c.gente.every(livre)).flatMap((c) => c.gente) };
}
