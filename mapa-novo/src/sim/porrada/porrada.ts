import { consciente } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { continuar } from '../regras/briga.ts';
import type { Pessoa } from '../tipos.ts';
import { cacar, darPorEncerrado, recuar, rondar } from './caca.ts';
import { brandir, depoisDaCadeirada, prefereBater } from './cadeirada.ts';
import { acertar, ehGolpe, emendar, guardarDistancia } from './golpe.ts';
import { contraAtacar, revidar } from './reacao.ts';
import { JEITOS } from './tabela.ts';
import { abrirRoda } from './roda.ts';
import { saltar } from './voadora.ts';
import { pedirSocorro } from './vizinhanca.ts';

/**
 * A briga da versão 6. Assume só os estados que mudam; o que ela não assume segue pelas regras de sempre.
 * Devolve true se já cuidou da pessoa neste passo. Desligada (Ajustes → Briga), nada disto roda e a rodada é a da versão 5.
 */
export function brigar(m: Mundo, p: Pessoa): boolean {
  if (m.espalha && p.estado === 'fugindo') pedirSocorro(m, p);
  if (!m.briga) return false;
  if (abrirRoda(m, p)) return true;
  const alvo = p.alvo >= 0 ? m.pessoas[p.alvo] : null, acabou = p.tEstado >= p.dur;
  if (alvo && p.item < 0) guardarDistancia(p, alvo);
  switch (p.estado) {
    case 'perseguindo': cacar(m, p, alvo!); return true;
    case 'rondando': rondar(m, p, alvo!); return true;
    case 'esquivando': if (acabou) contraAtacar(m, p, alvo); return true;
    case 'saltando': saltar(m, p); return true;
    case 'brandindo': brandir(m, p, alvo); return true;
    case 'mirando': return !!alvo && consciente(alvo) && prefereBater(m, p, alvo);
    case 'preparando':
      if (!ehGolpe(p.acao)) return false;
      if (!alvo || !consciente(alvo)) { continuar(m, p); return true; }
      m.olhar(p, alvo.x, alvo.z); if (acabou) acertar(m, p, alvo);
      return true;
    case 'golpeando':
      if (!acabou) return true;
      if (depoisDaCadeirada(m, p, alvo) || emendar(m, p, alvo)) return true;
      if (alvo && ehGolpe(p.acao) && darPorEncerrado(m, p, alvo)) return true;
      if (alvo && consciente(alvo) && ehGolpe(p.acao) && m.rng.chance(JEITOS[p.temperamento].recua)) { recuar(m, p); return true; }
      return false;
    case 'cambaleando': case 'caido': return p.tEstado >= p.dur && revidar(m, p);
    // Desde a versão 7, quem segura decide primeiro. Antes, quem estava preso podia revidar no mesmo passo e era agarrado de novo, até 9 s sem sair do lugar.
    case 'segurado': return p.tEstado >= p.dur + (m.motoristas ? 0.1 : 0) && revidar(m, p);
    default: return false;
  }
}
