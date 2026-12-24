import { consciente, hostil, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import type { Causa, Estado } from '../tipos.ts';
import { angulo, dist, hyp } from '../util.ts';
import { cairNoChao } from './quedas.ts';
import { levantar } from './corpo.ts';
import { derramar } from './garrafas.ts';
import { ofender } from './motivos.ts';
import { desistir, ESPERANDO_INCIDENTE, mandar } from './rotina.ts';

/** Uma única desavença abre a rodada de um salão. Daí em diante só valem as decisões dos moradores. */
export interface Direcao {
  salao: number;
  tInicio: number;
  etapa: 'espera' | 'a-caminho' | 'feito';
  tipo: Causa;
  a: number; // quem causou
  b: number; // quem se ofendeu
  tEtapa: number;
  tIncidente: number;
  /** Golpes dados por gente deste salão. */
  golpes: number;
  /** Quantas vezes já recomeçou. Só num mapa que pede. */
  vezes?: number;
}

export function novaDirecao(m: Mundo, salao: number): Direcao {
  return { salao, tInicio: m.rng.entre(8, 12), etapa: 'espera', tipo: 'cerveja', a: -1, b: -1, tEtapa: 0, tIncidente: -1, golpes: 0 };
}

/** Escolhe a dupla e o tipo de atrito e põe cada um a caminho. False se ainda não dá. */
function preparar(m: Mundo, d: Direcao): boolean {
  const r = m.rng, daqui = m.pessoas.filter((p) => p.salao === d.salao && vivo(p));
  const tipo = r.peso({ cerveja: 1.1, futebol: 1, sinuca: 0.9, 'puxou-cadeira': 1, conta: 0.8 }) as Causa;
  const sent = daqui.filter((p) => p.estado === 'sentado' && p.papel === 'cliente');
  if (sent.length < 4) return false;
  // Quem se ofende precisa ter algum pavio, senão quase toda rodada morre na largada.
  const briguentos = sent.filter((p) => p.pavio > 0.3);
  const b = r.um(briguentos.length ? briguentos : sent);
  const outros = sent.filter((p) => p.grupo !== b.grupo);
  d.tipo = tipo;
  if (tipo === 'sinuca') {
    const js = daqui.filter((p) => p.papel === 'sinuca' && (p.estado === 'parado' || p.estado === 'andando'));
    if (js.length < 2) return false;
    const [x, y] = js[0].pavio > js[1].pavio ? [js[1], js[0]] : [js[0], js[1]], { sinuca } = m.salao(b);
    d.a = x.id; d.b = y.id;
    mandar(m, x, sinuca[2].x, sinuca[2].z, Math.PI, 'incidente');
    mandar(m, y, sinuca[1].x, sinuca[1].z, -Math.PI / 2, 'incidente');
  } else if (tipo === 'futebol') {
    const a = r.um(outros.filter((p) => dist(p, b) < 5.5).concat(outros[0]));
    d.a = a.id; d.b = b.id;
    m.tGol = m.t;
    m.evento('gol', a.id);
    for (const p of daqui) if (p !== b && (p === a || r.chance(0.35)) && p.gesto === 'nada') { p.gesto = 'vibrar'; p.tGesto = p === a ? 2.6 : 1.6; }
  } else {
    const a = tipo === 'conta' ? daqui.find((p) => p.papel === 'garcom') : r.um(r.chance(0.3) ? daqui.filter((p) => p.papel === 'balcao' || p.papel === 'ambulante') : outros);
    if (!a) return false;
    d.a = a.id; d.b = b.id;
    const c = m.objetos[b.sentadoEm], mesa = m.objetos[c.mesa], n = dist(c, mesa) || 1;
    const x = c.x + ((c.x - mesa.x) / n) * 0.62, z = c.z + ((c.z - mesa.z) / n) * 0.62;
    mandar(m, a, x, z, angulo(c.x - x, c.z - z), 'incidente');
    b.tRotina = 20; // continua sentado até a hora
  }
  d.etapa = 'a-caminho'; d.tEtapa = m.t;
  return true;
}

function acontecer(m: Mundo, d: Direcao): void {
  const a = m.pessoas[d.a], b = m.pessoas[d.b];
  d.etapa = 'feito'; d.tIncidente = m.t;
  if (!consciente(a) || !consciente(b)) return; // no pátio, a briga do vizinho pode ter chegado antes
  if (m.fase !== 'confusao') m.fase = 'incidente';
  a.passoRotina = b.passoRotina = 0;
  a.tRotina = 5; a.olhando = b.id;
  b.raiva = Math.max(b.raiva, 0.55);
  b.disposicao = Math.max(b.disposicao, 0.75);
  m.evento('incidente', a.id, b.id, { causa: d.tipo, x: b.x, z: b.z, credito: a.id });
  if (d.tipo === 'cerveja') derramar(m, b.x + (a.x - b.x) * 0.5, b.z + (a.z - b.z) * 0.5, 0.3, a.id);
  if (d.tipo === 'puxou-cadeira' && b.sentadoEm >= 0) {
    const c = m.objetos[b.sentadoEm];
    levantar(m, b);
    const n = hyp(a.x - c.x, a.z - c.z) || 1;
    c.vx = ((a.x - c.x) / n) * 1.5; c.vz = ((a.z - c.z) / n) * 1.5;
    b.queda = angulo(a.x - b.x, a.z - b.z);
    cairNoChao(m, b, 1.1, a.id);
  }
  ofender(m, b, a.id, d.tipo, 0.55);
}

export function dirigir(m: Mundo): void {
  for (const d of m.direcoes) conduzir(m, d);
  if (m.direcoes.every((d) => d.etapa === 'feito')) encerrar(m);
}

function conduzir(m: Mundo, d: Direcao): void {
  if (d.etapa === 'espera') {
    if (!m.incidentes) d.tInicio = Math.max(d.tInicio, m.t + 2);
    else if (m.t > DESISTE_DE_COMECAR + (d.vezes ? d.tEtapa : 0)) d.etapa = 'feito'; // a confusão dos outros salões esvaziou este
    else if (m.t >= d.tInicio && !preparar(m, d)) d.tInicio = m.t + 1;
    return;
  }
  if (d.etapa !== 'a-caminho') return;
  const a = m.pessoas[d.a], b = m.pessoas[d.b], espera = m.t - d.tEtapa;
  if (d.tipo === 'futebol') { if (espera > 1.5) acontecer(m, d); return; }
  const pronto = a.passoRotina === ESPERANDO_INCIDENTE && (d.tipo !== 'sinuca' || b.passoRotina === ESPERANDO_INCIDENTE);
  if (pronto && d.tipo === 'sinuca' && a.gesto === 'nada' && espera < 90) { a.gesto = 'tacada'; a.tGesto = 1; d.tEtapa = m.t - 100; return; }
  if (pronto && (d.tipo !== 'sinuca' || a.gesto === 'nada')) return acontecer(m, d);
  if (espera <= (d.vezes ? PRESSA : 18) || espera >= 90) return;
  // No quarteirão ninguém puxa cadeira do outro lado do bar: quem não conseguiu chegar desiste, e a desavença fica para outra dupla.
  if (m.planta.bairro && d.tipo !== 'sinuca' && dist(a, b) > LONGE_DEMAIS) { desistir(m, a); b.tRotina = 1; d.etapa = 'espera'; d.tInicio = m.t + 1; return; }
  acontecer(m, d); // não conseguiu chegar perto, a reclamação vem de longe
}

/** Só acontece no pátio, quando não sobra gente sentada para começar outra desavença. */
const DESISTE_DE_COMECAR = 120;
/** Segundos que alguém tem para chegar ao lugar quando a briga já morreu uma vez: quem assiste está esperando. */
const PRESSA = 8;
/** Distância em que ainda dá para reclamar sem ter chegado ao lugar. */
const LONGE_DEMAIS = 2.4;
const EM_ATRITO: ReadonlySet<Estado> = new Set<Estado>(['fugindo', 'reagindo', 'segurado', 'apaziguando']);
const FORA_DE_ACAO: ReadonlySet<Estado> = new Set<Estado>(['desmaiado', 'acordando', 'caido', 'carregado', 'voando']);

/** Num bairro grande, uma briga que morreu com pouca gente não é a rodada: o bar volta à rotina e dali a pouco nasce outra desavença. */
function recomecar(m: Mundo, { envolvidos, vezes }: { envolvidos: number; vezes: number }): boolean {
  const d = m.direcao; if ((d.vezes ?? 0) >= vezes || m.registro.length >= envolvidos || !m.incidentes) return false;
  Object.assign(d, { ...novaDirecao(m, d.salao), tInicio: m.t + m.rng.entre(0.3, 1), tEtapa: m.t, vezes: (d.vezes ?? 0) + 1 }); m.fase = 'rotina'; m.tFim = -1; return true;
}

/** Confusão, calmaria e fim da rodada. */
function encerrar(m: Mundo): void {
  if (m.fase === 'fim') return;
  if (m.pessoas.some((p) => hostil(p) || EM_ATRITO.has(p.estado))) {
    m.tFim = -1;
    if (m.fase === 'calmaria') m.fase = m.tPrimeiroGolpe >= 0 ? 'confusao' : 'incidente';
    return;
  }
  if (m.tFim < 0) m.tFim = m.t;
  if (m.t - m.tFim > 2.5) m.fase = 'calmaria';
  if (m.t - m.tFim > 3 && m.planta.insiste && recomecar(m, m.planta.insiste)) return;
  // Ninguém é julgado com algo ainda no ar: objeto voando, corpo caindo ou gente que vai acordar.
  if (m.t - m.tFim > 6 && !m.pessoas.some((p) => FORA_DE_ACAO.has(p.estado)) && !m.objetos.some((o) => o.estado === 'voando') && !m.perigoAtivo) {
    m.fase = 'fim'; m.evento('fim', -1);
    for (const r of m.rodados) if (r.estado === 'pe') r.autor = -1; // placar fechado: cadeira que ainda anda devagar não é mais embalo de ninguém
  }
}
