import { consciente, hostil, semControle } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import { brigar } from '../porrada/porrada.ts';
import { atirar } from '../tiroteio/tiro.ts';
import type { Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';
import { sofrerAcidente } from './acidentes.ts';
import { agarrar } from './agarrao.ts';
import { continuar, desistir, discutir, perseguir, proximoRancor } from './briga.ts';
import { arremessar, golpear } from './combate.ts';
import { largar, levantar } from './corpo.ts';
import { erguerEscudo } from './defesa.ts';
import { correr } from './fuga.ts';
import { decidir } from './motivos.ts';
import { virarMesa } from './moveis.ts';
import { apaziguar, assistir } from './plateia.ts';
import { acordar, baixarEscudo, retomar } from './retomada.ts';
import { PESO, preparo, recuperar } from './ritmo.ts';
import { andar, arrumar, rotina, voltar } from './rotina.ts';

/** Um passo de decisão: olha o estado da pessoa e chama a regra correspondente. */
export function agir(m: Mundo, p: Pessoa): void {
  if (p.gesto !== 'nada') { p.tGesto -= DT; if (p.tGesto <= 0) p.gesto = 'nada'; }
  if (p.tAbaixar > 0 && m.t >= p.tAbaixar) abaixar(m, p);
  if (p.tDefender > 0 && m.t >= p.tDefender) { if (semControle(p)) p.tDefender = -1; else erguerEscudo(m, p); }
  if (m.motoristas && hostil(p) && m.pessoas[p.alvo].estado === 'embarcado') return desistir(m, p, 'desistiu'); // foi embora de carro
  if (sofrerAcidente(m, p) || brigar(m, p)) return;

  const alvo = p.alvo >= 0 ? m.pessoas[p.alvo] : null, acabou = p.tEstado >= p.dur;
  switch (p.estado) {
    case 'sentado': case 'parado': return rotina(m, p);
    case 'sentando': if (acabou) m.estado(p, 'sentado'); return;
    case 'andando': if (p.papel !== 'bombeiro') andar(m, p); return;
    case 'arrumando': return arrumar(m, p);
    case 'reagindo':
      if (p.ofensa) { const q = m.pessoas[p.ofensa.culpado]; m.olhar(p, q.x, q.z); }
      if (p.sentadoEm >= 0 && p.tEstado > 0.35) levantar(m, p);
      if (acabou) decidir(m, p);
      return;
    case 'discutindo': return discutir(m, p, alvo!);
    case 'perseguindo': return perseguir(m, p, alvo!);
    case 'preparando': return preparar(m, p, alvo!);
    case 'golpeando': if (acabou) continuar(m, p); return;
    case 'virando-mesa': return tombarMesa(m, p);
    case 'buscando': return buscar(m, p, alvo);
    case 'pegando': if (acabou) pegar(m, p); return;
    case 'mirando': return mirar(m, p, alvo);
    case 'agarrando': if (!agarrar(m, p, alvo)) continuar(m, p); return;
    case 'defendendo': if (acabou) baixarEscudo(m, p); return;
    case 'carregado': case 'voando': case 'embarcado': return; // a física decide
    case 'fugindo': return correr(m, p);
    case 'ofegante':
      if (p.olhando >= 0) { const q = m.pessoas[p.olhando]; m.olhar(p, q.x, q.z); }
      if (acabou) voltar(m, p);
      return;
    case 'assistindo': return assistir(m, p);
    case 'apaziguando': return apaziguar(m, p);
    case 'segurado': if (p.tEstado > p.dur + 0.4) retomar(m, p); return;
    case 'cambaleando': case 'abaixado': case 'caido': if (acabou) retomar(m, p); return;
    case 'desmaiado': if (acabou) { m.estado(p, 'acordando', 1.7); m.evento('acordou', p.id); } return;
    case 'acordando': if (acabou) acordar(m, p); return;
    case 'comemorando': if (acabou) proximoRancor(m, p); return;
    case 'morto': return;
  }
}

function abaixar(m: Mundo, p: Pessoa): void {
  p.tAbaixar = -1;
  if (semControle(p) || p.sentadoEm >= 0 || p.estado === 'fugindo') return;
  largar(m, p); m.estado(p, 'abaixado', 0.55); m.evento('abaixou', p.id);
}

function preparar(m: Mundo, p: Pessoa, alvo: Pessoa): void {
  if (!consciente(alvo)) return continuar(m, p);
  m.olhar(p, alvo.x, alvo.z);
  if (p.tEstado < p.dur) return;
  if (p.acao === 'tiro') atirar(m, p, alvo); else golpear(m, p, alvo);
  if (p.estado === 'preparando') { p.tPerseguindo = 0; m.estado(p, 'golpeando', recuperar(m, m.rng.entre(0.5, 0.85))); }
}

function tombarMesa(m: Mundo, p: Pessoa): void {
  const o = m.objetos[p.quer];
  m.olhar(p, o.x, o.z);
  if (p.tEstado < p.dur) return;
  p.quer = -1;
  if (o.estado === 'pe' && dist(o, p) < 1.25 && m.alcanca(p.x, p.z, o.x, o.z)) virarMesa(m, o, o.x - p.x, o.z - p.z, p.id, 3.4);
  if (p.estado === 'virando-mesa') m.estado(p, 'golpeando', 0.5);
}

function buscar(m: Mundo, p: Pessoa, alvo: Pessoa | null): void {
  const o = p.quer >= 0 ? m.objetos[p.quer] : null;
  const perdeu = !o || o.ocupante >= 0 || o.estado === 'mao' || o.estado === 'voando' || o.estado === 'quebrada' || p.tEstado > 2.6;
  if (!alvo || !consciente(alvo) || perdeu) { largar(m, p); return continuar(m, p); }
  const perto = o.tipo === 'garrafa' ? 0.95 : 0.6;
  if ((dist(o, p) < perto && m.alcanca(p.x, p.z, o.x, o.z)) || irPara(m, p, o.x, o.z, 2.3, perto)) { m.olhar(p, o.x, o.z); m.estado(p, 'pegando', preparo(m, 0.32, o.tipo === 'garrafa' ? PESO.garrafa : PESO.cadeira)); }
}

function pegar(m: Mundo, p: Pessoa): void {
  const o = m.objetos[p.quer];
  if (!o || (o.estado !== 'pe' && o.estado !== 'caida') || o.ocupante >= 0) { largar(m, p); return continuar(m, p); }
  o.estado = 'mao'; o.reserva = p.id; o.vx = o.vz = 0;
  if (o.tipo === 'garrafa') o.mesa = -1;
  p.item = o.id; p.quer = -1; m.sujou = true;
  m.evento('pegou', p.id, p.alvo, { obj: o.id, objeto: o.tipo });
  m.estado(p, 'mirando', preparo(m, m.rng.entre(0.7, 1.0), o.tipo === 'garrafa' ? PESO.garrafa : PESO.cadeira));
}

function mirar(m: Mundo, p: Pessoa, alvo: Pessoa | null): void {
  if (!alvo || !consciente(alvo)) { largar(m, p); return continuar(m, p); }
  m.olhar(p, alvo.x, alvo.z);
  if (p.tEstado < p.dur) return;
  if (!m.planta.enxerga(p.x, p.z, alvo.x, alvo.z)) { largar(m, p); return continuar(m, p); } // sumiu atrás da parede
  p.tPerseguindo = 0;
  arremessar(m, p, alvo);
  m.estado(p, 'golpeando', m.rng.entre(0.7, 1.1));
}
