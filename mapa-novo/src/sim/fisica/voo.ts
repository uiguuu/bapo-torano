import { alturaCorpo, deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { AGARRAO, DT, FISICA, LADEIRA } from '../parametros.ts';
import { derrubar } from '../regras/cadeia.ts';
import { bater } from '../regras/quedas.ts';
import { virarMesa } from '../regras/moveis.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp } from '../util.ts';

/** Gente no ar: quem está sendo carregado e quem foi jogado. */
export function moverNoAr(m: Mundo, p: Pessoa): void {
  if (p.estado === 'carregado') return acompanhar(m, p);
  p.vy -= FISICA.gravidade * m.ajustes.gravidade * DT;
  p.x += p.kx * DT; p.z += p.kz * DT; p.y += p.vy * DT;
  if (hyp(p.kx, p.kz) > 1.5) { atropelar(m, p); cairNaMesa(m, p); }
  const chao = m.chao(p.x, p.z); if (p.y <= chao) pousar(m, p, chao);
}

function acompanhar(m: Mundo, p: Pessoa): void {
  const q = m.pessoas[p.carregadoPor];
  p.x = q.x; p.z = q.z; p.dir = p.dirAlvo = q.dir; p.queda = q.dir + Math.PI / 2;
  if (m.planta.relevo && p.y < q.y) p.y = q.y; // erguido por quem estava um degrau acima
}

function atropelar(m: Mundo, p: Pessoa): void {
  for (const q of m.pessoas) {
    if (q === p || q.id === p.empurradoPor || deitado(q) || noAr(q) || p.y > alturaCorpo(q) || dist(p, q) > p.raio + q.raio + 0.12) continue;
    if (derrubar(m, p, q, q.x - p.x, q.z - p.z, hyp(p.kx, p.kz))) { p.kx *= 0.55; p.kz *= 0.55; return; }
  }
}

function cairNaMesa(m: Mundo, p: Pessoa): void {
  for (const o of m.objetos) {
    if (o.tipo !== 'mesa') return;
    if (o.estado !== 'pe' || p.y - o.y > 0.85 || dist(o, p) > o.raio + p.raio) continue;
    virarMesa(m, o, p.kx, p.kz, p.empurradoPor, hyp(p.kx, p.kz) * 0.7);
    p.kx *= 0.6; p.kz *= 0.6;
    return;
  }
}

function pousar(m: Mundo, p: Pessoa, chao: number): void {
  const queda = Math.min(m.planta.relevo ? LADEIRA.quedaMaxima : 1.6, -p.vy / 5);
  if (-p.vy > LADEIRA.quedaAlta) { m.contagem.quedasAltas++; m.evento('queda-alta', p.id, p.empurradoPor, { y: chao + 0.2, forca: -p.vy, credito: p.empurradoPor }); }
  if (m.planta.relevo) p.tEmpurrao = m.t; // uma queda de um andar dura mais que um empurrão: se rolar daqui, ainda é a mesma jogada
  p.y = chao; p.vy = 0;
  p.kx *= 0.75; p.kz *= 0.75;
  bater(m, p, p.empurradoPor, AGARRAO.dano * queda * m.ajustes.forca, m.rng.entre(1.3, 2.1), 'arremessado', 'arremessado', p.lancado ? 'jogado' : 'queda');
}
