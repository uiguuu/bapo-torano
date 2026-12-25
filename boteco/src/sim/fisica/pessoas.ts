import { expo } from '../contas.ts';
import { deitado, emMarcha, levado, noAr, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { pessoaNoBotijao } from '../ambiente/botijoes.ts';
import { vidroNoCaminho } from '../ambiente/vidros.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { CADEIA, CONTAGIO, DT, FISICA, LADEIRA } from '../parametros.ts';
import { habilidade } from '../porrada/nivel.ts';
import { alem } from '../regras/ritmo.ts';
import { derrubar } from '../regras/cadeia.ts';
import { bater } from '../regras/quedas.ts';
import { empurradaPor } from '../regras/corpo.ts';
import { derramar, derrubarGarrafa } from '../regras/garrafas.ts';
import { ofender } from '../regras/motivos.ts';
import { virarMesa } from '../regras/moveis.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { angulo, difAng, dist, hyp, lim } from '../util.ts';
import { ALCANCE_VERTICAL } from '../relevo.ts';
import { apoiar } from './apoio.ts';
import { type Batida, colidirFixos } from './fixos.ts';
import { moverNoAr } from './voo.ts';

export function moverPessoas(m: Mundo): void {
  for (const p of m.pessoas) integrar(m, p);
  separarPessoas(m);
  for (const p of m.pessoas) {
    if (levado(p)) continue;
    if (p.sentadoEm < 0 && !noAr(p)) colidirMoveis(m, p);
    vidroNoCaminho(m, p); pessoaNoBotijao(m, p);
    const batida = colidirFixos(m.planta, p, p.y);
    conterNaParede(m, p);
    if (batida && batida.forca > FISICA.pancadaNaParede) baterNaParede(m, p, batida);
    apoiar(m, p);
  }
}

/** Muita gente se empurrando pode espremer alguém contra a parede. Ninguém passa para o outro lado. */
function conterNaParede(m: Mundo, p: Pessoa): void {
  if ((p.x === p.px && p.z === p.pz && p.kx === 0 && p.kz === 0) || m.passa(p.px, p.pz, p.x, p.z)) return;
  p.x = p.px; p.z = p.pz; p.kx = p.kz = 0;
}

function integrar(m: Mundo, p: Pessoa): void {
  p.tEstado += DT;
  if (p.estado === 'embarcado') return; // quem leva é o carro
  if (noAr(p)) return moverNoAr(m, p);
  if (p.sentadoEm >= 0) {
    const c = m.objetos[p.sentadoEm], k = Math.min(1, DT * 12);
    p.x += (c.x - p.x) * k; p.z += (c.z - p.z) * k; p.vx = p.vz = 0;
  } else {
    if (!emMarcha(p)) { const f = expo(-10 * DT); p.vx *= f; p.vz *= f; }
    if (p.rodas.em >= 0) return girar(p); // quem leva é a cadeira de rodas
    p.x += (p.vx + p.kx) * DT; p.z += (p.vz + p.kz) * DT;
  }
  const f = expo(-(p.rola > 0 ? LADEIRA.atrito : deitado(p) ? FISICA.atritoNoChao : FISICA.atritoEmPe) * DT);
  p.kx *= f; p.kz *= f;
  if (hyp(p.kx, p.kz) < 0.05) p.kx = p.kz = 0;
  girar(p);
}
function girar(p: Pessoa): void {
  p.dir += lim(difAng(p.dirAlvo, p.dir), -11 * DT, 11 * DT);
  p.folego = lim(p.folego + (hyp(p.vx, p.vz) > 1.8 ? -7.5 * habilidade(p).cansa : 5) * DT, 0, 100);
  p.raiva = Math.max(0, p.raiva - 0.012 * DT);
}

/** Duas pessoas de frente num corredor da ladeira: quem já emperrou duas vezes passa de lado, em vez de medir força até alguém desistir. */
const espreme = (p: Pessoa) => p.emperros >= 2 && (p.estado === 'andando' || p.estado === 'fugindo');

function separarPessoas(m: Mundo): void {
  const ps = m.pessoas;
  for (let i = 0; i < ps.length; i++) for (const j of m.gentePerto.perto(ps[i].x, ps[i].z)) {
    if (j <= i) continue;
    const a = ps[i], b = ps[j];
    const dx = b.x - a.x, dz = b.z - a.z, rr = a.raio + b.raio, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr || noAr(a) || noAr(b) || Math.abs(a.y - b.y) > ALCANCE_VERTICAL) continue;
    const da = deitado(a), db = deitado(b);
    if (da && db) continue;
    const d = Math.sqrt(d2) || 0.001, nx = dx / d, nz = dz / d;
    trombar(m, a, b, nx, nz); trombar(m, b, a, -nx, -nz);
    if (da || db) continue; // passa por cima de quem está no chão
    const s = (rr - d) * (espreme(a) || espreme(b) ? 0.06 : 0.5);
    const pa = a.sentadoEm >= 0 ? 0 : b.sentadoEm >= 0 ? 2 : 1, pb = b.sentadoEm >= 0 ? 0 : a.sentadoEm >= 0 ? 2 : 1;
    a.x -= nx * s * pa; a.z -= nz * s * pa; b.x += nx * s * pb; b.z += nz * s * pb;
  }
}

/** a bate em b na direção n. Empurrão forte derruba em sequência; correria só dá encontrão. */
function trombar(m: Mundo, a: Pessoa, b: Pessoa, nx: number, nz: number): void {
  if (deitado(b)) return;
  const k = a.kx * nx + a.kz * nz;
  if (k > CADEIA.velocidadeMinima && derrubar(m, a, b, nx, nz, k)) { a.kx *= CADEIA.sobra; a.kz *= CADEIA.sobra; return; }
  const v = a.vx * nx + a.vz * nz;
  const correndo = a.estado === 'fugindo' || a.estado === 'perseguindo';
  if (!correndo || v <= 1.9 || a.alvo === b.id || b.alvo === a.id || m.t - b.tEmpurrao <= 3 || m.t <= b.tDecisao + 0.5 || semControle(b)) return;
  b.tEmpurrao = m.t; b.empurradoPor = a.id; b.afetado = true;
  if (!m.rng.chance(0.3 * alem(m, CONTAGIO.esbarrao))) return;
  m.evento('trombada', a.id, b.id, { x: b.x, z: b.z, forca: v });
  a.vx *= 0.3; a.vz *= 0.3;
  if (b.sentadoEm < 0) { b.kx = nx * 1.8; b.kz = nz * 1.8; }
  if (m.rng.chance(0.4)) derramar(m, b.x + nx * 0.35, b.z + nz * 0.35, 0.26, a.id);
  ofender(m, b, a.id, 'esbarrao', 0.42);
}

/** Jogado contra parede, balcão ou geladeira. No balcão, as garrafas de perto caem. */
function baterNaParede(m: Mundo, p: Pessoa, b: Batida): void {
  m.contagem.pancadas++;
  const autor = empurradaPor(m, p);
  m.evento('bateu', p.id, -1, { x: p.x - b.nx * p.raio, y: p.y + 0.6, z: p.z - b.nz * p.raio, forca: b.forca, credito: autor });
  for (let i = m.quantosMoveis; i < m.objetos.length; i++) {
    const g = m.objetos[i];
    if (g.estado === 'pe' && g.mesa < 0 && dist(g, p) < 1 && g.y - m.chao(g.x, g.z) > 0.5 && m.alcanca(p.x, p.z, g.x, g.z))
      derrubarGarrafa(m, g, angulo(b.nx, b.nz), autor);
  }
  if (p.estado === 'voando') return; // o tombo ainda vem
  bater(m, p, autor, b.forca * 1.6, 0.9 + b.forca * 0.12, 'parede', null);
}

function colidirMoveis(m: Mundo, p: Pessoa): void {
  if (deitado(p) && hyp(p.kx, p.kz) < 0.4) return;
  for (const i of m.moveisPerto.perto(p.x, p.z)) {
    const o = m.objetos[i];
    if (o.estado === 'mao' || o.estado === 'voando' || o.ocupante >= 0) continue;
    const dx = o.x - p.x, dz = o.z - p.z, rr = o.raio + p.raio, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr) continue;
    const d = Math.sqrt(d2) || 0.001;
    if (i < m.quantosViram) baterNaMesa(m, p, o, dx / d, dz / d, rr - d); else baterNaCadeira(m, p, o, dx / d, dz / d, rr - d);
  }
}

function baterNaMesa(m: Mundo, p: Pessoa, o: Objeto, nx: number, nz: number, s: number): void {
  const k = p.kx * nx + p.kz * nz, v = p.vx * nx + p.vz * nz, autor = empurradaPor(m, p);
  if (o.estado === 'pe' && k > 2.0 && m.rng.chance(k > 3 ? 0.95 : 0.75)) {
    virarMesa(m, o, nx, nz, autor >= 0 || semControle(p) ? autor : p.id, k * 0.8, autor >= 0 && m.rng.chance(0.55) ? autor : p.id);
  } else if (o.estado === 'pe' && v > 2.3 && p.tPreso > 0.25 && m.rng.chance(0.03)) {
    virarMesa(m, o, nx, nz, p.id, 1.2);
  }
  const { cede, leva } = FICHAS[o.tipo].movel!, f = o.estado === 'pe' ? leva.pe : leva.caido, forte = Math.max(k, v * 0.6);
  if (forte > 0.4) { o.vx += nx * forte * f; o.vz += nz * forte * f; }
  p.x -= nx * s * (1 - cede); p.z -= nz * s * (1 - cede); o.x += nx * s * cede; o.z += nz * s * cede;
  if (k > 0) { p.kx -= nx * k * 0.8; p.kz -= nz * k * 0.8; }
}

function baterNaCadeira(m: Mundo, p: Pessoa, o: Objeto, nx: number, nz: number, s: number): void {
  const forte = Math.max(p.kx * nx + p.kz * nz, p.vx * nx + p.vz * nz), { cede, leva } = FICHAS[o.tipo].movel!;
  if (o.estado === 'pe' && forte > 2.0) {
    const autor = empurradaPor(m, p); o.estado = 'caida'; o.tombDir = angulo(nx, nz);
    o.autor = autor >= 0 || semControle(p) ? autor : p.id; m.sujou = true;
  }
  if (forte > 0.2) { const f = o.estado === 'pe' ? leva.pe : leva.caido; o.vx += nx * forte * f; o.vz += nz * forte * f; }
  p.x -= nx * s * (1 - cede); p.z -= nz * s * (1 - cede); o.x += nx * s * cede; o.z += nz * s * cede;
}
