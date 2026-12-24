import type { Muro } from '../bairro/construir.ts';
import type { Equipe, Parada } from '../bairro/tipos.ts';
import type { Limite } from '../planta.ts';
import { afasta, chaoDe } from '../receitas/chao.ts';
import type { VagaDeRodado } from '../rodas/rodado.ts';
import { dist, type Ponto } from '../util.ts';
import { acaso, conversar, longeDas, type Ocupado, refugiar, type Refugio, vazio, xadrez } from './espalhar.ts';
import { gas, RUA } from './fora.ts';
import type { Lugar } from './lotes.ts';
import { botijoesDe, mesasDe, moveisDe, noMapa, portasDe } from './lugares.ts';
import { PEDACOS } from './regioes.ts';

/** O que existe dentro de um lugar além da obra: quem trabalha, quem conversa, para onde fugir, e as cadeiras de rodas e carrinhos que são dele. */
export interface Dentro { paradas: Parada[]; equipe: Equipe | null; refugios: Refugio[]; rodados: VagaDeRodado[] }

/** Paredes fechadas nos vãos: ninguém fica parado numa porta. */
const fechadas = (muros: readonly Muro[]): Limite[] => muros.map((m) => (m.eixo === 'x' ? { x0: m.de, x1: m.ate, z0: m.em - 0.15, z1: m.em + 0.15 } : { x0: m.em - 0.15, x1: m.em + 0.15, z0: m.de, z1: m.ate }));
/** Folga de quem anda sobre rodas, distância até o amigo que empurra e intervalo entre carrinhos parados na porta. */
const RODA = 0.55, AMIGO = 0.68, FILA = 0.8, NA_PORTA = 3;

/** Mais perto que isto de um móvel, o corpo entra nele. */
const ENCOSTADO = 0.13;
const VOLTAS = [0.2, 0.35, 0.5, 0.7, 0.9].flatMap((r) => [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]);

export function mobiliar(l: Lugar, regiao: number, muros: readonly Muro[]): Dentro {
  const { obra } = l, solto = (q: Ponto) => obra.pecas.every((r) => afasta(r, q.x, q.z) > ENCOSTADO), chao = chaoDe(obra, 0.3, 0.8);
  /** Quem trabalha não falta: se o posto encosta num móvel, dá um passo para o lado. */
  const ajeitar = <P extends Ponto>(q: P): P => { const [dx, dz] = solto(q) ? [0, 0] : (VOLTAS.find(([x, z]) => chao.chega(q.x + x, q.z + z, 0)) ?? [0, 0]); return { ...q, x: q.x + dx, z: q.z + dz }; };
  const desenhadas = obra.paradas.filter(solto).map((q): Parada => ({ ...noMapa(l, q), regiao })), postos = obra.postos.map((q) => noMapa(l, ajeitar(q))), equipe = obra.equipe ? { regiao, quantos: obra.equipe, postos } : null;
  if (obra.bar) return { paradas: desenhadas, equipe, refugios: obra.bar.refugios.map((q) => ({ ...noMapa(l, q), regiao })), rodados: [] };
  const o: Ocupado = { fixos: [...fechadas(muros), ...moveisDe(l), ...botijoesDe(l).map(gas)], mesas: mesasDe(l), vaos: portasDe(muros), chega: (q) => chao.chega(q.x - l.x, q.z - l.z, 0) };
  const paradas = [...desenhadas, ...conversar([regiao], o, desenhadas).flatMap((c) => c.gente)], gente = [...paradas, ...postos];
  return { paradas, equipe, refugios: refugiar(regiao, o), rodados: l.tipo === 'saude' ? guardar(l, regiao, o, gente, 'cadeira', 2) : l.tipo === 'mercado' ? [...guardar(l, regiao, o, gente, 'carrinho', 1), ...naPorta(l, o.vaos)] : [] };
}
/** Cadeiras de rodas do posto e carrinhos do mercado, em chão folgado e longe das portas. A primeira cadeira tem quem empurre. */
function guardar(l: Lugar, regiao: number, o: Ocupado, gente: readonly Ponto[], tipo: VagaDeRodado['tipo'], quantos: number): VagaDeRodado[] {
  const largo = chaoDe(l.obra, 0.52, 1.16), saida: VagaDeRodado[] = [];
  const serve = (q: Ponto) => vazio(o, q.x, q.z, RODA, 1.6) && vazio(o, q.x, q.z - AMIGO, 0.35, 1.2) && longeDas(o.vaos, q, 1.8) && largo.chega(q.x - l.x, q.z - l.z, 0) && gente.every((p) => dist(p, q) > 0.8) && saida.every((p) => dist(p, q) > 2);
  for (const q of xadrez(PEDACOS[regiao], regiao, 0.7, 51).sort((a, b) => acaso(a.x, a.z, 53) - acaso(b.x, b.z, 53))) { if (saida.length >= quantos) break; if (serve(q)) saida.push({ tipo, ...q, dir: 0, ...(tipo === 'cadeira' && !saida.length && { acompanhada: true }) }); }
  return saida;
}
/** Carrinhos enfileirados na fachada, do lado da entrada que tiver espaço. */
function naPorta(l: Lugar, portas: readonly Ponto[]): VagaDeRodado[] {
  const z = l.rua === 'sul' ? l.z1 + 0.7 : l.z0 - 0.7, livre = (x: number) => vazio(RUA, x, z, 0.35, 1.3) && longeDas(portas, { x, z }, 2.2);
  for (let x = l.x0 + 0.6; x + (NA_PORTA - 1) * FILA < l.x1 - 0.5; x += 0.4) { const fila = Array.from({ length: NA_PORTA }, (_, i) => x + i * FILA); if (fila.every(livre)) return fila.map((q) => ({ tipo: 'carrinho', x: q, z, dir: 0 })); }
  return [];
}
