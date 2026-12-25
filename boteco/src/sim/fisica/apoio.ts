import { calmo, consciente, deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { DT, FISICA, LADEIRA } from '../parametros.ts';
import { empurradaPor, largar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { DEGRAU } from '../relevo.ts';
import type { Pessoa } from '../tipos.ts';
import { hyp } from '../util.ts';
import { colidirFixos } from './fixos.ts';

/** O chão embaixo dos pés, nos mapas com relevo: acompanhar a rampa, perder o pé numa beirada e rolar escada abaixo. */
export function apoiar(m: Mundo, p: Pessoa): void {
  if (noAr(p)) return;
  const h = m.chao(p.x, p.z);
  if (p.vy !== 0 || p.y > h + DEGRAU) {
    if (consciente(p) && p.y > h + DEGRAU) return despencar(m, p);
    p.vy -= FISICA.gravidade * m.ajustes.gravidade * DT; p.y += p.vy * DT; // apagou no ar
    if (p.y <= h) { p.y = h; p.vy = 0; }
    colidirFixos(m.planta, p, p.y); // descendo rente ao arrimo, escorrega para fora dele
    return;
  }
  if (h > p.y + DEGRAU) { p.x = p.px; p.z = p.pz; p.kx = p.kz = p.vx = p.vz = 0; return; } // barranco
  p.y = h;
  rolar(m, p);
}

/** Passou da beirada: vira queda livre, com o impulso que trazia. O autor continua sendo quem empurrou. */
function despencar(m: Mundo, p: Pessoa): void {
  const autor = empurradaPor(m, p);
  largar(m, p);
  p.kx += p.vx; p.kz += p.vz; p.vx = p.vz = 0; p.vy = 0; p.rola = 0;
  p.empurradoPor = autor; p.tEmpurrao = m.t; p.lancado = autor >= 0; p.alvo = -1; p.ofensa = null; p.afetado = true;
  m.estado(p, 'voando');
  m.contagem.despencaram++;
  m.evento('despencou', p.id, autor, { y: p.y, credito: autor });
}

/** Quem está por perto acompanha o tombo com a cabeça; uns levam as mãos à cabeça, outros caem na risada. */
function espiar(m: Mundo, p: Pessoa): void {
  for (const q of m.pessoas)
    if (q !== p && calmo(q) && hyp(q.x - p.x, q.z - p.z) < 5.5 && m.planta.enxerga(q.x, q.z, p.x, p.z)) {
      q.olhando = p.id; q.gesto = q.id % 3 ? 'rir' : 'vibrar'; q.tGesto = 1.8;
    }
}

/** Corpo no chão de um piso íngreme, com algum embalo, ganha velocidade e vai batendo degrau por degrau. */
function rolar(m: Mundo, p: Pessoa): void {
  if (!deitado(p)) { p.rola = 0; return; }
  const v = hyp(p.kx, p.kz);
  if (p.rola > 0 && v < LADEIRA.para) { p.rola = 0; return; }
  const s = m.planta.relevo.inclinacao(p.x, p.z), ingreme = hyp(s.x, s.z);
  if (ingreme < LADEIRA.ingreme) { if (p.rola > 0) p.rola += (v / p.raio) * DT; return; }
  if (p.rola === 0) {
    if (v < LADEIRA.embalo || p.kx * s.x + p.kz * s.z > 0) return; // parado ou subindo: o degrau segura
    p.rola = 0.01; m.contagem.rolaram++;
    m.evento('rolou', p.id, empurradaPor(m, p), { y: p.y + 0.3, credito: empurradaPor(m, p), forca: v }); espiar(m, p);
  }
  const antes = p.rola, autor = empurradaPor(m, p), g = FISICA.gravidade * m.ajustes.gravidade * LADEIRA.puxa;
  p.kx -= s.x * g * DT; p.kz -= s.z * g * DT; p.rola += (v / p.raio) * DT;
  p.tEmpurrao = m.t; p.empurradoPor = autor; // a queda inteira é de quem começou
  if (p.estado === 'caido') p.dur = Math.max(p.dur, p.tEstado + LADEIRA.tonto);
  if (Math.floor(p.rola / LADEIRA.pancada) > Math.floor(antes / LADEIRA.pancada)) {
    m.evento('degrau', p.id, -1, { y: p.y + 0.2, forca: v }); machucar(m, p, LADEIRA.dano * m.ajustes.forca, 'escada', autor);
  }
}
