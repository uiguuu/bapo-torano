import { cosseno, sen } from '../contas.ts';
import { maosOcupadas } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { ESCUDO } from '../parametros.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { angulo, difAng, dist, type Ponto } from '../util.ts';
import { empurrar, largar, levantar } from './corpo.ts';
import { ofender } from './motivos.ts';

/** Cadeira na frente do corpo como escudo. O que mais serve de escudo está na ficha de cada objeto. */
const segura = (m: Mundo, p: Pessoa) => p.item >= 0 && FICHAS[m.objetos[p.item].tipo].escudo;

/** Se tiver um escudo na mão ou ao lado, decide se vai se proteger do que vem voando. */
export function armarDefesa(m: Mundo, p: Pessoa, atirador: Pessoa, chegaEm: number): boolean {
  if (p.carregando >= 0 || !m.rng.chance(ESCUDO.chance + p.coragem * ESCUDO.porCoragem)) return false;
  const naMao = segura(m, p);
  const c = naMao ? m.objetos[p.item] : escudoAoLado(m, p);
  if (!c || (!naMao && maosOcupadas(p))) return false;
  if (!naMao) { largar(m, p); p.quer = c.id; c.reserva = p.id; }
  p.tDefender = m.t + Math.max(0.02, chegaEm - ESCUDO.antecedencia);
  p.olhando = atirador.id;
  return true;
}

function escudoAoLado(m: Mundo, p: Pessoa): Objeto | null {
  // Quem está sentado levanta e usa a própria cadeira.
  if (p.sentadoEm >= 0) return m.objetos[p.sentadoEm];
  for (const i of m.moveisPerto.perto(p.x, p.z)) {
    const o = m.objetos[i];
    if (!FICHAS[o.tipo].escudo || (o.estado !== 'pe' && o.estado !== 'caida') || o.ocupante >= 0 || o.reserva >= 0) continue;
    if (dist(o, p) < ESCUDO.alcance && m.alcanca(p.x, p.z, o.x, o.z)) return o;
  }
  return null;
}

/** Chegou a hora combinada em armarDefesa. */
export function erguerEscudo(m: Mundo, p: Pessoa): void {
  p.tDefender = -1;
  if (p.item < 0 && maosOcupadas(p)) return; // partiu para outra coisa antes de o objeto chegar
  levantar(m, p);
  if (p.item < 0) {
    const o = p.quer >= 0 ? m.objetos[p.quer] : null;
    if (!o || o.reserva !== p.id || (o.estado !== 'pe' && o.estado !== 'caida')) return;
    o.estado = 'mao'; o.vx = o.vz = 0; p.item = o.id; p.quer = -1; m.sujou = true;
  }
  p.gesto = 'nada';
  m.estado(p, 'defendendo', ESCUDO.duracao);
}

export function estaProtegido(m: Mundo, p: Pessoa, origem: Ponto): boolean {
  if ((p.estado !== 'defendendo' && p.estado !== 'mirando') || !segura(m, p)) return false;
  return Math.abs(difAng(angulo(origem.x - p.x, origem.z - p.z), p.dir)) < ESCUDO.abertura;
}

/** Quanto um golpe de mão empurra quem defendeu. O de cada objeto arremessado está na ficha dele. */
const TRANCO = 1.7;

/** O escudo recebe o golpe. Quem defendeu recua; quem socou a cadeira se arrepende. */
export function aparar(m: Mundo, p: Pessoa, autor: Pessoa, objeto?: Objeto): void {
  const fx = sen(p.dir), fz = cosseno(p.dir), origem = objeto ?? autor;
  m.contagem.bloqueios++;
  m.tViolencia = m.t; m.anotarViolencia(p.x, p.z);
  m.evento('bloqueou', p.id, autor.id, { x: p.x + fx * 0.4, y: objeto ? objeto.y : p.y + 1, z: p.z + fz * 0.4, obj: p.item, objeto: objeto?.tipo });
  const forca = ((objeto && FICHAS[objeto.tipo].arremesso?.tranco) ?? TRANCO) * m.ajustes.forca;
  empurrar(m, p, p.x - origem.x || -fx, p.z - origem.z || -fz, forca, autor.id);
  if (!objeto) {
    empurrar(m, autor, fx, fz, 2.4, p.id);
    largar(m, autor);
    m.estado(autor, 'cambaleando', 0.7);
  }
  // A raiva vem, mas só depois de baixar a cadeira.
  m.estado(p, 'defendendo', 0.5);
  ofender(m, p, autor.id, objeto?.tipo ?? 'golpe', 0.4);
}
