import { consciente, levado } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { AGARRAO, LADEIRA, TRANSITO as C } from '../parametros.ts';
import { violencia } from '../regras/combate.ts';
import { empurradaPor } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { arremessarRodado } from '../rodas/posse.ts';
import type { Rodado } from '../rodas/rodado.ts';
import type { Pessoa } from '../tipos.ts';
import { hyp } from '../util.ts';
import type { Carro } from './carro.ts';
import { capotar, choque, perderControle, rodasDe } from './colisao.ts';
import { viaDe } from './faixa.ts';

/** O que só acontece onde há altura e fila de carros: corpo caindo no teto, roda na guia e batida entre dois carros. */

const TETO = 1.42, FUNDO = 0.75;
/** Por tantos segundos depois da pancada no teto, um novo contato é só o corpo escorregando. */
const ESCORREGA = 4;
/** Voando há mais tempo que isso sobre um carro, está entalado numa fresta: sai com um pulo para o meio da rua. */
const ENTALADO = 5;

/** Alguém despencou em cima do carro? Amassa o teto, assusta o motorista e o corpo quica para o lado. True se está sobre o carro. */
export function noTeto(m: Mundo, c: Carro, p: Pessoa, rodas: { x: number; z: number; raio: number; d: number }[]): boolean {
  if (!m.planta.relevo || levado(p) || p.vy >= 0 || c.vtomb !== 0) return false;
  const alto = p.y - c.y; if (alto > TETO || alto < FUNDO) return false;
  const r = rodas.find((q) => hyp(p.x - q.x, p.z - q.z) < q.raio + p.raio * 0.5); if (!r) return false;
  // Com carros lado a lado, cada um devolveria a pessoa para o outro: depois de um tempo, ela segue sempre para o mesmo lado.
  const meio = m.motoristas && p.tEstado > 1.5 ? (p.id % 2 ? 1 : -1) : Math.sign((m.planta.bairro!.rua.z0 + m.planta.bairro!.rua.z1) / 2 + (viaDe(m, c).dz ?? 0) - c.z) || 1;
  if (p.tEstado > ENTALADO) { p.y = c.y + TETO; p.vy = 4.2; p.kx = 0; p.kz = 3.6 * meio; return true; }
  if (m.t - (c.noTeto[p.id] ?? -99) < ESCORREGA) { // já bateu aqui: escorrega para o lado da pista e sai
    p.y = c.y + TETO; p.vy = 0.9; p.kx = c.vx * 0.5; p.kz = 2.6 * meio; return true;
  }
  c.noTeto[p.id] = m.t;
  const v = -p.vy, autor = empurradaPor(m, p), lado = Math.sign(p.z - c.z || p.kz) || 1, moleza = consciente(p);
  m.contagem.noCarro++; p.afetado = true;
  m.evento('caiu-no-carro', p.id, autor, { x: p.x, y: c.y + TETO, z: p.z, forca: v, credito: autor });
  violencia(m, p.x, p.z, autor, p.id);
  if (autor >= 0 && moleza) { m.envolver(p.id, 'recebeu', autor, 'arremessado'); m.envolver(autor, 'deu', p.id, 'arremessado'); }
  p.y = c.y + TETO; p.vy = 1.6 + v * 0.12;
  p.kx = p.kx * 0.35 + c.vx * 0.75; p.kz = p.kz * 0.4 + lado * 1.7; p.empurradoPor = autor; p.tEmpurrao = m.t;
  c.dano += v * 0.9;
  // O teto cede e amortece: dói menos que o asfalto, mas dói.
  machucar(m, p, AGARRAO.dano * Math.min(LADEIRA.quedaMaxima, v / 5) * 0.75 * m.ajustes.forca, 'arremessado', autor);
  // Parado no trânsito, o susto é um pé no acelerador.
  if (c.estado === 'andando' && c.vx <= 2) c.vx += LADEIRA.susto;
  if (c.estado === 'andando') perderControle(m, c, autor, r.d || 0.8, 0, lado, 0.7 + v * 0.13);
  return true;
}

/** Derrapando de lado, a roda acha a guia da calçada e o carro tropeça nela. */
export function tropecarNaGuia(m: Mundo, c: Carro, deLado: number): void {
  const rua = m.planta.bairro!.rua, z = c.z - (viaDe(m, c).dz ?? 0), fora = z < rua.z0 + 0.5 ? -1 : z > rua.z1 - 0.5 ? 1 : 0;
  if (!fora || c.vtomb !== 0 || c.vz * fora <= 0 || Math.abs(deLado) < LADEIRA.guia) return;
  m.evento('colidiu', c.autor, -1, { x: c.x, y: c.y + 0.2, z: c.z + fora * C.raio, forca: Math.abs(deLado), credito: c.autor });
  violencia(m, c.x, c.z, c.autor, -1);
  capotar(m, c, Math.abs(deLado) * 1.2, fora * (Math.sign(c.vx) || 1));
}

/** Cadeira de rodas ou carrinho no caminho do carro. Quem estava sentado já é atropelado como qualquer pessoa. */
export function baterNoRodado(m: Mundo, c: Carro, r: Rodado, x: number, z: number, rr: number): void {
  const dx = r.x - x, dz = r.z - z, d = hyp(dx, dz) || 0.001; if (d >= rr || Math.abs(r.y - c.y) > 1) return;
  const nx = dx / d, nz = dz / d, k = (c.vx - r.vx) * nx + (c.vz - r.vz) * nz;
  r.x += nx * (rr - d); r.z += nz * (rr - d);
  if (k > 2) arremessarRodado(m, r, c.vx * 0.8 + nx * k * 0.4, c.vz * 0.8 + nz * k * 0.6, 1 + k * 0.25, c.autor >= 0 ? c.autor : r.autor);
  else if (k > 0) { r.vx += nx * k; r.vz += nz * k; r.travada = false; }
}

/** Dois carros no mesmo lugar trocam impulso. O segundo acidente continua sendo de quem começou o primeiro. */
export function baterEntreCarros(m: Mundo): void {
  for (let i = 0; i < m.carros.length; i++) for (let j = i + 1; j < m.carros.length; j++) {
    const a = m.carros[i], b = m.carros[j];
    if (a.estado === 'fora' || b.estado === 'fora' || hyp(a.x - b.x, a.z - b.z) > 4) continue;
    let fundo = 0, nx = 0, nz = 0, da = 0, db = 0;
    for (const p of rodasDe(a)) for (const q of rodasDe(b)) {
      const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 0.001, s = p.raio + q.raio - d;
      if (s > fundo) { fundo = s; nx = dx / d; nz = dz / d; da = p.d; db = q.d; }
    }
    if (fundo <= 0) continue;
    const k = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, autor = a.autor >= 0 ? a.autor : b.autor;
    if (k > 1.2) for (const c of [a, b]) if (c.estado === 'andando') perderControle(m, c, autor, 0, 0, 0, 0.3);
    // Cada um recebe metade da pancada, como se batesse num muro que também anda.
    for (const [c, s, onde] of [[a, -1, da], [b, 1, db]] as const) {
      if (c.estado === 'queimado' || (c.estado === 'parado' && k < 2)) { c.x += nx * s * fundo * 0.1; continue; }
      if (c.estado === 'parado') { c.estado = 'desgovernado'; c.tSolto = m.t; if (c.autor < 0) c.autor = autor; }
      const ox = s < 0 ? b.vx : a.vx, oz = s < 0 ? b.vz : a.vz, vx = (c.vx + ox) / 2, vz = (c.vz + oz) / 2;
      c.vx -= vx; c.vz -= vz; choque(m, c, nx * s, nz * s, fundo / 2, onde); c.vx += vx; c.vz += vz;
    }
  }
}
