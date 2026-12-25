import { deitado, hostil } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import { CORPO } from '../sim/parametros.ts';
import { pressa, temposDoAgarrao } from '../sim/regras/ritmo.ts';
import type { Pessoa } from '../sim/tipos.ts';
import { angulo, difAng, hyp, lim } from '../sim/util.ts';
import { bracos, erguer, pernas } from './juntas.ts';
import { DESENHOS } from './objetos.ts';
import { posarBriga, rolarEscada } from './poses-briga.ts';

/**
 * Para onde cada junta quer ir, dado o que a pessoa está fazendo. Só lê a simulação.
 * Braço: x negativo leva para a frente e para cima; abre afasta do corpo. O rosto não muda: quem conta a história é o corpo.
 */
export interface Pose {
  bracoE: { x: number; abre: number }; bracoD: { x: number; abre: number };
  /** Estica os braços: no golpe e para segurar algo acima da cabeça. */
  esticaE: number; esticaD: number;
  pernaE: { x: number; abre: number }; pernaD: { x: number; abre: number };
  /** Estica as pernas, no chute e na voadora. */
  esticaPernas: number;
  inclina: number; lado: number; giro: number;
  agacha: number; salto: number;
  cabecaX: number; cabecaY: number; cabecaZ: number;
  /** 0 em pé, 1 deitado na direção da queda. */
  deita: number;
  /** Cambalhotas por segundo, no ar. */
  rodopio: number;
  olhosAbertos: boolean;
  /** Quanto o tronco sobe e desce ao respirar. */
  respira: number;
  /** Velocidade com que as juntas chegam lá. */
  rapidez: number;
}

const DESCANSO = 0.85; // braços afastados do corpo, como no boneco

export function calcularPose(m: Mundo, p: Pessoa, dir: number, passada: number): Pose {
  const vel = hyp(p.vx, p.vz), t = p.tEstado, s = Math.min(1, t / (p.dur || 1)), sentado = p.sentadoEm >= 0 || p.rodas.em >= 0 || p.carona.fase === 'dentro';
  const anda = Math.min(1, vel / 1.1), corre = lim((vel - 1.7) / 1, 0, 1), bal = Math.sin(passada);
  const o: Pose = {
    bracoE: { x: bal * anda * (0.5 + corre * 0.5), abre: DESCANSO },
    bracoD: { x: -bal * anda * (0.5 + corre * 0.5), abre: DESCANSO }, esticaE: 1, esticaD: 1, esticaPernas: 1,
    pernaE: { x: -bal * anda * (0.6 + corre * 0.35), abre: 0.02 }, pernaD: { x: bal * anda * (0.6 + corre * 0.35), abre: 0.02 },
    inclina: corre * 0.22, lado: Math.cos(passada) * anda * 0.09, giro: 0, agacha: 0, salto: Math.abs(Math.cos(passada)) * anda * 0.05,
    cabecaX: 0, cabecaY: 0, cabecaZ: 0, deita: 0, rodopio: 0, olhosAbertos: (m.t * 0.9 + p.id * 1.7) % 4.3 > 0.13, respira: 0.012, rapidez: 14,
  };
  if (sentado) { sentar(o); if (p.rodas.em >= 0) naCadeiraDeRodas(m, p, o, passada); }
  if (p.olhando >= 0 && !deitado(p)) { const q = m.pessoas[p.olhando]; o.cabecaY = lim(difAng(angulo(q.x - p.x, q.z - p.z), dir), -1, 1); }
  gesticular(m, p, o, sentado);
  if (!posarBriga(m, p, o, t, s)) agir(m, p, o, t, s, sentado);
  if (p.estado === 'embarcado') embarcado(m, p, o, t, s);
  if (p.rodas.em >= 0 && !deitado(p)) pernas(o, -1.42, -1.42, 0.12);
  if (p.rodas.empurra >= 0) { bracos(o, -1.25, 0.12); o.inclina = Math.max(o.inclina, 0.1 + corre * 0.2); } // mãos no guidão
  // firme contra o coice da mangueira
  if (p.papel === 'bombeiro' && !deitado(p) && m.brigada?.jatos.some((j) => j.quem === p.id && j.ligado)) {
    bracos(o, -1.1, 0.12); o.inclina = 0.2 + Math.sin(m.t * 31) * 0.02; pernas(o, -0.4, 0.45);
  }
  return o;
}

function sentar(o: Pose): void { pernas(o, -1.42, -1.42, 0.12); bracos(o, -0.35, 0.8); o.salto = 0; o.lado = 0; }

/** Toca as rodas com os braços; na descida sem freio, joga as mãos para cima. */
function naCadeiraDeRodas(m: Mundo, p: Pessoa, o: Pose, passada: number): void {
  const r = m.rodados[p.rodas.em], v = hyp(r.vx, r.vz); o.lado = 0;
  if (r.empurrador < 0 && v > 2.6) { bracos(o, 0, 2.3 + Math.sin(m.t * 19) * 0.3); o.inclina = -0.2; }
  else if (r.empurrador < 0 && v > 0.3) { const g = Math.sin(passada * 0.6) * 0.5; bracos(o, -0.35 - g, 0.55); o.inclina = 0.12 + g * 0.16; }
}

/** Mãos no volante, que viram com o carro; passageiro à vontade. Sem controle, os dois jogam os braços para cima. Passando pela porta, um pulinho. */
function embarcado(m: Mundo, p: Pessoa, o: Pose, t: number, s: number): void {
  const c = m.carros[p.carona.em]; o.salto = 0;
  if (p.carona.fase !== 'dentro') {
    o.rapidez = 20; bracos(o, -0.9, 0.9); pernas(o, -1.1 * Math.sin(s * Math.PI), 0.4 * Math.sin(s * Math.PI), 0.15);
    o.inclina = 0.2; return;
  }
  if (c.estado === 'desgovernado' || c.tEstoura < Infinity) {
    o.rapidez = 24; bracos(o, 0, 2.3 + Math.sin(t * 19 + p.id) * 0.35); o.inclina = -0.15; o.lado = lim(c.giro * 0.12, -0.35, 0.35);
    return;
  }
  const vira = lim(c.vz * 0.16, -0.4, 0.4); o.lado = -vira * 0.35;
  if (p.carona.lugar === 0) {
    o.bracoE = { x: -1.3 + vira, abre: -0.08 }; o.bracoD = { x: -1.3 - vira, abre: -0.08 }; o.inclina = c.fuga ? 0.24 : 0.06;
    o.cabecaY = lim(vira * 1.4, -0.5, 0.5);
  }
  else {
    o.bracoE = { x: -0.5, abre: 0.5 }; o.bracoD = c.vx > 5 ? { x: 0, abre: 2 + Math.sin(m.t * 7 + p.id) * 0.2 } : { x: -0.5, abre: 0.6 };
    o.cabecaZ = Math.sin(m.t * 2.3 + p.id) * 0.08;
  }
}

function gesticular(m: Mundo, p: Pessoa, o: Pose, sentado: boolean): void {
  switch (p.gesto) {
    case 'beber': {
      const gole = Math.sin(Math.min(1, (1.5 - p.tGesto) * 1.2) * Math.PI); o.bracoD = { x: -1.35 - gole * 0.65, abre: -0.15 - gole * 0.25 };
      o.cabecaX = -gole * 0.18; break;
    }
    case 'falar':
      if (p.estado === 'discutindo') {
        o.bracoD = { x: -1.5 + Math.sin(m.t * 13) * 0.35, abre: 0.25 }; o.bracoE = { x: -0.5, abre: 1.0 + Math.sin(m.t * 10) * 0.3 };
        o.inclina = 0.2; o.cabecaX = Math.sin(m.t * 13) * 0.08;
      }
      else { o.bracoE = { x: -0.8 + Math.sin(m.t * 6 + p.id) * 0.35, abre: 0.7 }; o.cabecaZ = Math.sin(m.t * 5 + p.id) * 0.09; }
      break;
    case 'rir': o.cabecaX = -0.16 + Math.sin(m.t * 18) * 0.05; o.salto = Math.abs(Math.sin(m.t * 11)) * 0.05; break;
    case 'vibrar': bracos(o, 0, 2.3 + Math.sin(m.t * 14) * 0.25); if (!sentado) o.salto = Math.abs(Math.sin(m.t * 9)) * 0.18; break;
    case 'tacada': o.inclina = 0.5; o.bracoD = { x: -0.5 + Math.sin(m.t * 5) * 0.4, abre: 0.2 }; o.bracoE = { x: -1.4, abre: -0.1 }; o.cabecaX = -0.3; break;
    case 'servir': o.bracoD = { x: -1.45, abre: 0.1 }; break;
    case 'limpar': o.bracoD = { x: -1.2, abre: Math.sin(m.t * 8) * 0.5 }; o.inclina = 0.12; break;
  }
}

function agir(m: Mundo, p: Pessoa, o: Pose, t: number, s: number, sentado: boolean): void {
  switch (p.estado) {
    case 'reagindo': // susto: pulo curto, depois encara
      if (!sentado) o.salto = Math.sin(Math.min(1, t / 0.28) * Math.PI) * 0.2;
      bracos(o, -0.2, t < 0.35 ? 1.5 : 0.95); o.inclina = t < 0.35 ? -0.15 : 0.12; break;
    case 'perseguindo': o.bracoD = { x: Math.min(o.bracoD.x, -0.9), abre: 0.5 }; o.inclina += 0.08; break;
    case 'buscando': bracos(o, -1.0, 0.4); break;
    case 'preparando': o.rapidez = 20;
      if (p.acao === 'tiro') { empunhar(o, 0); break; }
      if (p.dur < CURTO) { armarRapido(p, o, s); break; }
      if (p.acao === 'empurrao') { bracos(o, -0.7, 0.35); o.inclina = -0.3 * s; o.agacha = 0.05; }
      else { o.bracoD = { x: 0.95, abre: 0.75 }; o.bracoE = { x: -1.2, abre: 0.35 }; o.giro = -0.75; o.inclina = -0.16; o.agacha = 0.04; }
      break;
    case 'golpeando': golpear(p, o, t, pressa(m)); break;
    case 'virando-mesa': o.rapidez = 20; bracos(o, -0.5 - s * 1.6, 0.35); o.inclina = 0.45 - s * 0.75; o.agacha = 0.1 * (1 - s); break;
    case 'pegando': o.inclina = 0.7; bracos(o, -1.1, 0.25); o.agacha = 0.08; break;
    case 'mirando': { // recua o corpo todo antes de soltar
      o.rapidez = p.dur < 0.45 ? 34 : 18; const erguido = p.item >= 0 && DESENHOS[m.objetos[p.item].tipo].segura === 'duas-maos';
      if (erguido) { erguer(o, 0.1 + s * 0.35); o.inclina = 0.05 - s * 0.42; o.pernaE.x = -s * 0.5; o.agacha = Math.sin(s * Math.PI) * 0.07; }
      else {
        o.bracoD = { x: 0.35 + s * 0.35, abre: 2.15 }; o.esticaD = 1.25; o.bracoE = { x: -1.5, abre: 0.3 }; o.giro = -0.3 - s * 0.75;
        o.inclina = -s * 0.28; o.pernaE.x = -s * 0.6;
      }
      break; }
    case 'defendendo': bracos(o, -1.45, 0.28); o.inclina = -0.12; o.agacha = 0.09; pernas(o, -0.35, 0.35); o.rapidez = 24; break;
    case 'agarrando': {
      if (p.carregando < 0) { bracos(o, -1.4, 0.45); o.inclina = 0.35; break; }
      o.rapidez = 18; erguer(o, 0);
      const { alcancar, erguer: subir } = temposDoAgarrao(m);
      if (t < alcancar + subir) o.agacha = 0.12 * (1 - (t - alcancar) / subir);
      else { o.inclina = -0.12; pernas(o, Math.sin(m.t * 20) * 0.5, -Math.sin(m.t * 20) * 0.5); }
      break; }
    case 'carregado': case 'voando': // esperneia
      o.rapidez = 26; o.deita = 1; o.rodopio = p.estado === 'voando' && p.y - m.chao(p.x, p.z) > 0.25 ? 1.1 : 0;
      o.bracoE = { x: Math.sin(m.t * 21) * 1.1, abre: 1.5 }; o.bracoD = { x: Math.cos(m.t * 19) * 1.1, abre: 1.5 };
      pernas(o, Math.sin(m.t * 23) * 0.8, -Math.sin(m.t * 23) * 0.8, 0.2); break;
    case 'fugindo':
      if (hyp(p.vx, p.vz) > 1.2) {
        o.bracoE = { x: 0, abre: 2.2 + Math.sin(m.t * 17) * 0.35 }; o.bracoD = { x: 0, abre: 2.2 - Math.sin(m.t * 17) * 0.35 };
      } break;
    case 'ofegante': o.inclina = 0.42 + Math.sin(m.t * 9) * 0.07; bracos(o, -0.5, 0.2); o.cabecaX = -0.12; break;
    case 'apaziguando': bracos(o, -1.4, 0.45); break;
    case 'segurado': o.bracoE = { x: Math.sin(m.t * 11) * 0.6 - 0.5, abre: 0.9 }; o.bracoD = { x: -Math.sin(m.t * 11) * 0.6 - 0.5, abre: 0.9 };
      o.lado = Math.sin(m.t * 10) * 0.12; break;
    case 'cambaleando': o.olhosAbertos = t > 0.16; o.inclina = -0.4 * (1 - s); o.lado = Math.sin(t * 15) * 0.22;
      o.bracoE = { x: -0.6 + Math.sin(t * 17) * 0.8, abre: 1.4 }; o.bracoD = { x: -0.6 - Math.sin(t * 17) * 0.8, abre: 1.4 };
      pernas(o, 0.4, -0.5); break;
    case 'abaixado': o.agacha = 0.2; o.inclina = 0.7; bracos(o, -0.3, 2.3); pernas(o, -0.7, 0.6); o.rapidez = 22; break;
    case 'caido':
      if (p.rola > 0) { rolarEscada(p, o); break; }
      // estica no impacto e se recolhe para levantar
      o.deita = p.dur - t < 0.32 ? 0.35 : 1; o.olhosAbertos = t > 0.35; o.salto = Math.sin(Math.min(1, t / 0.32) * Math.PI) * 0.26;
      bracos(o, t < 0.4 ? Math.sin(t * 40) * 0.5 : 0, 1.55); pernas(o, t < 0.4 ? -0.9 : -0.25, t < 0.4 ? -0.6 : 0.15, 0.25); break;
    case 'desmaiado': // apagado, mas respirando fundo e com a cabeça mexendo
      o.deita = 1; o.olhosAbertos = false; o.respira = 0.075; o.cabecaZ = Math.sin(m.t * 1.7 + p.id) * 0.1; bracos(o, 0, 1.35);
      pernas(o, 0.1, -0.05, 0.28); break;
    case 'morto': // uma última esperneada e depois nada se mexe
      o.deita = 1; o.respira = 0; o.salto = Math.sin(Math.min(1, t / 0.35) * Math.PI) * 0.3;
      bracos(o, 0, 1.9); pernas(o, t > 0.7 && t < 1.15 ? -1.1 : 0, 0, 0.55); break;
    case 'acordando': o.deita = 0.55 * (1 - s) + 0.08; o.olhosAbertos = Math.sin(m.t * 9) > -0.2; o.cabecaZ = Math.sin(m.t * 4) * 0.16;
      o.lado = Math.sin(m.t * 3.4) * 0.1; bracos(o, -0.4, 0.9); break;
    case 'comemorando': bracos(o, 0, 2.35 + Math.sin(m.t * 15) * 0.25); o.salto = Math.abs(Math.sin(m.t * 8)) * 0.2; break;
    case 'arrumando': o.inclina = 0.5; bracos(o, -1.1, 0.3); break;
  }
  if (hostil(p) && p.estado === 'discutindo') o.inclina = Math.max(o.inclina, 0.14);
}

/** Braço esticado com o trabuco; o coice joga a mão para cima. */
function empunhar(o: Pose, coice: number): void {
  o.rapidez = 30; o.bracoD = { x: -1.57 - coice * 0.7, abre: -0.05 }; o.bracoE = { x: -1.3, abre: -0.35 }; o.inclina = -0.05 - coice * 0.25;
  o.pernaE.x = -0.35; o.pernaD.x = 0.35;
}

/** Preparo mais curto que isto não dá tempo de armar o golpe e só depois esticar. */
const CURTO = 0.22;
/** Golpe rápido: um recuo de nada e o braço já sai. Chega esticado no mesmo passo em que a simulação conta o contato e o som toca. */
function armarRapido(p: Pessoa, o: Pose, s: number): void {
  const saiu = s >= 0.3, empurra = p.acao === 'empurrao';
  o.rapidez = saiu ? 62 : 40; o.pernaE.x = saiu ? -0.6 : -0.2; o.pernaD.x = saiu ? 0.5 : 0.2;
  if (empurra) { bracos(o, saiu ? -1.55 : -0.8, 0.2); o.esticaE = o.esticaD = saiu ? 1.15 : 0.8; o.inclina = saiu ? 0.42 : -0.1; }
  else if (saiu) { o.bracoD = { x: -1.62, abre: -0.1 }; o.esticaD = 1.38; o.bracoE = { x: 0.35, abre: 0.7 }; o.giro = 0.62; o.inclina = 0.3; }
  else { o.bracoD = { x: 0.5, abre: 0.6 }; o.esticaD = 0.8; o.bracoE = { x: -1.1, abre: 0.35 }; o.giro = -0.4; o.inclina = -0.06; }
}

/** Os primeiros instantes são o golpe; o resto é voltar ao equilíbrio. Com golpe rápido, o peso aparece aqui: o corpo passa do ponto e demora a voltar. */
function golpear(p: Pessoa, o: Pose, t: number, pressa: number): void {
  if (p.acao === 'tiro') { if (t < 0.5) empunhar(o, Math.max(0, 1 - t * 4)); return; }
  if (t > 0.32 + pressa * 0.12) return;
  o.rapidez = 42; o.pernaE.x = -0.6; o.pernaD.x = 0.5;
  if (pressa > 0.3 && t > 0.07 && (p.acao === 'soco' || p.acao === 'empurrao')) { // depois do contato, o corpo vai atrás do braço
    o.rapidez = 17; o.agacha = 0.07; o.pernaE.x = -0.85; o.pernaD.x = 0.7;
    if (p.acao === 'empurrao') { bracos(o, -1.2, 0.35); o.inclina = 0.72; }
    else { o.bracoD = { x: -1.05, abre: -0.45 }; o.esticaD = 1.1; o.bracoE = { x: 0.6, abre: 0.9 }; o.giro = 1.15; o.inclina = 0.56; }
    return;
  }
  switch (p.acao) {
    case 'soco': o.bracoD = { x: -1.62, abre: -0.1 }; o.esticaD = 1.35; o.giro = 0.7; o.inclina = 0.35; break;
    case 'empurrao': bracos(o, -1.55, 0.15); o.esticaE = o.esticaD = 1.15; o.inclina = 0.5; break;
    case 'arremesso': bracos(o, -1.35, 0.5); o.giro = 0.6; o.inclina = 0.65; o.salto = Math.sin((t / 0.32) * Math.PI) * 0.12; break;
    case 'corpo': bracos(o, -1.5, 0.5); o.inclina = 0.6; break;
    case 'mesa': bracos(o, -1.9, 0.6); o.inclina = -0.2; break;
  }
}

/** Quanto o corpo sobe para a base encostar no assento. */
export const ALTURA_SENTADO = 0.445 - 0.3 * (CORPO.altura / 1.55);
