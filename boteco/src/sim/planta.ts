import type { Bairro, Via, Vidraca } from './bairro/tipos.ts';
import type { Relevo } from './relevo.ts';
import type { VagaDeRodado } from './rodas/rodado.ts';
import { lim, type Ponto } from './util.ts';

/** Plantas do jogo. x cresce para a direita, z cresce em direção à rua. Unidade: metro. */
export interface Ret {
  nome: string; x0: number; z0: number; x1: number; z1: number;
  /** Altura do topo, absoluta. */
  h: number;
  /** Altura do chão em que se apoia. Sem valor, 0. */
  base?: number;
  /** Lados [x0, x1, z0, z1] encostados em outra coisa: nada é empurrado para lá. O construtor do bairro preenche. */
  tapado?: readonly [boolean, boolean, boolean, boolean];
  /** Para onde escorrega o que cair em cima. Sem isto, vai na direção da rua. */
  cai?: Ponto;
}
export interface Limite { x0: number; x1: number; z0: number; z1: number }

/** Um salão completo, já em coordenadas do mundo. */
export interface Salao {
  origem: Ponto;
  fixos: Ret[];
  mesas: Mesa[];
  garrafasBalcao: Ponto[];
  balcao: Ponto[];
  dono: Ponto[];
  sinuca: Ponto[];
  mesaSinuca: Ponto;
  passeio: Ponto[];
  refugios: Ponto[];
  /** Lugares para dar uma volta: jukebox e TV. */
  voltas: (Ponto & { dir: number })[];
}
export interface Mesa extends Ponto { lugares: number; /** Sem valor, 2 ou 3. */ garrafas?: number }
export interface Planta {
  nome: 'boteco' | 'patio' | 'quarteirao' | 'ladeira' | 'vila'; limite: Limite; saloes: Salao[]; fixos: Ret[]; fixosPerto: (x: number, z: number) => readonly Ret[];
  /** Salões onde nasce uma desavença. No quarteirão é um só para a rodada inteira. */
  origens: readonly number[];
  /** Todas as mesas e garrafas soltas do mapa. As dos salões vêm primeiro. */
  mesas: readonly Mesa[]; garrafas: readonly Ponto[];
  /** Tem parede fechada entre os dois pontos? No boteco e no pátio nada tapa a vista. */
  enxerga: (x0: number, z0: number, x1: number, z1: number) => boolean;
  /** Só as paredes, sem olhar o relevo. */
  semParede: (x0: number, z0: number, x1: number, z1: number) => boolean;
  vidros: readonly Vidraca[];
  /** Botijões de cozinha. Só existem com os perigos ligados. */
  botijoes: readonly Ponto[];
  /** Regiões, portas e paradas do quarteirão. null no boteco e no pátio. */
  bairro: Bairro | null;
  /** Altura do chão. null nos mapas planos. */
  relevo: Relevo | null;
  /** Como o trânsito anda aqui. null usa o do quarteirão. */
  via: Via | null;
  /** Todas as avenidas, quando há mais de uma. A primeira é a mesma de via. */
  vias?: readonly Via[];
  /** Móvel empurrado por outro móvel numa rampa também procura o chão. A ladeira não faz isso, e mudar lá trocaria as rodadas já gravadas. */
  assenta?: boolean;
  /** Se a briga acabar com menos gente envolvida que isto, nasce outra desavença, até tantas vezes. Sem valor, uma desavença é a rodada. */
  insiste?: { envolvidos: number; vezes: number };
  /** Pontos logo depois de uma janela ou de um guarda-corpo, por onde dá vontade de jogar alguém. */
  beirais: readonly Ponto[];
  /** Cadeiras de rodas e carrinhos que o mapa tem. */
  rodados: readonly VagaDeRodado[];
}

export const PORTA_Z = 4.2; // onde o piso do salão vira calçada
export const TV = { x: 4.9, z: -4.95 };
export const DIST_CADEIRA = 0.8;
export const MESAS_POR_SALAO = 8;

const LIMITE: Limite = { x0: -7.85, x1: 7.85, z0: -4.85, z1: 6.85 };
const SALAO: Salao = {
  origem: { x: 0, z: 0 },
  fixos: [
    // Encostados na parede vão até depois do limite, para ninguém ser espremido para fora.
    { nome: 'balcao', x0: -7.9, z0: -3.75, x1: -0.2, z1: -3.05, h: 1.05 },
    { nome: 'geladeira', x0: 1.1, z0: -5, x1: 2.7, z1: -4.2, h: 1.95 },
    { nome: 'sinuca', x0: 4.0, z0: -3.25, x1: 6.5, z1: -1.9, h: 0.82 },
    { nome: 'jukebox', x0: -8, z0: 0.75, x1: -7.3, z1: 1.75, h: 1.5 },
    { nome: 'vaso', x0: 7.15, z0: 4.55, x1: 7.9, z1: 5.15, h: 0.6 },
  ],
  mesas: [
    { x: -5.6, z: -0.55, lugares: 3 },
    { x: -2.3, z: -0.6, lugares: 2 },
    { x: 1.1, z: -0.7, lugares: 3 },
    { x: -4.1, z: 2.3, lugares: 3 },
    { x: -0.7, z: 2.25, lugares: 2 },
    { x: 2.7, z: 2.0, lugares: 2 },
    { x: 6.0, z: 1.5, lugares: 2 },
    { x: -5.4, z: 5.55, lugares: 2 },
  ],
  garrafasBalcao: Array.from({ length: 7 }, (_, k) => ({ x: -6.9 + k, z: -3.22 })),
  balcao: [-6.4, -5.3, -4.2, -3.1, -2.0, -0.9].map((x) => ({ x, z: -2.72 })),
  dono: [-6.2, -4.4, -2.4, -1.0].map((x) => ({ x, z: -4.25 })),
  sinuca: [
    { x: 3.62, z: -2.6 }, { x: 6.88, z: -2.55 }, { x: 5.2, z: -1.52 }, { x: 4.4, z: -1.52 }, { x: 5.4, z: -3.65 }, { x: 6.2, z: -1.52 },
  ],
  mesaSinuca: { x: 5.25, z: -2.6 },
  passeio: [
    { x: 6.2, z: 5.9 }, { x: 2.6, z: 5.7 }, { x: -1.6, z: 5.8 }, { x: 0.9, z: 3.7 }, { x: 4.4, z: 3.6 }, { x: -2.4, z: 4.4 },
  ],
  refugios: [
    { x: -7.3, z: 6.3 }, { x: 7.2, z: 6.2 }, { x: 0.4, z: 6.3 }, { x: 3.6, z: 6.1 }, { x: -2.6, z: 6.2 },
    { x: 7.3, z: -4.3 }, { x: 3.4, z: -4.4 }, { x: -7.2, z: 3.3 }, { x: 7.3, z: 3.4 }, { x: -7.3, z: -2.3 },
  ],
  voltas: [{ x: -6.95, z: 0.4, dir: -Math.PI / 2 }, { x: TV.x - 1.9, z: -3.7, dir: 2.2 }],
};

/** Separa os móveis fixos por região, para ninguém conferir o salão do vizinho. FOLGA cobre o maior corpo. */
export function indexarFixos(limite: Limite, fixos: Ret[]): Planta['fixosPerto'] {
  const LADO = 4, FOLGA = 1, colunas = Math.ceil((limite.x1 - limite.x0) / LADO), linhas = Math.ceil((limite.z1 - limite.z0) / LADO);
  const regioes = Array.from({ length: colunas * linhas }, (_, n) => {
    const x0 = limite.x0 + (n % colunas) * LADO, z0 = limite.z0 + Math.floor(n / colunas) * LADO;
    return fixos.filter((r) => r.x1 > x0 - FOLGA && r.x0 < x0 + LADO + FOLGA && r.z1 > z0 - FOLGA && r.z0 < z0 + LADO + FOLGA);
  });
  return (x, z) => regioes[lim(Math.floor((z - limite.z0) / LADO), 0, linhas - 1) * colunas + lim(Math.floor((x - limite.x0) / LADO), 0, colunas - 1)];
}
function planta(nome: Planta['nome'], limite: Limite, saloes: Salao[]): Planta {
  const fixos = saloes.flatMap((s) => s.fixos);
  return { nome, limite, saloes, fixos, fixosPerto: indexarFixos(limite, fixos), origens: saloes.map((_, i) => i), mesas: saloes.flatMap((s) => s.mesas), garrafas: saloes.flatMap((s) => s.garrafasBalcao), enxerga: () => true, semParede: () => true, vidros: [], botijoes: [], bairro: null, relevo: null, via: null, beirais: [], rodados: [] };
}

export const BOTECO: Planta = planta('boteco', LIMITE, [SALAO]);

function deslocar(s: Salao, dx: number, dz: number): Salao {
  const mover = <T extends Ponto>(l: T[]): T[] => l.map((p) => ({ ...p, x: p.x + dx, z: p.z + dz }));
  return {
    origem: { x: dx, z: dz },
    fixos: s.fixos.map((r) => ({ ...r, x0: r.x0 + dx, x1: r.x1 + dx, z0: r.z0 + dz, z1: r.z1 + dz })),
    mesas: mover(s.mesas), garrafasBalcao: mover(s.garrafasBalcao), balcao: mover(s.balcao), dono: mover(s.dono),
    sinuca: mover(s.sinuca), mesaSinuca: mover([s.mesaSinuca])[0], passeio: mover(s.passeio), refugios: mover(s.refugios), voltas: mover(s.voltas),
  };
}

/**
 * Cenário do teste de carga: vários salões iguais lado a lado, sem paredes entre eles.
 * A densidade de gente fica parecida com a do boteco, então o que cresce é só a quantidade.
 */
export function patio(saloes: number): Planta {
  const L = 16, P = 12, colunas = Math.ceil(Math.sqrt((saloes * P) / L)), linhas = Math.ceil(saloes / colunas);
  const lista = Array.from({ length: saloes }, (_, i) => deslocar(SALAO, (i % colunas) * L, Math.floor(i / colunas) * P));
  return planta('patio', { x0: LIMITE.x0, z0: LIMITE.z0, x1: LIMITE.x1 + (colunas - 1) * L, z1: LIMITE.z1 + (linhas - 1) * P }, lista);
}
