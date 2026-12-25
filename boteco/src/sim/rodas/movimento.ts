import { cosseno, sen } from '../contas.ts';
import { consciente, emMarcha } from '../estados.ts';
import { colidirFixos } from '../fisica/fixos.ts';
import type { Mundo } from '../mundo.ts';
import { DT, FISICA, LADEIRA } from '../parametros.ts';
import { DEGRAU } from '../relevo.ts';
import type { Limite } from '../planta.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, difAng, hyp, lim } from '../util.ts';
import { baterNosFixos, encontrarCoisas, encontrarGente, encontrarVidros, tombar } from './batidas.ts';
import { cuidarDeQuemUsa, soltar } from './posse.ts';
import { type Rodado, RODAS } from './rodado.ts';

/** Um passo de tudo que tem rodas. Vem depois das pessoas e antes dos carros. */
export function moverRodados(m: Mundo): void {
  for (const r of m.rodados) {
    r.px = r.x; r.py = r.y; r.pz = r.z; r.pdir = r.dir; r.ptomb = r.tomb;
    cuidarDeQuemUsa(m, r);
    if (r.estado === 'voando') voar(m, r);
    else if (r.estado === 'tombado') arrastar(m, r);
    else rodar(m, r);
  }
}

const solta = (r: Rodado) => r.empurrador < 0;
/** Ainda vai bater em alguma coisa sem ajuda de ninguém? */
export const rodadoPerigoso = (r: Rodado) => r.estado === 'voando' || (solta(r) && r.autor >= 0 && hyp(r.vx, r.vz) > 0.8);

/** Largada no meio do caminho, os outros dão a volta. */
export const bloqueioDoRodado = (r: Rodado): Limite[] => (
  r.empurrador >= 0 || r.ocupante >= 0 || hyp(r.vx, r.vz) > 0.4
    ? [] : [{ x0: r.x - 0.2, x1: r.x + 0.2, z0: r.z - 0.2, z1: r.z + 0.2 }]
);

function rodar(m: Mundo, r: Rodado): void {
  const dono = r.ocupante >= 0 ? m.pessoas[r.ocupante] : null, quem = r.empurrador >= 0 ? m.pessoas[r.empurrador] : null;
  // Empurrão em quem está sentado vai para as rodas
  if (dono) {
    r.x += dono.x - dono.px; r.z += dono.z - dono.pz; r.vx += dono.kx * 0.55; r.vz += dono.kz * 0.55;
    if (hyp(dono.kx, dono.kz) > 1.5 && dono.empurradoPor >= 0) r.autor = dono.empurradoPor; dono.kx = dono.kz = 0;
  }
  if (quem) seguirQuemEmpurra(m, r, quem); else { rolar(m, r, dono); r.x += r.vx * DT; r.z += r.vz * DT; }
  encontrarVidros(m, r); encontrarCoisas(m, r); baterNosFixos(m, r);
  if (!m.passa(r.px, r.pz, r.x, r.z)) { r.x = r.px; r.z = r.pz; r.vx = r.vz = 0; }
  if (r.estado === 'pe') { apoiar(m, r); encontrarGente(m, r); }
  if (quem && r.empurrador === quem.id) recuar(m, r, quem);
  if (r.estado === 'pe') { const h = m.chao(r.x, r.z); if (Math.abs(h - r.y) < DEGRAU) r.y = h; }
  if (r.ocupante >= 0) levar(m, r, m.pessoas[r.ocupante]);
}

/** A coisa fica na frente de quem empurra e copia a velocidade dele. */
function seguirQuemEmpurra(m: Mundo, r: Rodado, p: Pessoa): void {
  r.dir += lim(difAng(p.dir, r.dir), -9 * DT, 9 * DT);
  const ax = p.x + sen(r.dir) * RODAS.braco, az = p.z + cosseno(r.dir) * RODAS.braco, k = Math.min(1, DT * 16);
  const dx = (ax - r.x) * k + p.vx * DT * (1 - k),
    dz = (az - r.z) * k + p.vz * DT * (1 - k), d = hyp(dx, dz), v = hyp(p.vx, p.vz), passo = (v + 1.4) * DT,
    f = d > passo ? passo / d : 1;
  r.x += dx * f; r.z += dz * f; r.vx = sen(r.dir) * v; r.vz = cosseno(r.dir) * v; // a força da batida é a do passo de quem empurra, não a do ajuste de posição
  if (hyp(r.x - p.x, r.z - p.z) > 1.4 || !m.passa(p.x, p.z, r.x, r.z)) soltar(m, r);
}
/** Travou num obstáculo: quem empurra para junto, em vez de passar por dentro. */
function recuar(m: Mundo, r: Rodado, p: Pessoa): void {
  const dx = p.x - r.x, dz = p.z - r.z, d = hyp(dx, dz) || 0.001, falta = RODAS.braco * 0.82 - d;
  if (falta <= 0) return;
  const x = p.x, z = p.z;
  p.x += (dx / d) * falta; p.z += (dz / d) * falta; colidirFixos(m.planta, p, p.y);
  if (!m.alcanca(x, z, p.x, p.z)) { p.x = x; p.z = z; } else p.y = m.chao(p.x, p.z);
}

/** Sem ninguém empurrando: a descida puxa, o atrito segura, e quem está sentado freia, desvia ou toca as rodas. */
function rolar(m: Mundo, r: Rodado, p: Pessoa | null): void {
  const s = m.planta.relevo.inclinacao(r.x, r.z), v = hyp(r.vx, r.vz), g = FISICA.gravidade * m.ajustes.gravidade * RODAS.puxa;
  if (p && consciente(p) && emMarcha(p) && r.autor < 0) r.travada = false;
  if (r.travada && v < 0.6) {
    r.vx = r.vz = 0;
    if (m.t - r.tSolta > 0.6) r.autor = -1; // o empurrão já passou: sem isto o freio não soltava mais
    return;
  }
  r.vx -= s.x * g * DT; r.vz -= s.z * g * DT;
  let segura: number = RODAS.atrito;
  if (p && consciente(p)) {
    const tocando = emMarcha(p) && r.autor < 0;
    if (tocando) {
      const k = RODAS.impulso * DT, dx = p.vx - r.vx, dz = p.vz - r.vz, d = hyp(dx, dz) || 1;
      r.vx += (dx / d) * Math.min(d, k) + s.x * g * DT; r.vz += (dz / d) * Math.min(d, k) + s.z * g * DT; segura = 0;
    }
    else if (m.t - r.tSolta > 0.5 + (1 - p.agilidade) * 1.1) { segura = RODAS.freio * (0.6 + p.forca * 0.5); desviar(m, r, p, v); }
  }
  const n = hyp(r.vx, r.vz), f = n > 0 ? Math.max(0, n - segura * DT) / n : 0; r.vx *= f; r.vz *= f;
  if (n > RODAS.maxima) { r.vx *= RODAS.maxima / n; r.vz *= RODAS.maxima / n; }
  if (n < 0.25 && r.autor >= 0 && m.t - r.tSolta > 0.6) { r.autor = -1; if (p) r.travada = !emMarcha(p); }
  if (n > 0.3) r.dir += lim(difAng(angulo(r.vx, r.vz), r.dir), -7 * DT, 7 * DT);
}

/** Quem está sentado joga o corpo para o lado que tem espaço. */
function desviar(m: Mundo, r: Rodado, p: Pessoa, v: number): void {
  if (v < 1.2) return;
  const fx = r.vx / v,
    fz = r.vz / v,
    aberto = (l: number) => {
      const x = r.x + fx * 1.7 + fz * l, z = r.z + fz * 1.7 - fx * l;
      return m.planta.fixosPerto(x, z).some(
        (f) => r.y < f.h && x > f.x0 - 0.35 && x < f.x1 + 0.35 && z > f.z0 - 0.35 && z < f.z1 + 0.35
      )
        ? 0 : 1;
    };
  if (aberto(0)) return;
  const lado = aberto(1) - aberto(-1), k = RODAS.desvio * (0.5 + p.agilidade) * DT * lado; r.vx += fz * k; r.vz -= fx * k;
}

/** Acompanha o chão. Escada e beirada não são lugar de roda. */
function apoiar(m: Mundo, r: Rodado): void {
  const h = m.chao(r.x, r.z), s = m.planta.relevo.inclinacao(r.x, r.z), v = hyp(r.vx, r.vz);
  if (r.y > h + DEGRAU) { r.estado = 'voando'; r.vy = 0; tombar(m, r, Math.max(v, 2)); return; }
  if (h > r.y + DEGRAU) { r.x = r.px; r.z = r.pz; r.vx = r.vz = 0; return; }
  r.y = h;
  if (hyp(s.x, s.z) >= LADEIRA.ingreme && v > 0.7) tombar(m, r, Math.max(v, 1.6));
}

function levar(m: Mundo, r: Rodado, p: Pessoa): void {
  p.x = r.x; p.z = r.z; p.y = r.y; if (!emMarcha(p)) { p.vx = p.vz = 0; }
  // Em movimento olha para a frente; parado, vira para quem quiser.
  if (hyp(r.vx, r.vz) > 0.3) p.dir = p.dirAlvo = r.dir; else r.dir += lim(difAng(p.dir, r.dir), -6 * DT, 6 * DT);
  if (!m.passa(p.px, p.pz, p.x, p.z)) { p.x = r.x = p.px; p.z = r.z = p.pz; }
}

function voar(m: Mundo, r: Rodado): void {
  r.vy -= FISICA.gravidade * m.ajustes.gravidade * DT; r.x += r.vx * DT; r.z += r.vz * DT; r.y += r.vy * DT; r.tomb += 3 * DT;
  const c = { x: r.x, z: r.z, raio: RODAS.raioFixo, kx: r.vx, kz: r.vz }; colidirFixos(m.planta, c, r.y); r.x = c.x; r.z = c.z; r.vx = c.kx; r.vz = c.kz;
  const h = m.chao(r.x, r.z); if (r.y > h) return;
  r.y = h; r.estado = 'tombado'; r.vx *= 0.5; r.vz *= 0.5;
  m.evento('rodas-tombou', r.autor, -1, { x: r.x, y: h + 0.3, z: r.z, forca: -r.vy, credito: r.autor, rodado: r.tipo }); r.vy = 0;
}

/** Deitada, só escorrega até parar. */
function arrastar(m: Mundo, r: Rodado): void {
  r.tomb += (1 - r.tomb) * Math.min(1, DT * 9);
  const v = hyp(r.vx, r.vz);
  if (v < 0.05) {
    r.vx = r.vz = 0; r.autor = -1;
  } else { const f = Math.max(0, v - 5 * DT) / v; r.vx *= f; r.vz *= f; r.x += r.vx * DT; r.z += r.vz * DT; }
  const c = { x: r.x, z: r.z, raio: RODAS.raioFixo }; colidirFixos(m.planta, c, r.y); r.x = c.x; r.z = c.z;
  if (!m.passa(r.px, r.pz, r.x, r.z)) { r.x = r.px; r.z = r.pz; r.vx = r.vz = 0; }
  const h = m.chao(r.x, r.z); if (r.y > h + DEGRAU) { r.estado = 'voando'; r.vy = 0; } else if (h > r.y + DEGRAU) { r.x = r.px; r.z = r.pz; } else r.y = h;
}
