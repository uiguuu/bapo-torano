import { botijaoNoCaminho } from '../ambiente/botijoes.ts';
import { quebrarVidro } from '../ambiente/vidros.ts';
import { deitado, noAr, vivo } from '../estados.ts';
import { colidirFixos } from '../fisica/fixos.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { VIDRO } from '../parametros.ts';
import { violencia } from '../regras/combate.ts';
import { empurrar, largar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { virarMesa } from '../regras/moveis.ts';
import { ofender } from '../regras/motivos.ts';
import { cairNoChao } from '../regras/quedas.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, hyp } from '../util.ts';
import { descer } from './posse.ts';
import { type Rodado, RODAS } from './rodado.ts';

/** O que uma coisa com rodas faz com o que encontra no caminho, e o que fazem com ela. Crédito sempre de quem a fez disparar. */

const PESO: Record<Rodado['tipo'], number> = { cadeira: 1, carrinho: 0.8 };
/** Em rotina, uma encostada é só uma encostada. */
const valendo = (m: Mundo) => m.fase === 'confusao' || m.fase === 'calmaria' || m.fase === 'incidente';
/** Quem responde pela batida: quem a soltou ou, se ela ainda está nas mãos de alguém, quem empurra. */
export const responsavel = (r: Rodado) => (r.autor >= 0 ? r.autor : r.empurrador >= 0 ? r.empurrador : r.ocupante);

/** Vira de lado e joga longe quem estava sentado. */
export function tombar(m: Mundo, r: Rodado, forca: number): void {
  const p = r.ocupante >= 0 ? m.pessoas[r.ocupante] : null, autor = r.autor;
  if (r.empurrador >= 0) { m.pessoas[r.empurrador].rodas.empurra = -1; r.empurrador = -1; }
  if (r.estado === 'pe') {
    r.estado = 'tombado'; m.sujou = true; m.evento('rodas-tombou', autor, r.ocupante, { x: r.x, y: r.y + 0.4, z: r.z, forca, credito: autor, rodado: r.tipo });
  }
  r.travada = false;
  if (!p) return;
  descer(r, p); if (!vivo(p) || noAr(p)) return;
  p.afetado = true;
  empurrar(m, p, r.vx || 0.01, r.vz, Math.max(1.6, forca * 1.05), autor);
  if (r.estado === 'voando') { p.lancado = autor >= 0; p.vy = 0; p.alvo = -1; p.ofensa = null; m.estado(p, 'voando'); return; }
  if (machucar(m, p, (2 + forca * 2.2) * m.ajustes.forca, 'rodas', autor)) cairNoChao(m, p, m.rng.entre(1.2, 2), autor);
}

export function baterNosFixos(m: Mundo, r: Rodado): void {
  if (r.estado !== 'pe') return;
  const c = { x: r.x, z: r.z, raio: RODAS.raioFixo, kx: r.vx, kz: r.vz }, b = colidirFixos(m.planta, c, r.y);
  r.x = c.x; r.z = c.z; if (!b) return;
  if (r.empurrador < 0) { r.vx = c.kx; r.vz = c.kz; }
  if (b.forca < 1.6 || r.empurrador >= 0) return;
  m.evento(
    'rodas-bateu', r.autor, r.ocupante,
    { x: r.x - b.nx * RODAS.raioFixo, y: r.y + 0.4, z: r.z - b.nz * RODAS.raioFixo, forca: b.forca, credito: r.autor, rodado: r.tipo }
  );
  if (valendo(m)) violencia(m, r.x, r.z, r.autor, r.ocupante);
  if (b.forca > RODAS.tomba) { r.vx = -b.nx * b.forca * 0.4; r.vz = -b.nz * b.forca * 0.4; tombar(m, r, b.forca); r.vx *= -0.6; r.vz *= -0.6; }
}

/** Vidraça na altura das rodas: quebra com a mesma conta de energia dos corpos. */
export function encontrarVidros(m: Mundo, r: Rodado): void {
  const v = hyp(r.vx, r.vz);
  for (let i = 0; i < m.vidros.length; i++) {
    const g = m.planta.vidros[i]; if (m.vidros[i].quebrado || r.y > g.h || (g.base !== undefined && r.y + 1.2 < g.base)) continue;
    if (r.x < g.x0 - RODAS.raioFixo || r.x > g.x1 + RODAS.raioFixo || r.z < g.z0 - RODAS.raioFixo || r.z > g.z1 + RODAS.raioFixo) continue;
    const contra = Math.abs(g.eixo === 'x' ? r.vz : r.vx), energia = contra * contra * (1 + (r.ocupante >= 0 ? VIDRO.massaDoCorpo : 0)) * 0.8;
    if (energia > VIDRO.resistencia) { quebrarVidro(m, i, r.autor, r.x, r.z, energia); r.vx *= 0.7; r.vz *= 0.7; continue; }
    if (g.eixo === 'x') { r.z = r.pz; r.vz *= -0.3; } else { r.x = r.px; r.vx *= -0.3; }
    if (v > RODAS.tomba) tombar(m, r, v);
  }
}

export function encontrarCoisas(m: Mundo, r: Rodado): void {
  const c = { x: r.x, z: r.z, raio: RODAS.raioFixo };
  if (m.botijoes.length && botijaoNoCaminho(m, c, r.y, r.vx, r.vz, responsavel(r))) { r.x = c.x; r.z = c.z; r.vx *= -0.3; r.vz *= -0.3; }
  for (const i of m.moveisPerto.perto(r.x, r.z)) {
    const o = m.objetos[i]; if (o.estado === 'mao' || o.estado === 'voando' || o.estado === 'quebrada' || Math.abs(o.y - r.y) > 0.8) continue;
    const dx = o.x - r.x, dz = o.z - r.z, rr = o.raio + RODAS.raioFixo, d = hyp(dx, dz) || 0.001; if (d >= rr) continue;
    const nx = dx / d, nz = dz / d, k = r.vx * nx + r.vz * nz;
    if (o.estado === 'pe' && k > RODAS.vira && valendo(m)) virarMesa(m, o, nx, nz, responsavel(r), k);
    const firme = o.ocupante >= 0 ? 1 : FICHAS[o.tipo].movel!.firme;
    r.x -= nx * (rr - d) * firme; r.z -= nz * (rr - d) * firme; if (o.ocupante < 0) { o.x += nx * (rr - d) * (1 - firme); o.z += nz * (rr - d) * (1 - firme); }
    if (k <= 0) continue;
    if (o.ocupante < 0) { o.vx += nx * k * 0.5; o.vz += nz * k * 0.5; }
    r.vx -= nx * k * firme; r.vz -= nz * k * firme;
  }
  for (const o of m.rodados) { // uma coisa com rodas empurra a outra
    if (o === r || Math.abs(o.y - r.y) > 0.8) continue;
    const dx = o.x - r.x, dz = o.z - r.z, d = hyp(dx, dz) || 0.001, rr = RODAS.raio * 1.8; if (d >= rr) continue;
    const nx = dx / d, nz = dz / d, k = (r.vx - o.vx) * nx + (r.vz - o.vz) * nz;
    r.x -= nx * (rr - d) * 0.5; r.z -= nz * (rr - d) * 0.5;
    if (k <= 0.2) continue;
    r.vx -= nx * k * 0.6; r.vz -= nz * k * 0.6; o.vx += nx * k * 0.7; o.vz += nz * k * 0.7;
    if (k > 1) { o.travada = false; o.autor = responsavel(r); o.tSolta = m.t; }
  }
}

export function encontrarGente(m: Mundo, r: Rodado): void {
  for (const i of m.gentePerto.perto(r.x, r.z)) {
    const p = m.pessoas[i]; if (p.id === r.ocupante || p.id === r.empurrador || noAr(p) || Math.abs(p.y - r.y) > 0.8 || p.rodas.em >= 0) continue;
    const dx = p.x - r.x, dz = p.z - r.z, d = hyp(dx, dz) || 0.001, rr = RODAS.raio + p.raio; if (d >= rr) continue;
    const nx = dx / d, nz = dz / d, k = (r.vx - p.vx * 0.5) * nx + (r.vz - p.vz * 0.5) * nz, chao = deitado(p);
    if (k > RODAS.derruba && valendo(m) && !(m.t - (r.tocou[p.id] ?? -9) < 3)) {
      r.tocou[p.id] = m.t; atropelar(m, r, p, nx, nz, k); if (r.estado !== 'pe') return; continue;
    }
    if (chao) continue; // devagar, contorna quem está no chão
    const s = rr - d; p.x += nx * s * 0.6; p.z += nz * s * 0.6; r.x -= nx * s * 0.4; r.z -= nz * s * 0.4;
    if (k > 0) { r.vx -= nx * k * 0.5; r.vz -= nz * k * 0.5; }
    colidirFixos(m.planta, p, p.y); if (!m.alcanca(p.px, p.pz, p.x, p.z)) { p.x = p.px; p.z = p.pz; }
    const h = m.chao(p.x, p.z); if (Math.abs(h - p.y) < 0.4) p.y = h;
  }
}

function atropelar(m: Mundo, r: Rodado, p: Pessoa, nx: number, nz: number, k: number): void {
  const quem = responsavel(r), autor = quem === p.id ? -1 : quem, caido = deitado(p);
  m.contagem.rodadas++; p.afetado = true;
  m.evento('rodas-atropelou', p.id, autor, { x: p.x, y: p.y + 0.5, z: p.z, forca: k, credito: autor, rodado: r.tipo });
  violencia(m, p.x, p.z, autor, p.id);
  if (vivo(p) && autor >= 0) { m.envolver(p.id, 'recebeu', autor, 'rodas'); m.envolver(autor, 'deu', p.id, 'rodas'); }
  largar(m, p); empurrar(m, p, nx, nz, (1.4 + k * 0.95) * PESO[r.tipo] * m.ajustes.forca, autor);
  if (machucar(m, p, (RODAS.dano + k * RODAS.danoPorVelocidade) * PESO[r.tipo] * m.ajustes.forca, 'rodas', autor) && !caido) {
    p.queda = angulo(nx, nz); cairNoChao(m, p, m.rng.entre(1, 1.8), autor); if (autor >= 0) ofender(m, p, autor, 'rodas', 0.55);
  }
  r.vx -= nx * k * 0.45; r.vz -= nz * k * 0.45;
  if (k > RODAS.tomba * 1.3 || (caido && k > RODAS.tomba * 0.8)) tombar(m, r, k * 0.8);
}
