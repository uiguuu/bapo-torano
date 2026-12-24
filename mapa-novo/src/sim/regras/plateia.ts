import { hostil } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp, lim } from '../util.ts';
import { continuar } from './briga.ts';
import { largar } from './corpo.ts';
import { ofender } from './motivos.ts';
import { cansar } from './ritmo.ts';
import { voltar } from './rotina.ts';

/** Assistir de perto e a turma do deixa disso. */

export function assistir(m: Mundo, p: Pessoa): void {
  if (p.tEstado > p.dur || m.semViolenciaHa(p) > 4) return voltar(m, p);
  p.tRotina -= DT;
  if (p.tRotina <= 0) { // segue o foco mais próximo
    p.tRotina = 0.8;
    let md = 1e9;
    for (const q of m.pessoas) if (hostil(q) && dist(p, q) < md && m.planta.enxerga(p.x, p.z, q.x, q.z)) { md = dist(p, q); p.destX = q.x; p.destZ = q.z; p.olhando = q.id; }
    if (m.rng.chance(0.3)) { p.gesto = m.rng.chance(0.6) ? 'vibrar' : 'rir'; p.tGesto = 1; }
  }
  const d = hyp(p.destX - p.x, p.destZ - p.z);
  if (d > 3.1) irPara(m, p, p.destX, p.destZ, 1.6, 2.7);
  else if (d < 1.9) { // recua sem tirar o olho
    const n = d || 1; p.vx = ((p.x - p.destX) / n) * 1.2; p.vz = ((p.z - p.destZ) / n) * 1.2;
    m.olhar(p, p.destX, p.destZ);
  } else { p.vx *= 0.8; p.vz *= 0.8; m.olhar(p, p.destX, p.destZ); }
}

export function apaziguar(m: Mundo, p: Pessoa): void {
  const q = p.olhando >= 0 ? m.pessoas[p.olhando] : null;
  if (!q || p.tEstado > 9 || (!hostil(q) && q.estado !== 'segurado')) return voltar(m, p);
  if (q.estado === 'segurado') {
    m.olhar(p, q.x, q.z);
    p.tPerseguindo += DT;
    if (p.tPerseguindo >= 2.1) { resolverAbraco(m, p, q); voltar(m, p); }
    return;
  }
  if (m.briga && p.tEstado > 4.5 && p.tPerseguindo === 0) return voltar(m, p); // não conseguiu entrar no meio: desiste em vez de ficar empurrando
  if (dist(p, q) < (m.briga ? 1.1 : 0.85) && m.alcanca(p.x, p.z, q.x, q.z)) { largar(m, q); p.vx = p.vz = 0; p.tPerseguindo = 0; m.estado(q, 'segurado', 2.1); m.olhar(q, p.x, p.z); return; }
  irPara(m, p, q.x, q.z, 2.5, 0.75);
}

/** Quem foi segurado se irrita com quem separou, volta pra briga ou se acalma. */
function resolverAbraco(m: Mundo, p: Pessoa, q: Pessoa): void {
  const r = m.rng, teima = q.pavio * 0.4 * lim(q.disposicao, 0, 1);
  if (r.chance(teima)) {
    m.evento('soltou', q.id, p.id);
    ofender(m, q, p.id, 'separou', 0.4);
    m.estado(q, 'reagindo', 0.4);
    q.ofensa ??= { culpado: p.id, causa: 'separou', g: 0.4 };
  } else if (r.chance(teima)) { m.evento('soltou', q.id, p.id); continuar(m, q); }
  else {
    if (q.alvo >= 0) q.rancor.delete(q.alvo);
    q.raiva *= 0.3; cansar(m, q, 0.2); m.contagem.separacoes++;
    m.evento('apaziguou', p.id, q.id);
    voltar(m, q);
  }
}
