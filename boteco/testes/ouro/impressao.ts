import type { Mundo } from '../../src/sim/mundo.ts';

/** Quantas casas de cada número entram na conta: um décimo de milímetro já conta como diferença. */
const PRECISAO = 1e4;

/**
 * Impressão digital de tudo que se mexe numa rodada: gente, móveis, carros, rodados, vidros, botijões, fogo, tiros e o sorteio.
 * A de src/sim só olha gente e móveis, e um carro fora do lugar passava sem ninguém notar.
 */
export function impressao(m: Mundo): string {
  let h = 2166136261;
  const n = (...valores: number[]) => { for (const v of valores) h = Math.imul(h ^ Math.round(v * PRECISAO), 16777619); };
  const s = (texto: string) => { for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619); };
  for (const p of m.pessoas) {
    n(p.x, p.y, p.z, p.vx, p.vz, p.kx, p.kz, p.vy, p.dir, p.vida, p.folego, p.raiva, p.trauma, p.disposicao, p.tEstado, p.dur);
    n(p.alvo, p.item, p.quer, p.balas, p.combo, p.carregando, p.carregadoPor, p.sentadoEm, p.rodas.em, p.rodas.empurra, p.carona.em, p.carona.quer, p.bagunca.dano, p.experiencia);
    s(p.estado); s(p.acao); s(p.causa);
  }
  for (const o of m.objetos) { n(o.x, o.y, o.z, o.vx, o.vz, o.rot, o.tomb, o.ocupante, o.reserva, o.autor); s(o.estado); }
  for (const c of m.carros) { n(c.x, c.y, c.z, c.dir, c.vx, c.vz, c.tomb, c.dano, c.autor, c.vaga, c.destino, c.voltas, ...c.lugares); s(c.estado); }
  for (const r of m.rodados) { n(r.x, r.y, r.z, r.dir, r.tomb, r.ocupante, r.empurrador, r.autor, +r.travada); s(r.estado); }
  for (const v of m.vidros) n(+v.quebrado, v.trinca, v.autor);
  for (const b of m.botijoes) { n(b.x, b.z, b.autor); s(b.estado); }
  for (const c of m.chamas) n(c.x, c.z, c.forca, c.sobra, c.autor);
  for (const t of m.tiros) n(t.x, t.y, t.z, t.autor);
  if (m.brigada) { s(m.brigada.etapa); n(m.brigada.viatura, m.brigada.jatos.length, m.brigada.brigas); }
  for (const [nome, vezes] of Object.entries(m.contagem)) if (vezes) { s(nome); n(vezes); }
  s(m.fase); n(m.registro.length, m.mortes.length, m.pocas.length, m.tFim);
  return `${(h >>> 0).toString(16)}.${m.rng.estado.toString(16)}`;
}
