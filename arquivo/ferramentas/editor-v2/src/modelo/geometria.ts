import { itemDoCatalogo } from './catalogo.ts';
import { girar, inverso, NORMAL } from './giros.ts';
import { caixaDaVia, ladoDoCruzamento } from './manchas.ts';
import type { Edificio, Giro, Item, Lado, Mapa, Modulo, Ponto, PortaDeModulo, Ret, Vao } from './tipos.ts';
export { girar, inverso, NORMAL, somarGiro } from './giros.ts';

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
export const ehChao = (i: Item): boolean => i.tipo === 'rua' || i.tipo === 'calcada' || i.tipo === 'via' || i.tipo === 'cruzamento' || (i.tipo === 'movel' && itemDoCatalogo(i.movel)?.chao === true);

/** Largura e profundidade antes do giro. */
export function medidas(i: Item, mapa: Mapa): [number, number] {
  if (i.tipo === 'movel') { const c = itemDoCatalogo(i.movel); return c ? [c.largura, c.profundidade] : [1, 1]; }
  if (i.tipo === 'modulo') { const m = acharModulo(mapa, i.modulo); return m ? [m.largura, m.profundidade] : [1, 1]; }
  if (i.tipo === 'via') { const r = caixaDaVia(i); return [r.x1 - r.x0, r.z1 - r.z0]; }
  if (i.tipo === 'cruzamento') { const l = ladoDoCruzamento(i); return [l, l]; }
  return [i.largura, i.profundidade];
}
/** O pedaço de chão que a peça ocupa no mapa. */
export function pegada(i: Item, mapa: Mapa): Ret {
  if (i.tipo === 'via') return caixaDaVia(i);
  const [w, d] = medidas(i, mapa), g = giroDe(i);
  return g % 2 ? centrado(i.x, i.z, d, w) : centrado(i.x, i.z, w, d);
}
export const paraDentro = (i: Item, x: number, z: number): [number, number] => girar(x - i.x, z - i.z, inverso(giroDe(i)));
export function paraFora(i: Item, x: number, z: number): [number, number] { const [a, b] = girar(x, z, giroDe(i)); return [a + i.x, b + i.z]; }

export const LADOS: readonly Lado[] = ['frente', 'direita', 'fundo', 'esquerda'];
export const comprimento = (e: Edificio, l: Lado): number => (l === 'frente' || l === 'fundo' ? e.largura : e.profundidade);
/** Ponto da face de fora da parede, nas medidas da peça. */
export function naParede(e: Edificio, l: Lado, posicao: number): [number, number] {
  const [nx, nz] = NORMAL[l];
  return nx ? [(nx * e.largura) / 2, posicao] : [posicao, (nz * e.profundidade) / 2];
}

/** Passagem já no mapa: ponto na face de fora, para que lado abre e quanto mede. */
export interface Passagem { item: string; indice: number; x: number; z: number; nx: number; nz: number; largura: number; andar: number }
export function passagemDeEdificio(e: Edificio, p: Vao, indice: number): Passagem {
  const [x, z] = paraFora(e, ...naParede(e, p.lado, p.posicao)), [nx, nz] = girar(...NORMAL[p.lado], e.giro);
  return { item: e.id, indice, x, z, nx, nz, largura: p.largura, andar: p.andar ?? 0 };
}
/** Se o arquivo de módulos não diz para que lado a porta abre, vale a borda do piso mais próxima dela. */
export function ladoDaPorta(m: Modulo, p: PortaDeModulo): Lado {
  const dito = p.extras?.lado; if (dito === 'frente' || dito === 'direita' || dito === 'fundo' || dito === 'esquerda') return dito;
  const d: [Lado, number][] = [['frente', m.profundidade / 2 - p.z], ['fundo', m.profundidade / 2 + p.z], ['direita', m.largura / 2 - p.x], ['esquerda', m.largura / 2 + p.x]];
  return d.reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) - 1e-9 ? b : a))[0];
}
export function passagens(i: Item, mapa: Mapa): Passagem[] {
  if (i.tipo === 'edificio') return i.portas.map((p, k) => passagemDeEdificio(i, p, k));
  const m = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined;
  if (!m || i.tipo !== 'modulo') return [];
  return m.portas.map((p, k) => {
    const [x, z] = paraFora(i, p.x, p.z), [nx, nz] = girar(...NORMAL[ladoDaPorta(m, p)], i.giro);
    return { item: i.id, indice: k, x, z, nx, nz, largura: p.largura, andar: i.andar ?? 0 };
  });
}

export function nomeDoItem(i: Item, mapa: Mapa): string {
  switch (i.tipo) {
    case 'rua': return 'Rua';
    case 'calcada': return i.piso === 'praca' ? 'Praça' : 'Calçada';
    case 'edificio': return i.nome || 'Edifício';
    case 'movel': return itemDoCatalogo(i.movel)?.nome ?? i.movel;
    case 'modulo': return acharModulo(mapa, i.modulo)?.nome ?? i.modulo;
    case 'ligacao': return { escada: 'Escada', rampa: 'Rampa', elevador: 'Elevador' }[i.forma];
    case 'via': return i.classe === 'rua' ? 'Rua em curva' : 'Calçada em curva';
    case 'cruzamento': return i.bracos.length === 4 ? 'Cruzamento' : i.bracos.length === 3 ? 'Esquina em T' : 'Esquina';
  }
}
export const retDoTerreno = (mapa: Mapa): Ret => centrado(0, 0, mapa.terreno.largura, mapa.terreno.profundidade);
export const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.z - b.z);
