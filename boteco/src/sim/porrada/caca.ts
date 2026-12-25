import { cosseno, sen } from '../contas.ts';
import { consciente, deitado, hostil, noAr } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import { tentarAgarrar } from '../regras/agarrao.ts';
import { acharArma } from '../regras/armas.ts';
import { apelar, continuar, desistir, outraCorrida } from '../regras/briga.ts';
import { cansar, temposDoAgarrao } from '../regras/ritmo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, difAng, dist } from '../util.ts';
import { conhecidos } from './conhecidos.ts';
import { armar, partirPraCima } from './golpe.ts';
import { JEITOS, PORRADA } from './tabela.ts';
import { tentarVoadora } from './voadora.ts';

/** Entre um golpe e outro: chegar no alvo, rodear, escolher outro quando este já tem gente em cima, e o que fazer com quem caiu. */

/** Brigões que já estão em cima de q, sem contar p. */
const concorrentes = (m: Mundo, p: Pessoa, q: Pessoa) => m.pessoas.reduce(
  (s, o) => s + (o !== p && o.alvo === q.id && hostil(o) && dist(o, q) < 1.7 ? 1 : 0), 0
);

export function cacar(m: Mundo, p: Pessoa, q: Pessoa): void {
  if (!q || !consciente(q)) return continuar(m, p);
  const d = dist(p, q); p.tPerseguindo += DT; cansar(m, p, 0.012 * DT);
  if (p.folego < 6 && d > 1.2) return desistir(m, p, 'cansou');
  if (p.tPerseguindo > 7.5 * Math.min(1.4, m.ajustes.teimosia)) return desistir(m, p, 'desistiu');
  if (noAr(q) || q.estado === 'segurado' || q.estado === 'caido') return diantoDeCaido(m, p, q, d);
  if (d < PORRADA.bate && m.alcanca(p.x, p.z, q.x, q.z)) {
    m.olhar(p, q.x, q.z);
    if (Math.abs(difAng(angulo(q.x - p.x, q.z - p.z), p.dir)) > 0.8) { p.vx *= 0.6; p.vz *= 0.6; return; } // vira antes de bater
    if (m.rng.chance(PORRADA.agarra) && tentarAgarrar(m, p, q)) return;
    return partirPraCima(m, p, q);
  }
  if (tentarVoadora(m, p, q, d)) return;
  const vez = m.tick % 24 === p.id % 24, outros = vez || d < 2.4 ? concorrentes(m, p, q) : 0;
  if (vez && apelar(m, p, q, d, outros)) return;
  if (outros >= PORRADA.vagas) { if (trocarDeAlvo(m, p, q)) return; return rodear(m, p, m.rng.entre(0.5, 1)); }
  irPara(m, p, q.x, q.z, (2.45 + p.agilidade * 0.65) * (p.folego > 30 ? 1 : 0.75), 0.9);
}

/**
 * Este já tem gente demais em cima, ou já caiu. Quem mais merece? Quem me persegue, quem bate num conhecido meu, um rancor antigo ou o
 * amigo dele que está brigando.
 */
export function trocarDeAlvo(m: Mundo, p: Pessoa, q: Pessoa | null): boolean {
  let melhor: Pessoa | null = null, nota = 0.3, causa: Pessoa['causa'] = 'golpe';
  for (const o of m.pessoas) {
    if (o === p || o === q || !consciente(o) || deitado(o) || noAr(o) || o.grupo === p.grupo) continue;
    const d = dist(p, o); if (d > 5.5 || Math.abs(o.y - p.y) > 1.2 || !m.planta.enxerga(p.x, p.z, o.x, o.z)) continue;
    const dele = hostil(o) && o.alvo >= 0 ? m.pessoas[o.alvo] : null, meu = !!dele && dele !== p && conhecidos(m, p, dele), rancor = p.rancor.get(o.id) ?? 0;
    const n = (dele === p ? 1.6 : 0) + (meu ? 0.9 : 0) + Math.min(1, rancor) * 0.9 + (
      q && dele && o.grupo === q.grupo ? 0.6 : 0
    ) - d * 0.14 - concorrentes(m, p, o) * 0.5;
    if (n > nota) { nota = n; melhor = o; causa = dele === p || rancor > 0.3 ? 'golpe' : meu ? 'amigo' : 'golpe'; }
  }
  if (!melhor) return false;
  p.alvo = melhor.id; p.causa = causa; p.causadoPor = melhor.id; outraCorrida(p); p.combo = 0;
  m.estado(p, 'perseguindo'); m.evento('comprou', p.id, melhor.id, { causa }); return true;
}

/** O outro está no chão ou nas mãos de alguém. Cada um faz uma coisa, e ninguém fica esperando em fila. */
function diantoDeCaido(m: Mundo, p: Pessoa, q: Pessoa, d: number): void {
  if (d > 2.2) return void irPara(m, p, q.x, q.z, 2.2, 1.9);
  const novo = p.tCaido < m.t - q.tEstado - 0.05 && m.t - p.tCaido > 0.7;
  if (!novo) return rodear(m, p, 0.45);
  p.tCaido = m.t;
  const j = JEITOS[p.temperamento], outros = concorrentes(m, p, q);
  if (outros >= 1 && trocarDeAlvo(m, p, q)) return;
  const chao = q.estado === 'caido', arma = outros ? null : acharArma(m, p, 1.9), tempoDele = q.dur - q.tEstado;
  const faz = m.rng.peso({
    rodear: 0.4 + j.recua * 0.4, vibrar: j.vibra * 0.8, largar: (1 - j.insiste) * 0.35 + outros * 1.2,
    pisar: chao && !outros && d < 1.3 && tempoDele > 0.35 ? j.insiste * 0.7 : 0,
    erguer: chao && !outros && d < 1.1 && p.forca > 0.5 && tempoDele > 0.4 ? p.forca * 0.3 : 0,
    objeto: arma ? j.cadeira * 0.8 : 0
  });
  if (faz === 'pisar') { p.combo = 1; return armar(m, p, q, 'pisao'); }
  if (faz === 'erguer') { const t = temposDoAgarrao(m); p.acao = 'corpo'; m.estado(p, 'agarrando', t.alcancar + t.erguer + t.girar); return; }
  if (faz === 'objeto') { p.quer = arma!.id; arma!.reserva = p.id; p.tRota = 0; m.estado(p, 'buscando'); return; }
  if (faz === 'vibrar') { p.alvo = -1; p.combo = 0; m.estado(p, 'comemorando', m.rng.entre(0.7, 1.2)); return; }
  if (faz === 'largar') {
    p.rancor.set(q.id, (p.rancor.get(q.id) ?? 0) * 0.5); p.alvo = -1; p.olhando = q.id; p.combo = 0;
    m.estado(p, 'ofegante', m.rng.entre(0.6, 1.2)); return;
  }
  rodear(m, p, m.rng.entre(0.5, 0.9));
}

/** Bateu, sobrou e o outro já levou a pior: muita gente se dá por satisfeita e larga. Se o outro quiser troco, a briga continua por conta dele. */
export function darPorEncerrado(m: Mundo, p: Pessoa, q: Pessoa): boolean {
  if (p.combo !== 0 || q.vida > p.vida + 5 || !m.rng.chance(PORRADA.basta + (1 - JEITOS[p.temperamento].insiste) * PORRADA.porCalma)) return false;
  p.rancor.set(q.id, (p.rancor.get(q.id) ?? 0) * 0.35); p.alvo = -1; p.olhando = q.id; m.evento('largou', p.id, q.id);
  if (m.rng.chance(JEITOS[p.temperamento].vibra)) m.estado(p, 'comemorando', m.rng.entre(0.7, 1.2)); else m.estado(p, 'ofegante', m.rng.entre(0.8, 1.6));
  return true;
}

export function rodear(m: Mundo, p: Pessoa, dura: number): void { p.combo = 0; m.estado(p, 'rondando', dura); }

/** De guarda alta, andando de lado em volta do outro. Dura pouco: serve para respirar e para a roda girar. */
export function rondar(m: Mundo, p: Pessoa, q: Pessoa): void {
  if (!q || !consciente(q)) return continuar(m, p);
  if (p.tEstado >= p.dur || q.estado === 'fugindo') return void m.estado(p, 'perseguindo');
  const d = dist(p, q) || 0.01,
    nx = (q.x - p.x) / d, nz = (q.z - p.z) / d, lado = p.id % 2 ? 1 : -1,
    perto = d < PORRADA.guarda ? -1.7 : d > PORRADA.guarda + 0.5 ? 1.5 : 0;
  let vx = nx * perto + nz * lado * PORRADA.passeio, vz = nz * perto - nx * lado * PORRADA.passeio;
  const x = p.x + vx * 0.3, z = p.z + vz * 0.3; if (Math.abs(m.chao(x, z) - p.y) > 0.35 || !m.passa(p.x, p.z, x, z)) vx = vz = 0;
  const k = Math.min(1, DT * 10); p.vx += (vx - p.vx) * k; p.vz += (vz - p.vz) * k; m.olhar(p, q.x, q.z);
}
/** Embalo de quem recua depois de bater. */
export function recuar(m: Mundo, p: Pessoa): void { p.vx = -sen(p.dir) * 1.8; p.vz = -cosseno(p.dir) * 1.8; rodear(m, p, m.rng.entre(0.28, 0.6)); }
