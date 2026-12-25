import type { Mundo } from '../sim/mundo.ts';
import { LADEIRA } from '../sim/parametros.ts';
import { ehGolpe } from '../sim/porrada/golpe.ts';
import type { Pessoa } from '../sim/tipos.ts';
import { bracos, erguer, espelhar, pernas } from './juntas.ts';
import type { Pose } from './poses.ts';

/**
 * O corpo na briga. Cada golpe tem uma silhueta que se reconhece de longe: recuo curto, membro esticado no contato e o peso passando do ponto.
 * Devolve false quando a pessoa não está em nada disto; aí valem as poses de sempre.
 */
export function posarBriga(m: Mundo, p: Pessoa, o: Pose, t: number, s: number): boolean {
  switch (p.estado) {
    case 'rondando': guarda(m, p, o); return true;
    case 'esquivando': // o tronco sai da linha do golpe e as mãos sobem
      o.rapidez = 46; o.lado = p.queda * 0.62 * (1 - s * 0.6); o.agacha = 0.15; o.inclina = -0.22; bracos(o, -1.5, 0.7); pernas(o, -0.35, 0.35, 0.35); return true;
    case 'brandindo': erguer(o, 0.15); o.inclina = -0.06; o.rapidez = 24; return true;
    case 'saltando': // pés na frente, corpo quase deitado no ar
      o.rapidez = 34; o.deita = 0.8; o.salto = 0.25 + Math.sin(Math.min(1, s * 1.05) * Math.PI) * 0.42; pernas(o, -0.12, 0.08, 0.12); o.esticaPernas = 1.35; bracos(o, 0.5, 2.0); return true;
    case 'preparando': if (!ehGolpe(p.acao)) return false; preparar(p, o, s); if (esquerda(p, p.combo)) espelhar(o); return true;
    case 'golpeando':
      if (p.acao === 'voadora') { if (t < 0.35) { o.inclina = -0.3; bracos(o, -0.4, 1.7); pernas(o, -0.6, 0.4, 0.2); } return true; }
      if (!ehGolpe(p.acao)) return false;
      concluir(p, o, t); if (esquerda(p, p.combo < 0 ? 2 : p.combo + 1)) espelhar(o); return true;
    default: return false;
  }
}

/** Escada abaixo: encolhe feito bola quando passa de cabeça, abre braços e pernas quando as costas batem, e quica de um degrau para o outro. */
export function rolarEscada(p: Pessoa, o: Pose): void {
  const v = p.rola, abre = 0.5 + 0.5 * Math.cos(v); o.rapidez = 30; o.deita = 1; o.olhosAbertos = Math.sin(v * 0.5) > -0.2;
  o.bracoE = { x: -0.9 + abre * 1.2 + Math.sin(v * 1.7) * 0.5, abre: 0.9 + abre * 1.5 }; o.bracoD = { x: -0.9 + abre * 1.2 - Math.sin(v * 1.7) * 0.5, abre: 0.9 + abre * 1.5 };
  pernas(o, -1.5 + abre * 1.3 + Math.sin(v * 2.1) * 0.4, -1.5 + abre * 1.7 - Math.sin(v * 2.1) * 0.4, 0.15 + abre * 0.55); o.salto = Math.abs(Math.sin((v * Math.PI) / LADEIRA.pancada)) * 0.42; o.cabecaX = (1 - abre) * 0.5; o.cabecaZ = Math.sin(v * 2.3) * 0.3;
}

/** Os socos da sequência alternam as mãos; o golpe que fecha, e o que abre a rodada no meio da discussão, vêm com a direita. */
const esquerda = (p: Pessoa, n: number) => p.acao === 'contra' || (p.acao === 'soco' && n > 0 && n % 2 === 0);

/** Punhos no rosto, joelhos moles, balançando no lugar. */
function guarda(m: Mundo, p: Pessoa, o: Pose): void {
  const g = m.t * 9 + p.id; o.rapidez = 20; o.bracoE = { x: -1.85 + Math.sin(g) * 0.12, abre: 0.1 }; o.bracoD = { x: -1.6 - Math.sin(g) * 0.12, abre: 0.25 };
  o.agacha = 0.06 + Math.abs(Math.sin(g * 0.5)) * 0.05; o.inclina = 0.16; o.giro = -0.32; o.lado = Math.sin(g * 0.5) * 0.09; o.pernaE.x -= 0.3; o.pernaD.x += 0.3;
}

/** Da intenção ao contato. O recuo ocupa a primeira parte; no passo em que a simulação conta o contato, o golpe já está esticado. */
function preparar(p: Pessoa, o: Pose, s: number): void {
  const saiu = s >= (p.acao === 'soco' || p.acao === 'empurrao' || p.acao === 'contra' ? 0.3 : 0.62); o.rapidez = saiu ? 66 : 44; o.salto = 0;
  if (saiu) return esticar(p, o);
  switch (p.acao) {
    case 'gancho': o.bracoD = { x: 0.7, abre: 1.5 }; o.bracoE = { x: -1.5, abre: 0.3 }; o.giro = -1.15; o.inclina = -0.12; o.agacha = 0.12; pernas(o, -0.35, 0.45, 0.15); break;
    case 'chute': pernas(o, 0.15, 0.95); bracos(o, -0.4, 1.3); o.inclina = 0.18; o.giro = -0.4; break;
    case 'empurrao': bracos(o, -0.8, 0.25); o.esticaE = o.esticaD = 0.75; o.inclina = -0.12; break;
    case 'cadeirada': erguer(o, 0.55); o.inclina = -0.42; pernas(o, -0.45, 0.3); break;
    case 'pisao': pernas(o, 0.1, -1.5); bracos(o, -0.2, 1.7); o.inclina = -0.15; o.salto = 0.12; break;
    default: o.bracoD = { x: 0.55, abre: 0.55 }; o.esticaD = 0.8; o.bracoE = { x: -1.5, abre: 0.2 }; o.giro = -0.42; o.agacha = p.acao === 'contra' ? 0.16 : 0;
  }
}

/** O instante do contato. */
function esticar(p: Pessoa, o: Pose): void {
  pernas(o, -0.6, 0.5);
  switch (p.acao) {
    case 'gancho': o.bracoD = { x: -1.55, abre: 0.55 }; o.esticaD = 1.45; o.bracoE = { x: 0.5, abre: 0.9 }; o.giro = 0.95; o.inclina = 0.3; break;
    case 'chute': pernas(o, 0.25, -1.55); o.esticaPernas = 1.55; bracos(o, 0.5, 1.35); o.inclina = -0.42; o.giro = 0.35; break;
    case 'empurrao': bracos(o, -1.55, 0.2); o.esticaE = o.esticaD = 1.25; o.inclina = 0.46; break;
    case 'cadeirada': bracos(o, -1.3, 0.35); o.esticaE = o.esticaD = 1.3; o.inclina = 0.5; break;
    case 'pisao': pernas(o, 0.3, -0.25); o.esticaPernas = 1.2; bracos(o, -0.3, 1.4); o.inclina = 0.35; break;
    case 'contra': o.bracoD = { x: -2.25, abre: 0 }; o.esticaD = 1.5; o.bracoE = { x: 0.4, abre: 0.7 }; o.giro = 0.75; o.inclina = 0.12; o.salto = 0.25; break; // de baixo para cima
    default: o.bracoD = { x: -1.62, abre: -0.1 }; o.esticaD = 1.42; o.bracoE = { x: 0.35, abre: 0.7 }; o.giro = 0.62; o.inclina = 0.3;
  }
}

/** Golpe leve recolhe logo; golpe pesado leva o corpo junto e demora a voltar. */
const PESADO = new Set<Pessoa['acao']>(['gancho', 'cadeirada', 'contra', 'chute']);
function concluir(p: Pessoa, o: Pose, t: number): void {
  const pesado = PESADO.has(p.acao), fica = pesado ? 0.34 : 0.13; if (t > fica) { if (p.combo > 0) { o.bracoE = { x: -1.6, abre: 0.2 }; o.bracoD = { x: -1.4, abre: 0.3 }; o.inclina = 0.2; } return; }
  esticar(p, o); o.rapidez = pesado && t > 0.05 ? 18 : 46;
  if (!pesado || t < 0.05) return;
  switch (p.acao) {
    case 'gancho': o.bracoD = { x: -1.1, abre: -0.6 }; o.giro = 1.5; o.inclina = 0.5; o.agacha = 0.1; pernas(o, -0.9, 0.75, 0.1); break;
    case 'cadeirada': bracos(o, -0.75, 0.3); o.inclina = 0.8; o.agacha = 0.1; break;
    case 'chute': pernas(o, 0.2, -1.1); o.esticaPernas = 1.25; o.inclina = -0.2; break;
    case 'contra': o.salto = 0.38; o.bracoD = { x: -2.7, abre: 0.05 }; break;
  }
}
