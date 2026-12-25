import { expo } from '../contas.ts';
import { alturaCorpo, deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { objetoNoBotijao } from '../ambiente/botijoes.ts';
import { objetoNoVidro } from '../ambiente/vidros.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { CORPO, DT, FISICA, LADEIRA } from '../parametros.ts';
import { DEGRAU } from '../relevo.ts';
import { impacto } from '../regras/combate.ts';
import { derrubarGarrafa, quebrar } from '../regras/garrafas.ts';
import { virarMesa } from '../regras/moveis.ts';
import type { Objeto } from '../tipos.ts';
import { angulo, hyp } from '../util.ts';
import { colidirFixos } from './fixos.ts';
import { preso, resgatar } from './resgate.ts';

export function moverObjetos(m: Mundo): void {
  for (const o of m.objetos) {
    if (o.estado === 'quebrada') continue;
    if (o.estado === 'mao') segurar(m, o);
    else if (o.estado === 'voando') voar(m, o);
    else repousar(m, o);
  }
  separarMoveis(m);
}

function segurar(m: Mundo, o: Objeto): void {
  const p = m.pessoas[o.reserva];
  o.x = p.x; o.z = p.z; o.y = p.y + CORPO.maos; o.rot = p.dir; o.tomb = 0;
}

function repousar(m: Mundo, o: Objeto): void {
  o.tomb += ((o.estado === 'caida' ? 1 : 0) - o.tomb) * Math.min(1, DT * 9);
  const { movel } = FICHAS[o.tipo];
  if (!movel) return; // acompanha a mesa: acompanharMesas cuida disso no fim do passo
  if (o.estado === 'caida') escorrer(m, o);
  // Empurrado por outro móvel, ainda precisa achar o chão.
  if (o.vx === 0 && o.vz === 0 && o.x === o.px && o.z === o.pz && Math.abs(o.y - m.chao(o.x, o.z)) < 0.12) return;
  if (o.ocupante >= 0) { o.vx = o.vz = 0; return; }
  o.x += o.vx * DT; o.z += o.vz * DT;
  const f = expo(-movel.atrito * DT);
  o.vx *= f; o.vz *= f;
  if (hyp(o.vx, o.vz) < 0.04) o.vx = o.vz = 0;
  if (m.vidros.length) objetoNoVidro(m, o);
  objetoNoBotijao(m, o);
  colidirFixos(m.planta, o, o.y);
  assentar(m, o);
}

/** Móvel caído na escada vai descendo. */
function escorrer(m: Mundo, o: Objeto): void {
  const s = m.planta.relevo.inclinacao(o.x, o.z); if (hyp(s.x, s.z) < LADEIRA.ingreme) return;
  o.vx -= s.x * FISICA.gravidade * LADEIRA.puxa * DT; o.vz -= s.z * FISICA.gravidade * LADEIRA.puxa * DT;
}
/** Acompanha o chão, ou cai se passou da beirada. */
function assentar(m: Mundo, o: Objeto): void {
  const h = m.chao(o.x, o.z);
  if (o.y > h + DEGRAU) {
    o.estado = 'voando'; o.ativo = false; o.pretendido = -1; o.tVoo = 0; o.vy = 0; o.giro = 3; m.sujou = true;
    perderGarrafas(m, o); return;
  }
  if (h > o.y + DEGRAU) { o.x = o.px; o.z = o.pz; o.vx = o.vz = 0; return; }
  o.y = h;
}

/** Fim do passo: o que foi empurrado para cima de um degrau baixo, por móvel, gente, carrinho ou carro, sobe na hora. Descer e cair ficam para assentar. */
export function subirDegraus(m: Mundo): void {
  for (const o of m.objetos) {
    if ((o.x === o.px && o.z === o.pz) || o.estado === 'mao' || o.estado === 'voando') continue;
    const h = m.chao(o.x, o.z); if (h > o.y && h <= o.y + DEGRAU) o.y = h;
  }
}

const perderGarrafas = (m: Mundo, o: Objeto) => {
  if (!FICHAS[o.tipo].vira) return; // a cadeira também sabe de que mesa é, mas nada fica em cima dela
  for (let i = m.quantosMoveis; i < m.objetos.length; i++) {
    const g = m.objetos[i]; if (g.mesa === o.id && g.estado === 'pe') derrubarGarrafa(m, g, angulo(o.vx, o.vz), o.autor);
  }
};

/** Garrafa em pé anda tudo o que a mesa andou no passo, contando encontrão entre móveis, carro e explosão. */
export function acompanharMesas(m: Mundo): void {
  for (let i = m.quantosMoveis; i < m.objetos.length; i++) {
    const o = m.objetos[i]; if (o.estado !== 'pe' || o.mesa < 0) continue;
    const mesa = m.objetos[o.mesa]; if (mesa.estado === 'pe') { o.x += mesa.x - mesa.px; o.y += mesa.y - mesa.py; o.z += mesa.z - mesa.pz; }
  }
}

/** Que parte do caminho o primeiro móvel anda quando dois se encostam: o mais leve é que sai do lugar. */
const cede = (a: number, b: number) => (a === b ? 0.5 : a > b ? 0.1 : 0.9);

function separarMoveis(m: Mundo): void {
  const mv = m.objetos;
  for (let i = 0; i < m.quantosMoveis; i++) {
    const a = mv[i];
    if (a.estado === 'mao' || a.estado === 'voando') continue;
    for (const j of m.moveisPerto.perto(a.x, a.z)) {
      if (j <= i) continue;
      const b = mv[j];
      if (b.estado === 'mao' || b.estado === 'voando') continue;
      // cadeira encostada na mesa
      if (i < m.quantosViram && a.vx === 0 && a.vz === 0 && b.vx === 0 && b.vz === 0 && a.x === a.px && b.x === b.px && FICHAS[b.tipo].assento) continue;
      const dx = b.x - a.x, dz = b.z - a.z, rr = (a.raio + b.raio) * 0.96, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), s = rr - d, nx = dx / d, nz = dz / d;
      const fa = a.ocupante >= 0 ? 0 : cede(FICHAS[a.tipo].massa, FICHAS[b.tipo].massa), fb = b.ocupante >= 0 ? 0 : 1 - fa;
      a.x -= nx * s * fa; a.z -= nz * s * fa; b.x += nx * s * fb; b.z += nz * s * fb;
      colidirFixos(m.planta, a, a.y); colidirFixos(m.planta, b, b.y);
    }
  }
}

// -------------------------------------------------------------------- voo

const pousou = (m: Mundo, o: Objeto, forca: number) =>
  m.evento('aterrissou', o.autor, -1, { x: o.x, y: Math.max(m.chao(o.x, o.z), o.y), z: o.z, obj: o.id, objeto: o.tipo, forca });

/** Quebra na batida, se for de quebrar. */
function espatifar(m: Mundo, o: Objeto, forca: number): boolean {
  if (!FICHAS[o.tipo].quebra) return false;
  pousou(m, o, forca); return quebrar(m, o, forca);
}

function voar(m: Mundo, o: Objeto): void {
  o.tVoo += DT;
  o.vy -= FISICA.gravidade * m.ajustes.gravidade * DT;
  o.x += o.vx * DT; o.y += o.vy * DT; o.z += o.vz * DT;
  o.rot += o.giro * DT; o.tomb = Math.min(1, o.tomb + DT * 3);
  const dirV = angulo(o.vx, o.vz);
  const chao = m.chao(o.x, o.z);
  if (o.ativo && o.y > chao + 0.1 && (acertarGente(m, o) || acertarMesa(m, o))) return;
  if (preso(o)) { resgatar(m, o); if (o.y <= chao) tocarChao(m, o, dirV, chao); return; }
  if (m.vidros.length && objetoNoVidro(m, o)) { if (espatifar(m, o, 1)) return; o.ativo = false; }
  if (objetoNoBotijao(m, o)) o.ativo = false;
  if (acertarFixo(m, o)) return;
  if (o.y <= chao) tocarChao(m, o, dirV, chao);
}

function acertarGente(m: Mundo, o: Objeto): boolean {
  const { arremesso } = FICHAS[o.tipo]; if (!arremesso) return false;
  for (const p of m.pessoas) {
    if ((p.id === o.autor && o.tVoo < 0.5) || deitado(p) || noAr(p)) continue;
    if (o.y > alturaCorpo(p) + (p.estado === 'abaixado' ? -0.3 : 0.12)) continue; // abaixou, passou por cima
    if (hyp(p.x - o.x, p.z - o.z) > p.raio + arremesso.raio) continue;
    impacto(m, o, p);
    return true;
  }
  return false;
}

function acertarMesa(m: Mundo, o: Objeto): boolean {
  for (let i = 0; i < m.quantosViram; i++) {
    const mesa = m.objetos[i];
    // Mesa virada também serve de barricada.
    if (o.y - mesa.y > 0.95 || hyp(mesa.x - o.x, mesa.z - o.z) > mesa.raio + 0.12) continue;
    o.ativo = false;
    pousou(m, o, 1);
    if (quebrar(m, o, 1)) return true;
    if (m.rng.chance(0.85)) virarMesa(m, mesa, o.vx, o.vz, o.autor, 2.4);
    o.vx *= -0.2; o.vz *= -0.2; o.vy = 1.4;
    return true;
  }
  return false;
}

/** Paredes, balcão e outros móveis presos no chão. Devolve true se o objeto se quebrou. */
function acertarFixo(m: Mundo, o: Objeto): boolean {
  const xa = o.x, za = o.z, l = m.planta.limite;
  const fixo = m.planta.fixos.find((r) => o.y < r.h && o.x > r.x0 - o.raio && o.x < r.x1 + o.raio && o.z > r.z0 - o.raio && o.z < r.z1 + o.raio);
  let bateu = false;
  if (fixo) {
    if (o.y > fixo.h - 0.35 && o.vy <= 0) { // caiu em cima
      const f = fixo.nome === 'balcao' ? 1.6 : 0.8;
      o.y = fixo.h; o.vy = 1.2; o.vx += f * (fixo.cai?.x ?? 0); o.vz += f * (fixo.cai?.z ?? 1); bateu = true;
    } else { colidirFixos(m.planta, o, o.y); bateu = o.x !== xa || o.z !== za; }
  }
  if (o.x < l.x0 + o.raio || o.x > l.x1 - o.raio || o.z < l.z0 + o.raio || o.z > l.z1 - o.raio) { colidirFixos(m.planta, o); bateu = true; }
  if (bateu) o.giro *= -0.6;
  if (!bateu) return false;
  if (espatifar(m, o, 1)) return true;
  if (o.ativo) pousou(m, o, 1);
  o.ativo = false;
  if (Math.abs(o.x - xa) > 1e-6) o.vx *= -0.35;
  if (Math.abs(o.z - za) > 1e-6) o.vz *= -0.35;
  return false;
}

function tocarChao(m: Mundo, o: Objeto, dirV: number, chao: number): void {
  o.y = chao;
  const { quebra } = FICHAS[o.tipo];
  if (o.ativo) pousou(m, o, quebra ? 0.7 : 0.8);
  if (quebrar(m, o, 0.7)) return;
  o.ativo = false;
  if (o.vy < -2.2) { o.vy *= -0.38; o.giro *= -0.55; o.vx *= 0.5; o.vz *= 0.5; return; }
  o.estado = 'caida'; o.tombDir = dirV; o.vy = 0; o.vx *= 0.6; o.vz *= 0.6; o.ocupante = -1;
  m.sujou = true;
}
