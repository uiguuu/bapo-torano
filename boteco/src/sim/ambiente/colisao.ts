import { cosseno, sen } from '../contas.ts';
import { deitado, noAr, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { TRANSITO as C } from '../parametros.ts';
import { violencia } from '../regras/combate.ts';
import { empurradaPor, empurrar, largar, levantar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import type { Pessoa } from '../tipos.ts';
import { hyp, lim } from '../util.ts';
import { bater as baterNoBotijao } from './botijoes.ts';
import type { Carro } from './carro.ts';
import { quebrarVidro } from './vidros.ts';

/** O que uma pancada faz com o carro e o que o carro faz com o resto. */

/** Três círculos ao longo do carro servem de contorno. */
export const rodasDe = (c: Carro) => C.contorno.map((d) => ({ x: c.x + sen(c.dir) * d, z: c.z + cosseno(c.dir) * d, raio: C.raio, d }));

/** Tranco forte em (nx, nz) aplicado a `onde` metros do centro: o motorista perde a linha. */
export function perderControle(m: Mundo, c: Carro, autor: number, onde: number, nx: number, nz: number, forca: number): void {
  if (c.estado !== 'andando' && c.estado !== 'desgovernado') return;
  if (c.estado === 'andando') { c.estado = 'desgovernado'; c.tSolto = m.t; c.autor = autor; c.tBloqueado = 0; }
  else if (c.autor < 0) c.autor = autor;
  const lado = nz !== 0 ? Math.sign(nz) : m.rng.sinal();
  c.giro = lim(c.giro + lado * (C.guinada + forca * 0.35) * (onde < 0 ? -1 : 1), -4, 4); c.vz += nz * forca; c.vx += nx * forca * 0.5;
  m.evento('freou', autor, -1, { x: c.x, y: c.y + 0.3, z: c.z, forca: 6, credito: autor });
}

/** Paredes, postes, carros estacionados, vidros e botijões. Batida forte de lado faz capotar. */
export function bater(m: Mundo, c: Carro): void {
  for (const r of rodasDe(c)) {
    for (let i = 0; i < m.vidros.length; i++) {
      const v = m.planta.vidros[i]; if (m.vidros[i].quebrado || (v.base !== undefined && c.y + 1.3 < v.base) || r.x < v.x0 - r.raio || r.x > v.x1 + r.raio || r.z < v.z0 - r.raio || r.z > v.z1 + r.raio) continue;
      if (hyp(c.vx, c.vz) > 1.5) { quebrarVidro(m, i, c.autor, r.x, r.z, 60); c.vx *= 0.85; c.vz *= 0.85; c.dano += 3; }
    }
    for (const b of m.botijoes) if (b.estado === 'inteiro' && Math.abs(b.y - c.y) < 1 && hyp(b.x - r.x, b.z - r.z) < r.raio + 0.25) baterNoBotijao(m, b, c.autor, hyp(c.vx, c.vz) * 1.5);
    for (const f of m.planta.fixos) {
      const dx = r.x - lim(r.x, f.x0, f.x1), dz = r.z - lim(r.z, f.z0, f.z1), d = hyp(dx, dz);
      if (d >= r.raio || d < 1e-6 || c.y > f.h) continue;
      choque(m, c, dx / d, dz / d, r.raio - d, r.d);
    }
  }
  const l = m.planta.limite; // a rua continua para os lados; em cima e embaixo o mapa acaba
  if (c.z < l.z0 + C.raio) choque(m, c, 0, 1, l.z0 + C.raio - c.z, 0); if (c.z > l.z1 - C.raio) choque(m, c, 0, -1, c.z - l.z1 + C.raio, 0);
  if (c.x < l.x0 - 1) choque(m, c, 1, 0, l.x0 - 1 - c.x, 0); if (c.x > l.x1 + 1) choque(m, c, -1, 0, c.x - l.x1 - 1, 0);
}

export function choque(m: Mundo, c: Carro, nx: number, nz: number, dentro: number, onde: number): void {
  c.x += nx * dentro; c.z += nz * dentro;
  const k = -(c.vx * nx + c.vz * nz); if (k <= 0) return;
  c.vx += nx * k * 1.3; c.vz += nz * k * 1.3; c.vx *= 0.86; c.vz *= 0.86;
  const alavanca = onde * (nx * cosseno(c.dir) - nz * sen(c.dir));
  c.giro = lim(c.giro + alavanca * k * 0.35, -4, 4);
  if (k < 1.2) return;
  c.dano += k * k;
  // Preso num canto, o carro treme contra a parede: uma pancada só para quem conta e para quem ouve.
  if (!m.planta.relevo || m.t - c.tBatida > 0.3) { c.tBatida = m.t; m.evento('colidiu', c.autor, -1, { x: c.x - nx * C.raio, y: c.y + 0.7, z: c.z - nz * C.raio, forca: k, credito: c.autor }); }
  violencia(m, c.x, c.z, c.autor, -1);
  if (k > C.capota && c.vtomb === 0) capotar(m, c, k, alavanca);
}

export function capotar(m: Mundo, c: Carro, forca: number, lado: number): void {
  if (c.vtomb !== 0) return;
  c.vtomb = (lado === 0 ? m.rng.sinal() : Math.sign(lado)) * (2.4 + forca * 0.7); c.dano += 10;
  m.contagem.capotagens++; m.evento('capotou', c.autor, -1, { x: c.x, y: c.y + 1, z: c.z, forca, credito: c.autor });
}

/** Com motoristas há sempre carros parados perto uns dos outros. Só estoura junto o que está colado, senão a rua inteira iria em cadeia. */
const ESTACIONADO = 0.5;
/** Explosão ao lado: joga o carro e, de perto, vira. */
export function sacudir(m: Mundo, c: Carro, dx: number, dz: number, f: number, autor: number): void {
  if (c.estado === 'fora' || c.estado === 'queimado') return;
  const d = hyp(dx, dz) || 1;
  if (c.estado === 'parado') { if (m.motoristas) c.dano += f * 30; if (c.tEstoura === Infinity && f > (m.motoristas ? ESTACIONADO : 0.35)) c.tEstoura = m.t + 0.8; return; }
  perderControle(m, c, autor, 0.6, dx / d, dz / d, f * 6);
  c.dano += f * 30; if (f > 0.45) capotar(m, c, 4, dz);
}

/** Atropelamento: quem empurrou a vítima na frente do carro, ou começou o acidente, leva a conta. */
export function atropelar(m: Mundo, c: Carro, p: Pessoa, nx: number, nz: number, v: number): void {
  const empurrou = empurradaPor(m, p), autor = empurrou >= 0 ? empurrou : c.estado === 'desgovernado' ? c.autor : -1, dono = autor === p.id ? -1 : autor;
  m.contagem.atropelamentos++; p.afetado = true;
  m.evento('atropelou', p.id, dono, { x: p.x, y: p.y + 0.7, z: p.z, forca: v, credito: dono });
  violencia(m, p.x, p.z, dono, p.id);
  if (dono >= 0 && vivo(p)) { m.envolver(p.id, 'recebeu', dono, 'atropelado'); m.envolver(dono, 'deu', p.id, 'atropelado'); }
  levantar(m, p); largar(m, p);
  empurrar(m, p, nx * v + c.vx * 0.5, nz * v + c.vz * 0.5, (2.5 + v * 0.9) * m.ajustes.forca, dono);
  if (machucar(m, p, (C.dano + v * C.danoPorVelocidade) * m.ajustes.forca, 'atropelado', dono) && !noAr(p) && !deitado(p)) {
    p.y = m.chao(p.x, p.z) + 0.15; p.vy = 1.8 + v * 0.35; p.lancado = dono >= 0; p.alvo = -1; p.ofensa = null; m.estado(p, 'voando');
  }
  if (c.estado === 'andando' && v > C.assusta) perderControle(m, c, dono, 0.8, 0, -Math.sign(p.z - c.z) || 1, 1);
}
