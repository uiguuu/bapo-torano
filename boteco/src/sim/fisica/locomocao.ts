import { deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { DT, LADEIRA } from '../parametros.ts';
import { RODAS } from '../rodas/rodado.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, hyp, lim } from '../util.ts';

/** Subir rampa e escada é mais devagar; descer não muda. */
function folegoDaSubida(m: Mundo, p: Pessoa, dx: number, dz: number): number {
  const s = m.planta.relevo!.inclinacao(p.x, p.z), sobe = s.x * dx + s.z * dz;
  return sobe > 0 ? 1 / (1 + sobe * LADEIRA.subida * 2) : 1;
}

/** Anda até um ponto contornando móveis. Devolve true ao chegar. */
export function irPara(m: Mundo, p: Pessoa, x: number, z: number, vel: number, tol = 0.22): boolean {
  const d = hyp(x - p.x, z - p.z), { em, empurra, dona } = p.rodas, rodas = em >= 0 || empurra >= 0;
  if (dona >= 0 && em < 0) vel *= RODAS.semCadeira;
  if (d < tol) { p.vx *= 0.6; p.vz *= 0.6; return true; }
  p.tRota -= DT;
  if (p.tRota <= 0 || hyp(x - p.rx, z - p.rz) > 0.7) {
    const pressa = vel > 2;
    // No quarteirão os caminhos são compridos: se o atual ainda serve, não calcula outro.
    if (!m.planta.bairro || p.iRota >= p.rota.length || hyp(x - p.rx, z - p.rz) > 0.05 || !m.grade.serve(p.x, p.z, p.rota, p.iRota)) {
      p.rota = m.grade.visada(p.x, p.z, x, z, pressa, rodas) ? [] : m.grade.caminho(p.x, p.z, x, z, pressa, rodas);
      p.iRota = 0;
    }
    p.rx = x; p.rz = z; p.tRota = pressa ? 0.45 : 1.1;
  }
  let ax = x, az = z;
  while (p.iRota < p.rota.length) {
    ax = p.rota[p.iRota]; az = p.rota[p.iRota + 1];
    if (hyp(ax - p.x, az - p.z) > 0.3) break;
    p.iRota += 2; ax = x; az = z;
  }
  let dx = ax - p.x, dz = az - p.z;
  const n = hyp(dx, dz) || 1;
  dx /= n; dz /= n;
  // Desvio suave de quem está logo à frente.
  let lado = 0;
  for (const i of m.gentePerto.perto(p.x, p.z)) {
    const q = m.pessoas[i]; if (Math.abs(q.x - p.x) > 1 || Math.abs(q.z - p.z) > 1) continue;
    if (q === p || deitado(q) || noAr(q) || q.id === p.alvo || (rodas && (q.rodas.em === empurra || q.rodas.empurra === em))) continue;
    const qx = q.x - p.x, qz = q.z - p.z, qd = hyp(qx, qz);
    if (qd > 1.0 || qd < 0.01) continue;
    const frente = (qx * dx + qz * dz) / qd;
    if (frente > 0.55) lado += ((qx * dz - qz * dx > 0 ? -1 : 1) * (1.0 - qd)) * 1.3;
  }
  // Preso por muito tempo: escolhe um lado e tenta de novo.
  // Nas versões anteriores a conta dava sempre zero e todo mundo andava em zigue-zague. Os mapas antigos ficam assim para não mudar rodada nenhuma.
  const andou = m.planta.relevo ? hyp(p.mx, p.mz) : 0;
  if (andou < vel * DT * 0.25) p.tPreso += DT; else p.tPreso = Math.max(0, p.tPreso - DT * 2);
  if (m.planta.relevo) semAvancar(m, p);
  if (p.tPreso > 0.7) { p.tPreso = 0; p.desvio = (m.rng.chance(0.5) ? 1 : -1) * 0.5; p.tRota = 0; p.emperros++; if (m.planta.bairro) p.rota = []; }
  if (p.desvio !== 0) { lado += Math.sign(p.desvio) * 1.4; p.desvio -= Math.sign(p.desvio) * DT; if (Math.abs(p.desvio) < DT * 1.5) p.desvio = 0; }
  lado = lim(lado, -1.4, 1.4);
  const fx = dx + dz * lado, fz = dz - dx * lado, fn = hyp(fx, fz) || 1;
  const v = (d < 0.6 && vel < 2 ? vel * 0.7 : vel) * (m.planta.relevo ? folegoDaSubida(m, p, dx, dz) : 1);
  const k = Math.min(1, DT * 9);
  p.vx += ((fx / fn) * v - p.vx) * k;
  p.vz += ((fz / fn) * v - p.vz) * k;
  p.dirAlvo = angulo(p.vx, p.vz);
  return false;
}

/** Tremer no lugar também é estar preso: conta quem anda e não se afasta de um ponto. */
const ESPACO = 0.6, PACIENCIA = 2.5;
function semAvancar(m: Mundo, p: Pessoa): void {
  if (hyp(p.x - p.marcoX, p.z - p.marcoZ) > ESPACO || m.t - p.tMarco > PACIENCIA * 1.5) { p.marcoX = p.x; p.marcoZ = p.z; p.tMarco = m.t; return; }
  if (m.t - p.tMarco < PACIENCIA) return;
  p.tMarco = m.t; p.emperros += 2; p.tPreso = 1;
}
