import { calmo, consciente, hostil, noAr } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { BRIGA, DT } from '../parametros.ts';
import { empurrarContra } from '../rodas/arma.ts';
import { sacar } from '../tiroteio/tiro.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, lim } from '../util.ts';
import { tentarAgarrar } from './agarrao.ts';
import { acharArma } from './armas.ts';
import { largar, levantar } from './corpo.ts';
import { fugir } from './fuga.ts';
import { cansar, PESO, preparo } from './ritmo.ts';
import { voltar } from './rotina.ts';

/** Bate-boca, perseguição e a hora de parar. Os golpes em si ficam em combate.ts. */

export function continuar(m: Mundo, p: Pessoa): void {
  const q = p.alvo >= 0 ? m.pessoas[p.alvo] : null;
  if (!q || !consciente(q)) { p.alvo = -1; return voltar(m, p); }
  if (p.vida < 45 && m.rng.chance(((1 - p.coragem) * 0.75 + (45 - p.vida) / 130) / m.ajustes.teimosia)) return fugir(m, p, q.id);
  if (p.disposicao < 0.1) return desistir(m, p, 'cansou');
  m.estado(p, 'perseguindo');
}

export function desistir(m: Mundo, p: Pessoa, como: 'cansou' | 'desistiu'): void {
  const q = p.alvo;
  if (q >= 0) p.rancor.set(q, (p.rancor.get(q) ?? 0) * 0.3);
  p.alvo = -1;
  cansar(m, p, 0.12);
  largar(m, p);
  m.contagem.desistencias++;
  m.evento(como, p.id, q);
  if (q >= 0 && m.pessoas[q].estado === 'fugindo') { m.contagem.escaparam++; m.evento('escapou', q, p.id); }
  p.olhando = q;
  m.estado(p, 'ofegante', m.rng.entre(1.6, 2.6));
}

/** Quem já vinha correndo e só troca de alvo continua com o mesmo tempo para alcançar alguém. Num mapa grande, a corrida emendava sem fim. */
export function outraCorrida(m: Mundo, p: Pessoa): void { if (!m.planta.insiste || p.estado !== 'perseguindo') p.tPerseguindo = 0; }

/** Depois de apagar um rival, pode ir atrás do próximo da lista. */
export function proximoRancor(m: Mundo, p: Pessoa): void {
  let id = -1, maior = 0.45;
  for (const [k, g] of p.rancor) if (g > maior && consciente(m.pessoas[k])) { maior = g; id = k; }
  if (id >= 0 && p.disposicao > 0.35 && m.rng.chance(1 - 0.5 / m.ajustes.teimosia)) { p.alvo = id; p.causa = 'golpe'; outraCorrida(m, p); m.estado(p, 'perseguindo'); }
  else voltar(m, p);
}

export function discutir(m: Mundo, p: Pessoa, q: Pessoa): void {
  // Com a confusão já solta, ninguém fica dez segundos conversando no meio dela.
  const curto = m.briga && m.tPrimeiroGolpe >= 0;
  if (!consciente(q) || p.tEstado > (curto ? 3.4 : 9)) return desistir(m, p, 'desistiu');
  if (curto && p.tEstado > 0.5 && hostil(q) && q.alvo !== p.id) return continuar(m, p); // o outro já está ocupado brigando: a conversa acabou
  if (dist(p, q) > 1.05 || !m.alcanca(p.x, p.z, q.x, q.z)) { irPara(m, p, q.x, q.z, curto ? 2.5 : 1.7, 0.95); p.gesto = 'nada'; return; }
  m.olhar(p, q.x, q.z);
  if (p.gesto === 'nada') { p.gesto = 'falar'; p.tGesto = 0.9; if (p.tPerseguindo === 0) m.evento('discussao', p.id, q.id, { causa: p.causa }); }
  p.tPerseguindo += DT;
  if ((calmo(q) || q.estado === 'reagindo') && p.tPerseguindo > 0.3) { // o outro se levanta e encara
    levantar(m, q); q.alvo = p.id; q.causa = p.causa; q.tPerseguindo = 0.01; q.ofensa = null; m.estado(q, 'discutindo', 9);
  }
  if (p.tPerseguindo < p.dur || q.estado !== 'discutindo') { if (p.tPerseguindo > (curto ? 1 : 4.5)) continuar(m, p); return; }
  if (p.dur > 8) return; // quem foi cobrado espera a decisão do outro
  resolverDiscussao(m, p, q);
}

/** Ou alguém parte pra cima, ou os dois deixam pra lá. */
function resolverDiscussao(m: Mundo, p: Pessoa, q: Pessoa): void {
  const r = m.rng;
  const pavio = (x: Pessoa) => (0.25 + x.pavio * 0.6 + x.raiva * 0.35) * lim(x.disposicao + 0.3, 0, 1);
  const primeira = m.direcaoDe(p).golpes === 0 ? 0.25 : 0;
  const quem = r.chance(pavio(p) + primeira) ? p : r.chance(pavio(q) * 0.75) ? q : null;
  if (!quem && m.briga && m.tPrimeiroGolpe >= 0 && r.chance(0.6)) { empurrarDePeito(m, p, q); return; }
  if (!quem) {
    p.rancor.delete(q.id); q.rancor.delete(p.id);
    m.evento('deixa-pra-la', p.id, q.id);
    voltar(m, p); voltar(m, q);
    return;
  }
  const outro = quem === p ? q : p;
  quem.acao = r.chance(0.55) ? 'empurrao' : 'soco';
  if (quem === q) q.causadoPor = p.id;
  outro.tPerseguindo = 0;
  outro.alvo = quem.id;
  m.estado(outro, 'golpeando', 0.9);
  m.estado(quem, 'preparando', preparo(m, 0.4, PESO[quem.acao === 'soco' ? 'soco' : 'empurrao']));
}

/** A conversa não resolveu e ninguém quer bater primeiro: sai um empurrão. */
function empurrarDePeito(m: Mundo, p: Pessoa, q: Pessoa): void {
  p.acao = 'empurrao'; q.alvo = p.id; q.tPerseguindo = 0; m.estado(q, 'golpeando', 0.5); m.estado(p, 'preparando', preparo(m, 0.4, PESO.empurrao));
}

export function perseguir(m: Mundo, p: Pessoa, q: Pessoa): void {
  if (!q || !consciente(q)) return continuar(m, p);
  const r = m.rng, d = dist(p, q);
  p.tPerseguindo += DT; cansar(m, p, 0.012 * DT);
  if (p.folego < 6 && d > 1.2) return desistir(m, p, 'cansou');
  if (p.tPerseguindo > 7.5 * Math.min(1.4, m.ajustes.teimosia)) return desistir(m, p, 'desistiu');
  if (q.estado === 'caido' || q.estado === 'segurado' || noAr(q)) { // espera levantar
    if (d > 1.35) irPara(m, p, q.x, q.z, 1.8, 1.3);
    m.olhar(p, q.x, q.z);
    return;
  }
  const outros = m.pessoas.reduce((s, o) => s + (o !== p && o.alvo === q.id && hostil(o) && dist(o, q) < 1.25 ? 1 : 0), 0);
  if (d < BRIGA.alcance - 0.2 && m.alcanca(p.x, p.z, q.x, q.z)) {
    if (tentarAgarrar(m, p, q)) return;
    p.acao = r.chance(BRIGA.chanceEmpurrao) ? 'empurrao' : 'soco';
    m.estado(p, 'preparando', preparo(m, r.entre(0.34, 0.5), PESO[p.acao]));
    return;
  }
  if (m.tick % 24 === p.id % 24 && apelar(m, p, q, d, outros)) return;
  if (outros >= 2) { // já tem gente demais em cima: espera a vez
    if (d > 2.1) irPara(m, p, q.x, q.z, 1.6, 2);
    m.olhar(p, q.x, q.z);
    p.tPerseguindo += DT;
    return;
  }
  irPara(m, p, q.x, q.z, (2.35 + p.agilidade * 0.6) * (p.folego > 30 ? 1 : 0.75), 0.6);
}

/** De tempos em tempos, decide se apela pra um objeto ou pra mesa no caminho. */
export function apelar(m: Mundo, p: Pessoa, q: Pessoa, d: number, outros: number): boolean {
  if (p.tDefender > 0) return false; // já reservou uma cadeira para se proteger
  const r = m.rng;
  if (p.balas > 0 && sacar(m, p, q, d)) return true;
  if (m.rodados.length && d > 1.5 && d < 7 && empurrarContra(m, p, q)) return true;
  if (d > 1.5 && d < 6.5) {
    const o = acharArma(m, p, 1.9);
    if (o && r.chance((0.25 + p.pavio * 0.18 + (outros > 1 ? 0.25 : 0) + (q.estado === 'fugindo' ? 0.1 : 0)) * m.ajustes.arremesso)) {
      p.quer = o.id; o.reserva = p.id; p.tRota = 0; m.estado(p, 'buscando');
      return true;
    }
  }
  if (d < 2.6 && m.t - p.tVirar > 5) {
    const mesa = m.objetos.find((o) => o.tipo === 'mesa' && o.estado === 'pe' && dist(o, p) < 1.15 && m.alcanca(p.x, p.z, o.x, o.z) && ((o.x - p.x) * (q.x - p.x) + (o.z - p.z) * (q.z - p.z)) / (d * dist(o, p) || 1) > 0.6);
    if (mesa) {
      p.tVirar = m.t;
      if (r.chance(0.2 + p.forca * 0.35)) { p.quer = mesa.id; p.acao = 'mesa'; m.estado(p, 'virando-mesa', preparo(m, 0.5, PESO.mesa)); return true; }
    }
  }
  return false;
}
