import { cosseno, sen } from '../contas.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { BAIRRO, DT } from '../parametros.ts';
import { MESAS_POR_SALAO } from '../planta.ts';
import { pegarRodas, rodasParaBuscar } from '../rodas/posse.ts';
import { aindaEspera, carroParaPassear, embarcar } from '../volante/embarque.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { angulo, dist, hyp, lim, type Ponto } from '../util.ts';
import { largar, levantar } from './corpo.ts';
import { clienteVaiEmbora, postoDaEquipe, proximoDestino, querSair } from './passeio.ts';

/** A vida normal do boteco: sentar, beber, atender, jogar sinuca e arrumar a bagunça. */

/** Procura o caminho de volta pra rotina: arrumar a mesa, sentar ou encostar no balcão. */
export function voltar(m: Mundo, p: Pessoa): void {
  p.alvo = -1; p.olhando = -1; p.parada = -1; p.gesto = 'nada'; p.tRotina = m.rng.entre(1, 4); p.tRota = 0; p.emperros = 0;
  largar(m, p);
  if (p.sentadoEm >= 0) { m.estado(p, 'sentado'); return; }
  if (p.papel !== 'cliente') { p.aoChegar = 'ficar'; m.estado(p, 'parado'); return; }
  const c = acharLugar(m, p);
  if (c) { p.quer = -1; p.cadeira = c.id; p.destX = c.x; p.destZ = c.z; p.aoChegar = 'sentar'; }
  else { const b = m.rng.um(m.salao(p).balcao); p.destX = b.x + m.rng.entre(-0.3, 0.3); p.destZ = b.z + 0.1; p.destDir = Math.PI; p.aoChegar = 'ficar'; }
  m.estado(p, 'andando');
}

function acharLugar(m: Mundo, p: Pessoa): Objeto | null {
  let melhor: Objeto | null = null, nota = 1e9;
  const daqui = m.planta.bairro ? m.salao(p).mesas.length : Infinity; // cliente do bar não vai sentar na padaria
  for (const c of m.objetos) {
    if (c.mesa >= daqui) continue;
    if (c.tipo !== 'cadeira' || (c.estado !== 'pe' && c.estado !== 'caida') || c.ocupante >= 0 || (c.reserva >= 0 && c.reserva !== p.id)) continue;
    const n = dist(c, p) + (c.mesa === p.mesa ? -4 : 0) + (c.estado === 'caida' ? 1.5 : 0) + (m.objetos[c.mesa].estado !== 'pe' ? 1 : 0);
    if (n >= nota) continue;
    if (m.pessoas.some((q) => q !== p && q.cadeira === c.id && q.estado === 'andando' && q.aoChegar === 'sentar')) continue;
    nota = n; melhor = c;
  }
  return melhor;
}

function sentar(m: Mundo, p: Pessoa, c: Objeto): void {
  c.estado = 'pe'; c.autor = -1; c.ocupante = p.id; c.vx = c.vz = 0; c.reserva = -1;
  // Puxa a cadeira de volta pra perto da mesa, se ela ainda estiver por ali.
  const mesa = m.objetos[c.mesa];
  if (hyp(c.x - c.x0, c.z - c.z0) < 0.9 && mesa.estado === 'pe' && hyp(mesa.x - mesa.x0, mesa.z - mesa.z0) < 0.4) { c.x = c.x0; c.z = c.z0; c.rot = c.rot0; }
  p.sentadoEm = c.id; p.cadeira = c.id; p.mesa = c.mesa; p.dirAlvo = c.rot;
  m.estado(p, 'sentando', 0.4);
}

const velocidade = (p: Pessoa) => (p.papel === 'garcom' ? 1.45 : p.papel === 'morador' ? 1 + p.agilidade * 0.45 : 1.2);

export function andar(m: Mundo, p: Pessoa): void {
  const senta = p.aoChegar === 'sentar', c = senta ? m.objetos[p.cadeira] : null;
  if (c) {
    if (c.ocupante >= 0 || c.estado === 'mao' || c.estado === 'voando' || c.estado === 'quebrada') return voltar(m, p);
    p.destX = c.x; p.destZ = c.z;
  }
  if (m.planta.bairro && p.emperros >= BAIRRO.desiste && p.aoChegar !== 'incidente') return desistir(m, p);
  if (p.aoChegar === 'carro' && !aindaEspera(m, p)) return desistir(m, p); // saiu sem ele, ou pegou fogo
  const chegou = irPara(m, p, p.destX, p.destZ, velocidade(p), senta ? 0.62 : p.aoChegar === 'arrumar' || p.aoChegar === 'rodas' ? 0.95 : 0.25);
  if (!chegou && p.tEstado < (m.planta.bairro ? BAIRRO.paciencia : 16)) return;
  if (!chegou) { if (m.planta.bairro) return desistir(m, p); p.aoChegar = 'ficar'; m.estado(p, 'parado'); p.tRotina = 1; return; }
  if (c) {
    if (c.estado === 'caida') { p.quer = c.id; m.olhar(p, c.x, c.z); m.estado(p, 'arrumando', 0.6); return; }
    return sentar(m, p, c);
  }
  if (p.aoChegar === 'arrumar') {
    const o = m.objetos[p.quer];
    if (!o || o.estado !== 'caida') return voltar(m, p);
    m.olhar(p, o.x, o.z); m.estado(p, 'arrumando', o.tipo === 'mesa' ? 1.3 : 0.6); return;
  }
  if (p.aoChegar === 'rodas') { pegarRodas(m, p); p.passoRotina = 50; p.tRotina = 0.8; m.estado(p, 'parado'); return; }
  if (p.aoChegar === 'carro') { if (!embarcar(m, p)) desistir(m, p); return; }
  p.dirAlvo = p.destDir;
  if (p.aoChegar === 'incidente') p.passoRotina = ESPERANDO_INCIDENTE;
  m.estado(p, 'parado');
}

/** O lugar está cheio ou a passagem fechou: fica por aqui um instante e pensa em outra coisa. */
export function desistir(m: Mundo, p: Pessoa): void {
  largar(m, p); p.emperros = 0; p.parada = -1; p.destX = p.x; p.destZ = p.z; p.aoChegar = 'ficar';
  if (p.papel === 'morador') p.passoRotina = 50;
  m.estado(p, 'parado'); p.tRotina = m.rng.entre(0.6, 2);
}

/** Terminou de levantar um móvel. */
export function arrumar(m: Mundo, p: Pessoa): void {
  if (p.tEstado < p.dur) return;
  const o = p.quer >= 0 ? m.objetos[p.quer] : null;
  p.quer = -1; if (o?.reserva === p.id) o.reserva = -1; // nem sempre sobrou o que arrumar: outro pode ter levantado antes
  if (o && o.estado === 'caida') { o.estado = 'pe'; o.autor = -1; o.vx = o.vz = 0; o.reserva = -1; m.evento('arrumou', p.id, -1, { obj: o.id, objeto: o.tipo }); }
  if (o?.tipo === 'cadeira' && p.aoChegar === 'sentar' && o.estado === 'pe' && o.ocupante < 0) return sentar(m, p, o);
  voltar(m, p);
}

/** passoRotina de quem já está no lugar combinado para a desavença inicial. */
export const ESPERANDO_INCIDENTE = 99;

export function mandar(m: Mundo, p: Pessoa, x: number, z: number, dir: number, aoChegar: Pessoa['aoChegar']): void {
  levantar(m, p);
  const l = m.planta.limite;
  p.destX = lim(x, l.x0 + 0.4, l.x1 - 0.4); p.destZ = z; p.destDir = dir; p.aoChegar = aoChegar; p.tRota = 0; p.emperros = 0;
  m.estado(p, 'andando');
}

export function rotina(m: Mundo, p: Pessoa): void {
  if (p.passoRotina === ESPERANDO_INCIDENTE || p.papel === 'bombeiro') return; // o serviço dos bombeiros está em fogo/
  if (p.olhando >= 0) {
    const q = m.pessoas[p.olhando];
    if (m.semViolenciaHa(p) > 3 && m.fase !== 'incidente') p.olhando = -1;
    else if (p.sentadoEm < 0) m.olhar(p, q.x, q.z);
  }
  p.tRotina -= DT;
  if (p.tRotina > 0) return;
  const calma = m.semViolenciaHa(p) > 4;
  p.tRotina = m.rng.entre(2.2, 6);
  if (m.sujou && calma && procurarBagunca(m, p)) return;
  const rodado = rodasParaBuscar(m, p); if (rodado) { mandar(m, p, rodado.x, rodado.z, rodado.dir, 'rodas'); p.rodas.quer = rodado.id; p.parada = -1; return; }
  const porta = m.motoristas ? carroParaPassear(m, p) : null; if (porta) { mandar(m, p, porta.x, porta.z, 0, 'carro'); p.parada = -1; return; }
  switch (p.papel) {
    case 'cliente': return comoCliente(m, p, calma);
    case 'balcao': return noBalcao(m, p, calma);
    case 'sinuca': return naSinuca(m, p);
    case 'garcom': return comoGarcom(m, p);
    case 'dono': return comoDono(m, p); case 'ambulante': return comoAmbulante(m, p);
    case 'morador': return comoMorador(m, p);
    case 'atendente': return comoAtendente(m, p);
  }
}

/** Depois da confusão, alguém precisa levantar as mesas. */
function procurarBagunca(m: Mundo, p: Pessoa): boolean {
  if (p.sentadoEm >= 0 || !(p.papel === 'garcom' || p.papel === 'dono' || m.rng.chance(0.35))) return false;
  let alvo: Objeto | null = null, md = 1e9;
  for (const o of m.objetos) {
    if ((o.tipo !== 'mesa' && o.tipo !== 'cadeira') || o.estado !== 'caida' || (o.reserva >= 0 && o.reserva !== p.id)) continue;
    if (m.planta.bairro && m.planta.bairro.regiaoEm(o.x, o.z) !== p.regiao) continue; // cada um arruma onde está
    const d = dist(o, p) - (o.tipo === 'mesa' ? 3 : 0);
    if (d < md) { md = d; alvo = o; }
  }
  if (alvo) { p.quer = alvo.id; alvo.reserva = p.id; mandar(m, p, alvo.x, alvo.z, 0, 'arrumar'); return true; }
  if (p.papel === 'dono' && !m.planta.bairro) m.sujou = false;
  return false;
}

function gesto(p: Pessoa, g: Pessoa['gesto'], t: number): void { p.gesto = g; p.tGesto = t; }
const passear = (m: Mundo, p: Pessoa, pontos: Ponto[], dir: number) => { const b = m.rng.um(pontos); mandar(m, p, b.x, b.z, dir, 'ficar'); };

function comoCliente(m: Mundo, p: Pessoa, calma: boolean): void {
  const r = m.rng;
  if (calma && clienteVaiEmbora(m, p)) return;
  if (p.sentadoEm < 0) {
    if (r.chance(0.7)) return voltar(m, p);
    return gesto(p, r.chance(0.5) ? 'beber' : 'falar', 1.4);
  }
  const passeando = m.pessoas.reduce((s, q) => s + (q.salao === p.salao && q.papel === 'cliente' && q.sentadoEm < 0 ? 1 : 0), 0);
  if (calma && passeando < 3 && r.chance(0.1)) {
    const b = r.um(m.salao(p).balcao);
    if (r.chance(0.65)) return mandar(m, p, b.x, b.z, Math.PI, 'ficar');
    const v = m.salao(p).voltas[r.chance(0.5) ? 0 : 1];
    return mandar(m, p, v.x, v.z, v.dir, 'ficar');
  }
  gesto(p, r.peso({ beber: 0.4, falar: 0.42, rir: 0.18 }), 1.5);
}

function noBalcao(m: Mundo, p: Pessoa, calma: boolean): void {
  const { balcao } = m.salao(p);
  if ((m.rng.chance(0.25) && calma) || Math.abs(p.z - balcao[0].z) > 0.6) return passear(m, p, balcao, Math.PI);
  gesto(p, m.rng.chance(0.6) ? 'beber' : 'falar', 1.5);
}

function naSinuca(m: Mundo, p: Pessoa): void {
  const { mesaSinuca: mesa, sinuca } = m.salao(p);
  if (dist(p, mesa) >= 2.6 || m.rng.chance(0.55)) { const s = m.rng.um(sinuca); return mandar(m, p, s.x, s.z, angulo(mesa.x - s.x, mesa.z - s.z), 'ficar'); }
  m.olhar(p, mesa.x, mesa.z);
  p.tRotina = 2;
  gesto(p, m.rng.chance(0.6) ? 'tacada' : 'falar', 1.2);
}

function comoGarcom(m: Mundo, p: Pessoa): void {
  const { balcao } = m.salao(p);
  p.passoRotina = (p.passoRotina + 1) % 4;
  if (p.passoRotina % 2 === 1) {
    const mesa = m.objetos[p.salao * MESAS_POR_SALAO + m.rng.int(MESAS_POR_SALAO)];
    const a = m.rng.um([0, 1, 2, 3]) * (Math.PI / 2);
    return mandar(m, p, mesa.x + sen(a) * 1.05, mesa.z + cosseno(a) * 1.05, a + Math.PI, 'ficar');
  }
  if (p.z > balcao[0].z + 0.72) {
    gesto(p, 'servir', 1.2); p.tRotina = 1.4;
    if (p.passoRotina === 0) mandar(m, p, balcao[5].x, balcao[5].z, Math.PI, 'ficar');
    return;
  }
  p.tRotina = 0.8;
}

function comoDono(m: Mundo, p: Pessoa): void {
  const { dono } = m.salao(p);
  if (p.z > dono[0].z + 0.45 || m.rng.chance(0.5)) return passear(m, p, dono, 0);
  p.dirAlvo = 0;
  gesto(p, 'limpar', 1.8);
}

function comoAmbulante(m: Mundo, p: Pessoa): void {
  if (m.rng.chance(0.65)) { const b = m.rng.um(m.salao(p).passeio); return mandar(m, p, b.x, b.z, m.rng.entre(-2.5, 2.5), 'ficar'); }
  gesto(p, 'falar', 1.4);
}

/** Vizinho de passagem: fica um pouco e segue para outro canto do quarteirão. */
function comoMorador(m: Mundo, p: Pessoa): void {
  const b = m.planta.bairro!, d = querSair(m, p) ? proximoDestino(m, p, b) : null;
  if (!d) return gesto(p, m.rng.um(p.parada >= 0 ? b.paradas[p.parada].gestos : (['beber', 'falar', 'rir'] as const)), 1.5);
  if (!('cadeira' in d)) return mandar(m, p, d.x, d.z, d.dir, 'ficar');
  mandar(m, p, d.cadeira.x, d.cadeira.z, 0, 'sentar'); p.cadeira = d.cadeira.id;
}

function comoAtendente(m: Mundo, p: Pessoa): void {
  if (m.rng.chance(0.45) || hyp(p.x - p.destX, p.z - p.destZ) > 0.6) { const q = postoDaEquipe(m, p, m.planta.bairro!); return mandar(m, p, q.x, q.z, q.dir, 'ficar'); }
  gesto(p, m.rng.um(['servir', 'limpar', 'falar'] as const), 1.6);
}
