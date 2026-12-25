import { noAr, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { VIDRO } from '../parametros.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { creditar } from '../regras/bagunca.ts';
import { violencia } from '../regras/combate.ts';
import { empurradaPor, largar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { cairNoChao } from '../regras/quedas.ts';

/**
 * Vidraças. Inteira, a vidraça segura corpo, golpe e passagem, mas deixa ver. Quebra quando a energia da batida passa do que ela aguenta,
 * e quem bateu segue com o que sobrou do impulso. Pancada menor só trinca, e a trinca soma com a próxima.
 */
export interface Vidro { quebrado: boolean; /** Energia que já levou sem quebrar. */ trinca: number; t: number; autor: number }

/** Passa por cima do vidro, ou está na calçada embaixo da janela do andar de cima. */
export const foraDaAltura = (m: Mundo, i: number, y: number, tamanho: number) => {
  const v = m.planta.vidros[i]; return y > v.h || (v.base !== undefined && y + tamanho < v.base);
};

interface Corpo { x: number; z: number; raio: number }
/** Lado em que o corpo está e quanto falta para sair de cima do vidro. null se não encosta. */
function encosta(m: Mundo, i: number, c: Corpo): { nx: number; nz: number; s: number } | null {
  const v = m.planta.vidros[i];
  if (c.x < v.x0 - c.raio || c.x > v.x1 + c.raio || c.z < v.z0 - c.raio || c.z > v.z1 + c.raio) return null;
  if (v.eixo === 'x') {
    if (c.x < v.x0 || c.x > v.x1) return null; const meio = (v.z0 + v.z1) / 2, lado = c.z >= meio ? 1 : -1;
    return { nx: 0, nz: lado, s: c.raio + lado * ((lado > 0 ? v.z1 : v.z0) - c.z) };
  }
  if (c.z < v.z0 || c.z > v.z1) return null;
  const meio = (v.x0 + v.x1) / 2, lado = c.x >= meio ? 1 : -1;
  return { nx: lado, nz: 0, s: c.raio + lado * ((lado > 0 ? v.x1 : v.x0) - c.x) };
}

/** Quanto da velocidade sobra ao atravessar, ou 0 se o vidro segurou. */
function bater(m: Mundo, i: number, energia: number, autor: number, x: number, z: number): number {
  const v = m.vidros[i];
  if (energia < VIDRO.arranhao) return 0;
  if (energia + v.trinca < VIDRO.resistencia) {
    v.trinca += energia; m.evento('trincou', autor, -1, { x, y: 1 + (m.planta.vidros[i].base ?? 0), z, obj: i, forca: energia, credito: autor });
    return 0;
  }
  const gasto = Math.max(0, VIDRO.resistencia - v.trinca) * VIDRO.custo;
  quebrarVidro(m, i, autor, x, z, energia);
  return Math.sqrt(Math.max(VIDRO.sobraMinima, 1 - gasto / energia));
}

export function quebrarVidro(m: Mundo, i: number, autor: number, x: number, z: number, energia: number): void {
  const v = m.vidros[i];
  if (v.quebrado) return;
  v.quebrado = true; v.t = m.t; v.autor = autor; m.abrirVidro(i);
  m.contagem.vidros++; creditar(m, autor, 'vidro');
  m.evento('vidro', autor, -1, { x, y: 1 + (m.planta.vidros[i].base ?? 0), z, obj: i, forca: energia, credito: autor });
  violencia(m, x, z, autor, -1);
}

/** Gente contra vidro. Andar e correr nunca quebram: só o impulso de um empurrão ou de um arremesso. */
export function vidroNoCaminho(m: Mundo, p: Pessoa): void {
  for (const { i } of m.vidrosEm(p.x, p.z)) {
    if (m.vidros[i].quebrado || foraDaAltura(m, i, p.y, 1.2)) continue;
    const e = encosta(m, i, p);
    if (!e) continue;
    const contra = -(p.kx * e.nx + p.kz * e.nz), autor = empurradaPor(m, p), energia = contra > 0 ? contra * contra * VIDRO.massaDoCorpo : 0;
    const sobra = bater(m, i, energia, autor, p.x, p.z);
    if (!sobra) { p.x += e.nx * e.s; p.z += e.nz * e.s; if (contra > 0) { p.kx += e.nx * contra * 1.3; p.kz += e.nz * contra * 1.3; } continue; }
    p.kx *= sobra; p.kz *= sobra; p.afetado = true;
    if (autor >= 0) { m.envolver(p.id, 'recebeu', autor, 'vidro'); m.envolver(autor, 'deu', p.id, 'vidro'); }
    if (!vivo(p) || p.estado === 'desmaiado') continue;
    largar(m, p);
    if (
      machucar(m, p, Math.min(VIDRO.danoMaximo, VIDRO.dano + energia * 0.25) * m.ajustes.forca, 'vidro', autor) && !noAr(p) && p.estado !== 'caido'
    ) cairNoChao(m, p, m.rng.entre(1.1, 1.8), autor);
  }
}

/** Objeto no ar contra vidro. True se o vidro segurou e o objeto voltou. */
export function objetoNoVidro(m: Mundo, o: Objeto): boolean {
  for (const { i } of m.vidrosEm(o.x, o.z)) {
    if (m.vidros[i].quebrado || foraDaAltura(m, i, o.y, 0.3)) continue;
    const e = encosta(m, i, o);
    if (!e) continue;
    const contra = -(o.vx * e.nx + o.vz * e.nz), sobra = bater(m, i, contra > 0 ? contra * contra * FICHAS[o.tipo].massa : 0, o.autor, o.x, o.z);
    if (sobra) { o.vx *= sobra; o.vz *= sobra; o.giro *= 1.2; return false; }
    o.x += e.nx * e.s; o.z += e.nz * e.s;
    if (contra > 0) { o.vx += e.nx * contra * 1.35; o.vz += e.nz * contra * 1.35; }
    return true;
  }
  return false;
}
