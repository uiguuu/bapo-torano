import { expo } from '../contas.ts';
import { alturaCorpo, deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { objetoNoBotijao } from '../ambiente/botijoes.ts';
import { objetoNoVidro } from '../ambiente/vidros.ts';
import { CORPO, DT, FISICA, LADEIRA } from '../parametros.ts';
import { DEGRAU } from '../relevo.ts';
import { impacto } from '../regras/combate.ts';
import { derrubarGarrafa, quebrar } from '../regras/garrafas.ts';
import { virarMesa } from '../regras/moveis.ts';
import type { Objeto } from '../tipos.ts';
import { angulo, hyp } from '../util.ts';
import { colidirFixos } from './fixos.ts';
import { preso, resgatar } from './resgate.ts';

/** Nos mapas planos um objeto bate em qualquer móvel fixo, como sempre foi; com relevo, só nos que chegam à altura dele. */
const alturaDe = (m: Mundo, o: Objeto) => (m.planta.relevo ? o.y : 0);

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
  if (o.tipo === 'garrafa') { // garrafa acompanha a mesa; no quarteirão, acompanharMesas cuida disso no fim do passo
    if (!m.planta.bairro && o.mesa >= 0 && m.objetos[o.mesa].estado === 'pe') { const mesa = m.objetos[o.mesa]; o.x += mesa.x - mesa.px; o.z += mesa.z - mesa.pz; }
    return;
  }
  if (m.planta.relevo && o.estado === 'caida') escorrer(m, o);
  if (o.vx === 0 && o.vz === 0 && (!m.planta.relevo || (o.x === o.px && o.z === o.pz && (!m.planta.assenta || Math.abs(o.y - m.chao(o.x, o.z)) < 0.12)))) return; // empurrado por outro móvel, ainda precisa achar o chão
  if (o.ocupante >= 0) { o.vx = o.vz = 0; return; }
  o.x += o.vx * DT; o.z += o.vz * DT;
  const f = expo(-(o.tipo === 'mesa' ? 6 : 5) * DT);
  o.vx *= f; o.vz *= f;
  if (hyp(o.vx, o.vz) < 0.04) o.vx = o.vz = 0;
  if (m.vidros.length) objetoNoVidro(m, o);
  objetoNoBotijao(m, o);
  colidirFixos(m.planta, o, alturaDe(m, o));
  if (m.planta.relevo) assentar(m, o);
}

/** Móvel caído na escada vai descendo. */
function escorrer(m: Mundo, o: Objeto): void {
  const s = m.planta.relevo!.inclinacao(o.x, o.z); if (hyp(s.x, s.z) < LADEIRA.ingreme) return;
  o.vx -= s.x * FISICA.gravidade * LADEIRA.puxa * DT; o.vz -= s.z * FISICA.gravidade * LADEIRA.puxa * DT;
}
/** Acompanha o chão, ou cai se passou da beirada. */
function assentar(m: Mundo, o: Objeto): void {
  const h = m.chao(o.x, o.z);
  if (o.y > h + DEGRAU) { o.estado = 'voando'; o.ativo = false; o.pretendido = -1; o.tVoo = 0; o.vy = 0; o.giro = 3; m.sujou = true; perderGarrafas(m, o); return; }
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

const perderGarrafas = (m: Mundo, o: Objeto) => { if (o.tipo === 'mesa') for (const g of m.objetos) if (g.tipo === 'garrafa' && g.mesa === o.id && g.estado === 'pe') derrubarGarrafa(m, g, angulo(o.vx, o.vz), o.autor); };

/** Garrafa em pé anda tudo o que a mesa andou no passo, contando encontrão entre móveis, carro e explosão. No boteco clássico fica como na versão 3. */
export function acompanharMesas(m: Mundo): void {
  for (const o of m.objetos) {
    if (o.tipo !== 'garrafa' || o.estado !== 'pe' || o.mesa < 0) continue;
    const mesa = m.objetos[o.mesa]; if (mesa.estado === 'pe') { o.x += mesa.x - mesa.px; o.y += mesa.y - mesa.py; o.z += mesa.z - mesa.pz; }
  }
}

function separarMoveis(m: Mundo): void {
  const mv = m.objetos;
  for (let i = 0; i < m.quantosMoveis; i++) {
    const a = mv[i];
    if (a.estado === 'mao' || a.estado === 'voando') continue;
    for (const j of m.moveisPerto.perto(a.x, a.z)) {
      if (j <= i) continue;
      const b = mv[j];
      if (b.estado === 'mao' || b.estado === 'voando') continue;
      if (a.tipo === 'mesa' && b.tipo === 'cadeira' && a.vx === 0 && a.vz === 0 && b.vx === 0 && b.vz === 0 && a.x === a.px && b.x === b.px) continue;
      const dx = b.x - a.x, dz = b.z - a.z, rr = (a.raio + b.raio) * 0.96, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), s = rr - d, nx = dx / d, nz = dz / d;
      const fa = a.ocupante >= 0 ? 0 : a.tipo === 'mesa' && b.tipo !== 'mesa' ? 0.1 : 0.5, fb = b.ocupante >= 0 ? 0 : 1 - fa;
      a.x -= nx * s * fa; a.z -= nz * s * fa; b.x += nx * s * fb; b.z += nz * s * fb;
      colidirFixos(m.planta, a, alturaDe(m, a)); colidirFixos(m.planta, b, alturaDe(m, b));
    }
  }
}

// -------------------------------------------------------------------- voo

const pousou = (m: Mundo, o: Objeto, forca: number) =>
  m.evento('aterrissou', o.autor, -1, { x: o.x, y: Math.max(m.chao(o.x, o.z), o.y), z: o.z, obj: o.id, objeto: o.tipo, forca });

function voar(m: Mundo, o: Objeto): void {
  o.tVoo += DT;
  o.vy -= FISICA.gravidade * m.ajustes.gravidade * DT;
  o.x += o.vx * DT; o.y += o.vy * DT; o.z += o.vz * DT;
  o.rot += o.giro * DT; o.tomb = Math.min(1, o.tomb + DT * 3);
  const dirV = angulo(o.vx, o.vz);
  const chao = m.chao(o.x, o.z);
  if (o.ativo && o.y > chao + 0.1 && (acertarGente(m, o) || acertarMesa(m, o))) return;
  if (preso(m, o)) { resgatar(m, o); if (o.y <= chao) tocarChao(m, o, dirV, chao); return; }
  if (m.vidros.length && objetoNoVidro(m, o)) { if (o.tipo === 'garrafa') { pousou(m, o, 1); quebrar(m, o, 1); return; } o.ativo = false; }
  if (objetoNoBotijao(m, o)) o.ativo = false;
  if (acertarFixo(m, o)) return;
  if (o.y <= chao) tocarChao(m, o, dirV, chao);
}

function acertarGente(m: Mundo, o: Objeto): boolean {
  for (const p of m.pessoas) {
    if ((p.id === o.autor && o.tVoo < 0.5) || deitado(p) || noAr(p)) continue;
    if (o.y > alturaCorpo(p) + (p.estado === 'abaixado' ? -0.3 : 0.12)) continue; // abaixou, passou por cima
    if (hyp(p.x - o.x, p.z - o.z) > p.raio + (o.tipo === 'cadeira' ? 0.24 : 0.1)) continue;
    impacto(m, o, p);
    return true;
  }
  return false;
}

function acertarMesa(m: Mundo, o: Objeto): boolean {
  for (const mesa of m.objetos) {
    if (mesa.tipo !== 'mesa') break;
    // Mesa virada também serve de barricada.
    if (o.y - mesa.y > 0.95 || hyp(mesa.x - o.x, mesa.z - o.z) > mesa.raio + 0.12) continue;
    o.ativo = false;
    pousou(m, o, 1);
    if (o.tipo === 'garrafa') { quebrar(m, o, 1); return true; }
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
      // Em cima de um muro na borda, o empurrão para fora e a borda se anulavam, e a cadeira quicava para sempre sem deixar a rodada acabar. Desde a versão 7 ela desce para dentro do mapa.
      if (m.motoristas && o.tVoo > 4) { const dx = (l.x0 + l.x1) / 2 - o.x, dz = (l.z0 + l.z1) / 2 - o.z, d = hyp(dx, dz) || 1; o.vx = (dx / d) * 2; o.vz = (dz / d) * 2; }
    } else { colidirFixos(m.planta, o, alturaDe(m, o)); bateu = o.x !== xa || o.z !== za; }
  }
  if (o.x < l.x0 + o.raio || o.x > l.x1 - o.raio || o.z < l.z0 + o.raio || o.z > l.z1 - o.raio) { colidirFixos(m.planta, o); bateu = true; }
  if (bateu) o.giro *= -0.6;
  if (!bateu) return false;
  if (o.tipo === 'garrafa') { pousou(m, o, 1); quebrar(m, o, 1); return true; }
  if (o.ativo) pousou(m, o, 1);
  o.ativo = false;
  if (Math.abs(o.x - xa) > 1e-6) o.vx *= -0.35;
  if (Math.abs(o.z - za) > 1e-6) o.vz *= -0.35;
  return false;
}

function tocarChao(m: Mundo, o: Objeto, dirV: number, chao: number): void {
  o.y = chao;
  if (o.tipo === 'garrafa') { if (o.ativo) pousou(m, o, 0.7); quebrar(m, o, 0.7); return; }
  if (o.ativo) pousou(m, o, 0.8);
  o.ativo = false;
  if (o.vy < -2.2) { o.vy *= -0.38; o.giro *= -0.55; o.vx *= 0.5; o.vz *= 0.5; return; }
  o.estado = 'caida'; o.tombDir = dirV; o.vy = 0; o.vx *= 0.6; o.vz *= 0.6; o.ocupante = -1;
  m.sujou = true;
}
