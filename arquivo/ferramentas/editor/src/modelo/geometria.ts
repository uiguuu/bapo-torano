import { itemDoCatalogo } from './catalogo.ts';
import type { Edificio, Giro, Item, Lado, Mapa, Modulo, Ponto, Porta, PortaDeModulo, Ret } from './tipos.ts';

/** Leva um ponto da peça para o mapa. Cada quarto de volta sobre Y leva a frente (+Z) para a direita (+X). */
export function girar(x: number, z: number, g: Giro): [number, number] {
  return g === 0 ? [x, z] : g === 1 ? [z, -x] : g === 2 ? [-x, -z] : [-z, x];
}
export const inverso = (g: Giro): Giro => ((4 - g) % 4) as Giro;
export const somarGiro = (g: Giro, n: number): Giro => ((((g + n) % 4) + 4) % 4) as Giro;

export function girarRet(r: Ret, g: Giro): Ret {
  const [ax, az] = girar(r.x0, r.z0, g), [bx, bz] = girar(r.x1, r.z1, g);
  return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
}
export const mover = (r: Ret, x: number, z: number): Ret => ({ x0: r.x0 + x, x1: r.x1 + x, z0: r.z0 + z, z1: r.z1 + z });
export const centrado = (x: number, z: number, w: number, d: number): Ret => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
export const contem = (r: Ret, x: number, z: number, folga = 0): boolean => x >= r.x0 - folga && x <= r.x1 + folga && z >= r.z0 - folga && z <= r.z1 + folga;
export const dentro = (a: Ret, b: Ret, folga = 0.001): boolean => a.x0 >= b.x0 - folga && a.x1 <= b.x1 + folga && a.z0 >= b.z0 - folga && a.z1 <= b.z1 + folga;
/** Quanto dois retângulos entram um no outro, em cada direção. Zero se só encostam. */
export function invasao(a: Ret, b: Ret): [number, number] {
  const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), z = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
  return x > 0 && z > 0 ? [x, z] : [0, 0];
}
export function unir(rs: readonly Ret[]): Ret | null {
  if (!rs.length) return null;
  const u = { ...rs[0] };
  for (const r of rs) { u.x0 = Math.min(u.x0, r.x0); u.x1 = Math.max(u.x1, r.x1); u.z0 = Math.min(u.z0, r.z0); u.z1 = Math.max(u.z1, r.z1); }
  return u;
}

export const giroDe = (i: Item): Giro => ('giro' in i ? i.giro : 0);
export const acharModulo = (mapa: Mapa, id: string): Modulo | undefined => mapa.modulos.find((m) => m.id === id);
export const ehChao = (i: Item): boolean => i.tipo === 'rua' || i.tipo === 'calcada' || (i.tipo === 'movel' && itemDoCatalogo(i.movel)?.chao === true);

/** Largura e profundidade antes do giro. */
export function medidas(i: Item, mapa: Mapa): [number, number] {
  if (i.tipo === 'movel') { const c = itemDoCatalogo(i.movel); return c ? [c.largura, c.profundidade] : [1, 1]; }
  if (i.tipo === 'modulo') { const m = acharModulo(mapa, i.modulo); return m ? [m.largura, m.profundidade] : [1, 1]; }
  return [i.largura, i.profundidade];
}
/** O pedaço de chão que a peça ocupa no mapa. */
export function pegada(i: Item, mapa: Mapa): Ret {
  const [w, d] = medidas(i, mapa), g = giroDe(i);
  return g % 2 ? centrado(i.x, i.z, d, w) : centrado(i.x, i.z, w, d);
}
export const paraDentro = (i: Item, x: number, z: number): [number, number] => girar(x - i.x, z - i.z, inverso(giroDe(i)));
export function paraFora(i: Item, x: number, z: number): [number, number] { const [a, b] = girar(x, z, giroDe(i)); return [a + i.x, b + i.z]; }

export const NORMAL: Record<Lado, readonly [number, number]> = { frente: [0, 1], direita: [1, 0], fundo: [0, -1], esquerda: [-1, 0] };
export const LADOS: readonly Lado[] = ['frente', 'direita', 'fundo', 'esquerda'];
export const comprimento = (e: Edificio, l: Lado): number => (l === 'frente' || l === 'fundo' ? e.largura : e.profundidade);
/** Ponto da face de fora da parede, nas medidas da peça. */
export function naParede(e: Edificio, l: Lado, posicao: number): [number, number] {
  const [nx, nz] = NORMAL[l];
  return nx ? [(nx * e.largura) / 2, posicao] : [posicao, (nz * e.profundidade) / 2];
}

/** Passagem já no mapa: ponto na face de fora, para que lado abre e quanto mede. */
export interface Passagem { item: string; indice: number; x: number; z: number; nx: number; nz: number; largura: number }
export function passagemDeEdificio(e: Edificio, p: Porta, indice: number): Passagem {
  const [x, z] = paraFora(e, ...naParede(e, p.lado, p.posicao)), [nx, nz] = girar(...NORMAL[p.lado], e.giro);
  return { item: e.id, indice, x, z, nx, nz, largura: p.largura };
}
/** O arquivo de módulos não diz para que lado a porta abre: vale a borda do piso mais próxima dela. */
export function ladoDaPorta(m: Modulo, p: PortaDeModulo): Lado {
  const d: [Lado, number][] = [['frente', m.profundidade / 2 - p.z], ['fundo', m.profundidade / 2 + p.z], ['direita', m.largura / 2 - p.x], ['esquerda', m.largura / 2 + p.x]];
  return d.reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) - 1e-9 ? b : a))[0];
}
export function passagens(i: Item, mapa: Mapa): Passagem[] {
  if (i.tipo === 'edificio') return i.portas.map((p, k) => passagemDeEdificio(i, p, k));
  const m = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined;
  if (!m || i.tipo !== 'modulo') return [];
  return m.portas.map((p, k) => {
    const [x, z] = paraFora(i, p.x, p.z), [nx, nz] = girar(...NORMAL[ladoDaPorta(m, p)], i.giro);
    return { item: i.id, indice: k, x, z, nx, nz, largura: p.largura };
  });
}

export function nomeDoItem(i: Item, mapa: Mapa): string {
  switch (i.tipo) {
    case 'rua': return 'Rua';
    case 'calcada': return i.piso === 'praca' ? 'Praça' : 'Calçada';
    case 'edificio': return i.nome || 'Edifício';
    case 'movel': return itemDoCatalogo(i.movel)?.nome ?? i.movel;
    case 'modulo': return acharModulo(mapa, i.modulo)?.nome ?? i.modulo;
  }
}
export const retDoTerreno = (mapa: Mapa): Ret => centrado(0, 0, mapa.terreno.largura, mapa.terreno.profundidade);
export const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.z - b.z);
