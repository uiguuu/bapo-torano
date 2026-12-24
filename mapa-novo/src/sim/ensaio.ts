import { bater } from './ambiente/botijoes.ts';
import type { Mundo } from './mundo.ts';
import { levantar } from './regras/corpo.ts';
import { temposDoAgarrao } from './regras/ritmo.ts';
import { disparar } from './rodas/arma.ts';
import { por, RODAS } from './rodas/rodado.ts';
import type { Pessoa } from './tipos.ts';
import { angulo, dist } from './util.ts';

/**
 * Demonstrações provocadas. Um ensaio só escolhe quem fica onde e a hora de começar; dali em diante valem as mesmas regras de qualquer rodada,
 * e o resultado pode dar em nada. Nunca acontece numa rodada comum: só quando pedido por nome.
 */
export type Ensaio = 'janela' | 'escada' | 'cadeira' | 'incendio';
export const ENSAIOS: Record<Ensaio, { nome: string; explica: string }> = {
  janela: { nome: 'Da janela para o carro', explica: 'Uma pessoa do bar é agarrada na janela quando vem carro descendo.' },
  escada: { nome: 'Escada abaixo', explica: 'Uma pessoa é agarrada no alto da escadaria.' },
  cadeira: { nome: 'Cadeira de rodas na descida', explica: 'Alguém empurra uma cadeira de rodas ocupada, com força, do alto da calçada.' },
  incendio: { nome: 'Incêndio e bombeiros', explica: 'Uma rodada comum em que, aos 24 segundos, um botijão da rua leva uma pancada que ninguém deu.' },
};
const LUGAR: Record<Ensaio, { x: number; z: number }> = { janela: { x: 6.6, z: 2.3 }, escada: { x: 14.1, z: -3.7 }, cadeira: { x: -13.6, z: 13.5 }, incendio: { x: 0, z: 14 } };

/** Coloca a dupla no lugar antes da rodada começar. */
export function prepararEnsaio(m: Mundo, qual: Ensaio): void {
  if (qual === 'cadeira') return prepararCadeira(m);
  if (qual === 'incendio') return;
  const { x, z } = LUGAR[qual], clientes = m.pessoas.filter((p) => p.salao === 0 && p.papel === 'cliente');
  const a = clientes.reduce((q, p) => (p.forca > q.forca ? p : q)), b = clientes.filter((p) => p.grupo !== a.grupo).reduce((q, p) => (p.agilidade < q.agilidade ? p : q));
  a.forca = 0.6; b.agilidade = 0; // elenco escolhido a dedo: é um ensaio
  for (const [p, dx, dir] of [[a, 0, Math.PI / 2], [b, 0.8, -Math.PI / 2]] as const) {
    levantar(m, p); p.x = p.px = x + dx; p.z = p.pz = z; p.y = p.py = m.chao(p.x, z); p.dir = p.pdir = p.dirAlvo = dir; p.gesto = 'nada'; segurar(m, p);
  }
  const d = m.direcao; d.a = a.id; d.b = b.id; d.tipo = 'esbarrao'; d.etapa = 'a-caminho'; d.tEtapa = 1e9;
}
/** O valentão do bar vai parar atrás da cadeira, e o amigo que empurrava olha de lado. */
function prepararCadeira(m: Mundo): void {
  const { x, z } = LUGAR.cadeira, r = m.rodados[0], b = m.pessoas[r.ocupante], amigo = m.pessoas[r.empurrador], a = m.pessoas.filter((p) => p.salao === 0 && p.papel === 'cliente').reduce((q, p) => (p.forca > q.forca ? p : q));
  levantar(m, a); a.forca = 0.6; amigo.rodas.empurra = -1; r.empurrador = -1; r.travada = true; r.x = r.px = x; r.z = r.pz = z; r.y = r.py = m.chao(x, z); r.dir = r.pdir = Math.PI / 2;
  por(m, b, x, z, Math.PI / 2); por(m, a, x - RODAS.braco, z, Math.PI / 2); por(m, amigo, x - 0.4, z + 0.8, Math.PI / 2);
  const d = m.direcao; d.a = a.id; d.b = b.id; d.tipo = 'esbarrao'; d.etapa = 'a-caminho'; d.tEtapa = 1e9;
}
function segurar(m: Mundo, p: Pessoa): void { m.estado(p, 'parado'); p.tRotina = 5; p.passoRotina = 0; p.vx = p.vz = 0; }

/** Está na hora? */
function pronto(m: Mundo, qual: Ensaio): boolean {
  if (m.t < 6) return false;
  if (qual !== 'janela' || !m.carros.length) return true;
  const t = temposDoAgarrao(m), chega = t.alcancar + t.erguer + t.girar + VOO;
  return m.t > 60 || m.carros.some((c) => c.estado === 'andando' && c.vx > 6 && Math.abs(c.x + c.vx * chega - LUGAR.janela.x + 0.7) < 0.7);
}
/** Segundos entre sair das mãos na janela e chegar à altura do teto. */
const VOO = 1.2;

const T_BOTIJAO = 24;
export function ensaiar(m: Mundo): void {
  if (m.ensaio === 'incendio') { if (m.tick === T_BOTIJAO * 60 && m.botijoes.length) bater(m, m.botijoes.reduce((q, b) => (dist(b, LUGAR.incendio) < dist(q, LUGAR.incendio) ? b : q)), -1, 99); return; }
  const d = m.direcao; if (d.etapa !== 'a-caminho' || !m.incidentes) return;
  const a = m.pessoas[d.a], b = m.pessoas[d.b];
  if (!pronto(m, m.ensaio!)) { segurar(m, a); segurar(m, b); if (m.ensaio === 'cadeira') for (const p of m.pessoas) if (p.rodas.cuida === 0) segurar(m, p); return; }
  d.etapa = 'feito'; d.tIncidente = m.t; m.fase = 'incidente'; b.raiva = 0.6;
  m.evento('incidente', a.id, b.id, { causa: d.tipo, credito: a.id });
  if (m.ensaio === 'cadeira') { a.acao = 'empurrao'; m.estado(a, 'golpeando', 0.5); disparar(m, m.rodados[0], a, Math.PI / 2); return; }
  const t = temposDoAgarrao(m);
  a.alvo = b.id; a.causa = 'esbarrao'; a.acao = 'corpo'; a.disposicao = 1; a.dirAlvo = angulo(b.x - a.x, b.z - a.z);
  m.estado(a, 'agarrando', t.alcancar + t.erguer + t.girar);
}
