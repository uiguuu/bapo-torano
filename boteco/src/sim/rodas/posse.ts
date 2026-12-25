import { calmo, deitado, hostil, noAr, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { empurradaPor } from '../regras/corpo.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp } from '../util.ts';
import type { Rodado } from './rodado.ts';

/** Quem senta, quem segura o guidão e quem larga. */

export function descer(r: Rodado, p: Pessoa): void { r.ocupante = -1; p.rodas.em = -1; }

/** Antes de cada passo: quem não consegue mais segurar solta, quem caiu desocupa o lugar. */
export function cuidarDeQuemUsa(m: Mundo, r: Rodado): void {
  if (r.ocupante >= 0) {
    const p = m.pessoas[r.ocupante];
    if (deitado(p) || noAr(p) || p.sentadoEm >= 0) { descer(r, p); if (r.empurrador < 0) { r.travada = false; r.tSolta = m.t; } }
  }
  if (r.empurrador < 0) return;
  const p = m.pessoas[r.empurrador];
  if (semControle(p) || hostil(p) || p.sentadoEm >= 0 || p.estado === 'reagindo' || p.estado === 'abaixado' || p.estado === 'apaziguando') return soltar(m, r);
  // Assustado, larga e corre, a não ser que tenha um amigo ali e coragem para levá-lo junto.
  if (p.estado === 'fugindo' && p.tFuga < 0.02 && !(r.ocupante >= 0 && m.rng.chance(0.35 + p.coragem * 0.6))) soltar(m, r);
}

/** Tira as mãos. De caso pensado, puxa o freio; no susto ou na pancada, o que a ladeira fizer é obra de quem causou. */
export function soltar(m: Mundo, r: Rodado): void {
  const p = m.pessoas[r.empurrador]; if (!p) return;
  const calmoAinda = calmo(p) && hyp(r.vx, r.vz) < 1.6, culpado = empurradaPor(m, p);
  p.rodas.empurra = -1; r.empurrador = -1; r.tSolta = m.t; r.travada = calmoAinda; r.autor = calmoAinda ? -1 : culpado >= 0 ? culpado : p.id;
  if (!calmoAinda) m.evento('rodas-soltou', p.id, r.ocupante, { x: r.x, y: r.y + 0.6, z: r.z, credito: r.autor, rodado: r.tipo });
}

const dePe = (r: Rodado) => r.estado !== 'voando' && r.ocupante < 0;
/** Parou para pensar na vida: tem alguma coisa com rodas para ir buscar? Quem anda até lá é a rotina. */
export function rodasParaBuscar(m: Mundo, p: Pessoa): Rodado | null {
  const { rodas } = p; if (!m.rodados.length || rodas.em >= 0) return null;
  if (rodas.dona >= 0) { const r = m.rodados[rodas.dona]; return dePe(r) ? r : null; }
  if (rodas.cuida >= 0 && rodas.empurra < 0) {
    const r = m.rodados[rodas.cuida]; return r.ocupante >= 0 && r.empurrador < 0 && calmo(m.pessoas[r.ocupante]) ? r : null;
  }
  if (rodas.empurra >= 0) { const r = m.rodados[rodas.empurra]; if (r.tipo === 'carrinho' && m.rng.chance(0.18)) soltar(m, r); return null; }
  if (p.papel !== 'morador' || !m.rng.chance(0.12)) return null;
  return m.rodados.find((q) => q.tipo === 'carrinho' && q.empurrador < 0 && dist(q, p) < 7 && m.planta.bairro.regiaoEm(q.x, q.z) === p.regiao) ?? null;
}
/** Chegou perto do que foi buscar: endireita e senta ou pega no guidão. */
export function pegarRodas(m: Mundo, p: Pessoa): void {
  const r = m.rodados[p.rodas.quer]; p.rodas.quer = -1; if (!r || dist(r, p) > 1.3 || r.estado === 'voando') return;
  if (r.estado === 'tombado') { r.estado = 'pe'; r.tomb = 0; r.vx = r.vz = 0; m.evento('arrumou', p.id, -1, { x: r.x, y: r.y + 0.4, z: r.z, rodado: r.tipo }); }
  r.travada = true; r.autor = -1;
  if (p.rodas.dona === r.id && r.ocupante < 0) {
    r.ocupante = p.id; p.rodas.em = r.id; r.x += p.x - r.x; r.z += p.z - r.z; r.px = r.x; r.pz = r.z;
    r.y = r.py = m.chao(r.x, r.z); return;
  }
  if (r.empurrador >= 0) return;
  r.empurrador = p.id; p.rodas.empurra = r.id; r.travada = false;
}

/** Explosão ou lataria: a coisa sai voando com quem estiver dentro. */
export function arremessarRodado(m: Mundo, r: Rodado, vx: number, vz: number, sobe: number, autor: number): void {
  r.autor = autor; r.tSolta = m.t; r.vx = vx; r.vz = vz; r.travada = false;
  if (sobe > 0) { r.vy = sobe; r.y += 0.05; const antes = r.estado; r.estado = 'voando'; if (antes === 'pe') { m.sujou = true; } }
  if (r.ocupante >= 0) descer(r, m.pessoas[r.ocupante]);
  if (r.empurrador >= 0) { m.pessoas[r.empurrador].rodas.empurra = -1; r.empurrador = -1; }
}
export function explodirRodados(m: Mundo, x: number, z: number, raio: number, autor: number): void {
  for (const r of m.rodados) {
    const d = dist(r, { x, z }); if (d > raio || !m.alcanca(x, z, r.x, r.z)) continue;
    const f = 1 - d / raio, nx = (r.x - x) / (d || 1), nz = (r.z - z) / (d || 1);
    arremessarRodado(m, r, nx * (2.5 + f * 6), nz * (2.5 + f * 6), f > 0.2 ? 1.8 + f * 3.4 : 0, autor);
  }
}
