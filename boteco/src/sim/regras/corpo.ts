import { cosseno, sen } from '../contas.ts';
import type { Mundo } from '../mundo.ts';
import { FISICA } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, hyp } from '../util.ts';

/** Ações básicas do corpo: levantar da cadeira, soltar o que segura e ser empurrado. */

export function levantar(m: Mundo, p: Pessoa): void {
  if (p.sentadoEm < 0) return;
  const c = m.objetos[p.sentadoEm];
  c.ocupante = -1;
  p.sentadoEm = -1;
  if (c.estado === 'pe') {
    const mesa = m.objetos[c.mesa] ?? null;
    const a = mesa ? angulo(c.x - mesa.x, c.z - mesa.z) : p.dir + Math.PI;
    c.vx += sen(a) * 1.6; c.vz += cosseno(a) * 1.6;
  }
}

/** Arrancado da cadeira por um tranco: a cadeira vai junto. */
export function arrancarDaCadeira(m: Mundo, p: Pessoa, dx: number, dz: number, forca: number, autor: number): void {
  if (p.sentadoEm < 0) return;
  const c = m.objetos[p.sentadoEm], n = hyp(dx, dz) || 1;
  levantar(m, p);
  if (forca < 2.6 || c.estado !== 'pe') return;
  c.estado = 'caida'; c.tombDir = angulo(dx, dz); c.autor = autor; m.sujou = true;
  c.vx = (dx / n) * forca * 0.5; c.vz = (dz / n) * forca * 0.5;
}

/** Solta objeto, reserva ou pessoa que estiver segurando. */
export function largar(m: Mundo, p: Pessoa): void {
  if (p.carregando >= 0) soltarPessoa(m, p);
  if (p.quer >= 0) { const o = m.objetos[p.quer]; if (o.reserva === p.id) o.reserva = -1; p.quer = -1; }
  if (p.item < 0) return;
  const o = m.objetos[p.item];
  p.item = -1;
  o.reserva = -1;
  const autor = empurradaPor(m, p); // o que escapa da mão com uma pancada é obra de quem bateu
  o.estado = 'voando'; o.ativo = false; o.autor = autor >= 0 ? autor : p.id; o.pretendido = -1; o.tVoo = 0; o.giro = 4;
  o.x = p.x + sen(p.dir) * 0.3; o.z = p.z + cosseno(p.dir) * 0.3; o.y = m.chao(p.x, p.z) + 1;
  o.vx = sen(p.dir) * 0.8; o.vz = cosseno(p.dir) * 0.8; o.vy = 0.5;
}

/** Quem estava no alto despenca ali mesmo. */
export function soltarPessoa(m: Mundo, p: Pessoa): Pessoa {
  const q = m.pessoas[p.carregando];
  p.carregando = -1;
  q.carregadoPor = -1; q.lancado = false; q.vy = 0; q.kx = sen(p.dir) * 0.8; q.kz = cosseno(p.dir) * 0.8; q.queda = p.dir;
  q.empurradoPor = p.id; q.tEmpurrao = m.t;
  m.estado(q, 'voando');
  return q;
}

export function empurrar(m: Mundo, p: Pessoa, dx: number, dz: number, forca: number, autor: number): void {
  const n = hyp(dx, dz) || 1, f = Math.min(FISICA.empurraoMaximo, forca);
  p.kx = (dx / n) * f; p.kz = (dz / n) * f;
  p.queda = angulo(dx, dz);
  p.empurradoPor = autor; p.tEmpurrao = m.t;
}

/** Quem empurrou esta pessoa agora há pouco, ou -1. */
export const empurradaPor = (m: Mundo, p: Pessoa) => (m.t - p.tEmpurrao < 1.2 || aindaNoChao(m, p) ? p.empurradoPor : -1);
/** Na ladeira, quem foi jogado e ainda não levantou continua ali por causa de quem jogou, mesmo que o carro demore a chegar. */
const aindaNoChao = (m: Mundo, p: Pessoa) => !!m.planta.relevo && (p.estado === 'caido' || p.estado === 'desmaiado') && m.t - p.tEstado - p.tEmpurrao < 1.2;
