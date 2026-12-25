import { cosseno, sen } from '../contas.ts';
import { deitado, hostil, noAr, levado, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { DT } from '../parametros.ts';
import { derrubarGarrafa } from '../regras/garrafas.ts';
import { cansar } from '../regras/ritmo.ts';
import { cairNoChao } from '../regras/quedas.ts';
import type { Pessoa } from '../tipos.ts';
import { hyp } from '../util.ts';

/** O jato da mangueira: uma linha de água que sai da mão do bombeiro, para na primeira parede e empurra o que encontrar. */
export interface Jato {
  quem: number;
  ligado: boolean;
  dir: number;
  alcance: number;
  /** Até quando a mangueira fica solta, chicoteando, e quem fez o bombeiro perder a mão. */
  tSolta: number;
  autor: number;
}
export const novoJato = (quem: number): Jato => ({ quem, ligado: false, dir: 0, alcance: 0, tSolta: -9, autor: -1 });

export const AGUA = {
  alcance: 6.2,
  largura: 0.5,
  empurra: 17,
  maxima: 4,
  derruba: 2.4,
  chance: 2.4,
  apaga: 0.42,
  raioDoFogo: 1,
  acalma: 0.35,
  poca: 0.55,
  maxPocas: 46
} as const;

const PASSO = 0.4;
/** Até onde a água chega nesta direção: parede, vidro inteiro ou barranco seguram. */
function medir(m: Mundo, x: number, z: number, y: number, fx: number, fz: number): number {
  for (let d = PASSO; d <= AGUA.alcance; d += PASSO) if (!m.passa(x, z, x + fx * d, z + fz * d) || m.chao(x + fx * d, z + fz * d) > y + 1.3) return d - PASSO;
  return AGUA.alcance;
}

export function jorrar(m: Mundo, j: Jato): void {
  const p = m.pessoas[j.quem],
    fx = sen(j.dir),
    fz = cosseno(j.dir);
  j.alcance = medir(m, p.x, p.z, p.y, fx, fz);
  /** Distância ao longo do jato, ou -1 se não pega. */
  const pega = (x: number, z: number, y: number, folga: number) => {
    const dx = x - p.x,
      dz = z - p.z,
      d = dx * fx + dz * fz;
    return d > 0.35 && d < j.alcance + 0.3 && Math.abs(dx * fz - dz * fx) < AGUA.largura + folga && Math.abs(y - p.y) < 1.4 ? d : -1;
  };
  for (const q of m.pessoas)
    if (q !== p && vivo(q) && !levado(q)) {
      const d = pega(q.x, q.z, q.y, 0);
      if (d >= 0) molhar(m, q, fx, fz, d, j.autor);
    }
  for (const o of m.objetos) {
    if (o.estado === 'mao' || o.estado === 'quebrada' || o.ocupante >= 0 || pega(o.x, o.z, o.y, 0) < 0) continue;
    const { movel } = FICHAS[o.tipo];
    if (!movel) {
      if (o.estado === 'pe') derrubarGarrafa(m, o, j.dir, j.autor);
      continue;
    }
    const k = AGUA.empurra * movel.agua * DT;
    if (hyp(o.vx, o.vz) < 2.2) {
      o.vx += fx * k;
      o.vz += fz * k;
    }
  }
  for (const r of m.rodados)
    if (pega(r.x, r.z, r.y, 0) >= 0 && hyp(r.vx, r.vz) < 3.4) {
      r.vx += fx * AGUA.empurra * 0.7 * DT;
      r.vz += fz * AGUA.empurra * 0.7 * DT;
      if (r.empurrador < 0) {
        r.travada = false;
        r.tSolta = m.t;
      }
    }
  for (const c of m.chamas)
    if (pega(c.x, c.z, c.y, AGUA.raioDoFogo - AGUA.largura) >= 0) {
      c.forca -= (AGUA.apaga + 1 / 4) * DT;
      if (c.forca <= 0.02) c.sobra = 0;
    }
  if (m.tick % 10 === 0) encharcar(m, p.x + fx * j.alcance * m.rng.entre(0.45, 1), p.z + fz * j.alcance * m.rng.entre(0.45, 1));
}

/** autor é quem fez a mangueira escapar. Água de trabalho não tem culpado e não conta para ninguém. */
function molhar(m: Mundo, q: Pessoa, fx: number, fz: number, d: number, autor: number): void {
  const f = 1 - (d / AGUA.alcance) * 0.45,
    contra = q.kx * fx + q.kz * fz;
  if (contra < AGUA.maxima) {
    q.kx += fx * AGUA.empurra * f * DT;
    q.kz += fz * AGUA.empurra * f * DT;
  }
  q.empurradoPor = autor;
  q.tEmpurrao = m.t;
  q.afetado = true;
  if (hostil(q)) cansar(m, q, AGUA.acalma * DT);
  if (m.tick % 60 === q.id % 60) m.evento('molhou', q.id, autor, { x: q.x, y: q.y + 0.8, z: q.z, credito: autor });
  if (!deitado(q) && !noAr(q) && contra > AGUA.derruba && m.rng.chance(AGUA.chance * DT)) {
    m.contagem.molhados++;
    q.queda = 0;
    cairNoChao(m, q, m.rng.entre(0.9, 1.6), autor);
  }
}

function encharcar(m: Mundo, x: number, z: number): void {
  const perto = m.pocas.find((q) => q.agua && hyp(q.x - x, q.z - z) < 0.5);
  if (perto) {
    perto.t = m.t;
    return;
  }
  if (m.pocas.reduce((s, q) => s + (q.agua ? 1 : 0), 0) < AGUA.maxPocas)
    m.pocas.push({ x, y: m.chao(x, z), z, r: AGUA.poca * m.rng.entre(0.8, 1.3), t: m.t, autor: -1, agua: true });
}
