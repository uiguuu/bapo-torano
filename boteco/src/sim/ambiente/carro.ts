import { cosseno, sen } from '../contas.ts';
import { calmo, levado, noAr, vivo } from '../estados.ts';
import { colidirFixos } from '../fisica/fixos.ts';
import type { Mundo } from '../mundo.ts';
import { DT, LADEIRA, TRANSITO as C } from '../parametros.ts';
import type { Limite } from '../planta.ts';
import { empurradaPor } from '../regras/corpo.ts';
import { DEGRAU } from '../relevo.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp } from '../util.ts';
import { fugirDoPerigo } from './botijoes.ts';
import { atropelar, bater, perderControle, rodasDe, sacudir } from './colisao.ts';
import { baterEntreCarros, baterNoRodado, noTeto, tropecarNaGuia } from './desastre.ts';
import { explodir } from './explosao.ts';
import { acender } from '../fogo/chama.ts';
import { conduzir, cuidarDoVolante, darAVolta, limiteDaManobra } from '../volante/conducao.ts';
import { estourarOcupantes } from '../volante/saida.ts';
import { CARROS_A_MAIS, motorista } from '../volante/lugares.ts';
import { escolherFaixa, livre, minhaVez, NA_FRENTE, seguirFaixa, velocidadeSegura, viaDe, viasDe } from './faixa.ts';

/**
 * No quarteirão passa um carro por vez; na ladeira, uma pequena fila. O motorista freia para gente e para o que estiver caído na pista. O resto é consequência:
 * alguém empurrado na frente, uma explosão ao lado ou um corpo no para-brisa podem fazer o carro sair da linha, bater, capotar e pegar fogo.
 */
export interface Carro {
  /** Posição na lista de carros. */
  id: number;
  tipo: 'comum' | 'bombeiros';
  /** Onde o motorista quer parar de vez, em x. */
  parar: number;
  estado: 'fora' | 'andando' | 'desgovernado' | 'parado' | 'queimado';
  x: number; y: number; z: number; px: number; py: number; pz: number;
  dir: number; pdir: number; vx: number; vz: number;
  /** Giro no chão, em radianos por segundo, e quanto já rolou sobre o próprio eixo. */
  giro: number; tomb: number; ptomb: number; vtomb: number;
  /** Soma das batidas, em velocidade ao quadrado. Decide sozinha se pega fogo. */
  dano: number;
  /** Meio da faixa que o motorista escolheu. */
  faixa: number;
  /** Quem começou o acidente, ou -1. */
  autor: number;
  tProximo: number; tSolto: number; tBloqueado: number; tBuzina: number; tBatida: number; tEstoura: number;
  /** Último choque com cada pessoa, para um só atropelamento por passagem. */
  tocou: Record<number, number>;
  /** Último corpo que caiu no teto, por pessoa. */
  noTeto: Record<number, number>;
  /** Explosão que acabou de pegar o carro, resolvida no passo seguinte. */
  abalo: { dx: number; dz: number; f: number; autor: number } | null;
  // Daqui para baixo, só com moradores ao volante. Sem eles, nada disto muda.
  /** Quem está ou guardou cada banco; o primeiro é o do motorista. -1 é vazio. */
  lugares: number[];
  /** Vaga em que está parado e vaga para onde vai, ou -1. */
  vaga: number; destino: number;
  /** Quantas vezes ainda passa pela rua antes de procurar onde parar. */
  voltas: number;
  /** Entrando ou saindo de uma vaga; chegou e está esvaziando; saiu às pressas. */
  manobra: boolean; chegou: boolean; fuga: boolean;
  /** Quando o motorista sentou, ou quando saiu pelo fim da rua. */
  tMotorista: number;
  /** Quanto do dano os ocupantes já sentiram, e se já estava rolando no passo anterior. */
  danoVisto: number; rolou: boolean;
}

const novoCarro = (m: Mundo, pista: number, id: number): Carro => ({ id, tipo: 'comum', parar: Infinity, estado: 'fora', x: -99, y: 0, z: pista, px: -99, py: 0, pz: pista, dir: Math.PI / 2, pdir: Math.PI / 2, vx: 0, vz: 0, giro: 0, tomb: 0, ptomb: 0, vtomb: 0, dano: 0, faixa: pista, autor: -1, tProximo: m.rng.entre(5, 14), tSolto: -1, tBloqueado: 0, tBuzina: -9, tBatida: -9, tEstoura: Infinity, tocou: {}, noTeto: {}, abalo: null, lugares: [-1, -1, -1, -1], vaga: -1, destino: -1, voltas: 0, manobra: false, chegou: false, fuga: false, tMotorista: -9, danoVisto: 0, rolou: false });

export const novosCarros = (m: Mundo): Carro[] => viasDe(m).flatMap((v) => Array.from({ length: v.carros + (m.motoristas ? CARROS_A_MAIS : 0) }, () => v.pista)).map((pista, i) => novoCarro(m, pista, i));

const FAISCA = { dano: 0.4, chance: 0.6 } as const;
/** De onde sai a mangueira, em metros atrás do meio do carro. */
export const VIATURA = { tomada: 1.1 } as const;
/** A viatura entra na fila como todo mundo e para em `parar`, na avenida mais perto de z. Devolve a posição dela na lista, ou -1 numa rua sem trânsito. */
export function chamarViatura(m: Mundo, parar: number, z: number): number {
  if (!m.carros.length) return -1;
  const { pista } = viasDe(m).reduce((a, b) => (Math.abs(b.pista - z) < Math.abs(a.pista - z) ? b : a));
  m.carros.push({ ...novoCarro(m, pista, m.carros.length), tipo: 'bombeiros', parar, tProximo: m.t });
  return m.carros.length - 1;
}

/** Um carro parado fecha caminho para quem anda; em movimento, quem anda é que conta com o freio. */
export const bloqueioDe = (c: Carro): Limite[] => (c.estado === 'fora' || hyp(c.vx, c.vz) > 0.5 ? [] : rodasDe(c).map((r) => ({ x0: r.x - 0.55, x1: r.x + 0.55, z0: r.z - 0.55, z1: r.z + 0.55 })));
export const carroPerigoso = (c: Carro) => c.estado === 'desgovernado' || (c.estado === 'parado' && c.tEstoura < Infinity);

export function cuidarDosCarros(m: Mundo): void {
  for (const c of m.carros) cuidarDoCarro(m, c);
  if (m.carros.length > 1) baterEntreCarros(m);
}

function cuidarDoCarro(m: Mundo, c: Carro): void {
  c.px = c.x; c.py = c.y; c.pz = c.z; c.pdir = c.dir; c.ptomb = c.tomb;
  const antes = c.estado, guiado = m.motoristas && c.tipo === 'comum';
  if (c.estado === 'fora') { if ((guiado ? !!motorista(m, c) : m.fase !== 'fim') && m.t >= c.tProximo) entrar(m, c); if (guiado) cuidarDoVolante(m, c, antes); return; }
  if (c.abalo) { const a = c.abalo; c.abalo = null; sacudir(m, c, a.dx, a.dz, a.f, a.autor); }
  if (guiado && c.estado === 'andando') { if (motorista(m, c)) conduzir(m, c); else perderControle(m, c, c.autor, 0.8, 0, 0, 0.6); } // sem ninguém ao volante, segue no embalo
  if (c.estado === 'andando') dirigir(m, c);
  else if (c.estado === 'desgovernado') derrapar(m, c);
  else if (c.estado === 'parado' && c.tEstoura < Infinity) queimar(m, c);
  c.y = m.chao(c.x, c.z);
  encostar(m, c);
  if (guiado) cuidarDoVolante(m, c, antes);
}

function entrar(m: Mundo, c: Carro): void {
  const x = m.planta.limite.x0 - C.margem, via = viaDe(m, c), { velocidade } = via, y = m.chao(x, via.pista);
  const cheia = (z: number) => m.carros.some((o) => o !== c && o.estado !== 'fora' && o.x < x + ENTRADA && (!m.motoristas || Math.abs(o.z - z) < 1.75)), pista = cheia(via.pista) && m.motoristas && via.contorno !== undefined ? via.contorno : via.pista;
  if (cheia(pista)) { c.tProximo = m.t + 1; return; } // a rua está parada até aqui
  Object.assign(c, { estado: 'andando', x, px: x, y, py: y, z: pista, pz: pista, faixa: pista, dano: 0, tEstoura: Infinity, tomb: 0, ptomb: 0, vtomb: 0, giro: 0, dir: Math.PI / 2, pdir: Math.PI / 2, vx: velocidade, vz: 0, tBloqueado: 0, autor: -1, tocou: {}, noTeto: {} });
}

/** Na briga que anda pelo bairro, até quem corre freia na guia se o carro já não consegue parar. Empurrado, vai do mesmo jeito. */
const NA_CORRERIA: ReadonlySet<Pessoa['estado']> = new Set<Pessoa['estado']>(['fugindo', 'perseguindo']);
/** Folga na entrada do mapa para o próximo carro da fila. */
const ENTRADA = 9;
function dirigir(m: Mundo, c: Carro): void {
  const l = escolherFaixa(m, c, livre(m, c)), { d, quem } = l, { intervalo } = viaDe(m, c), pista = c.faixa, quer = Math.min(velocidadeSegura(m, c, l), limiteDaManobra(c)), antes = c.vx;
  c.vx = quer < c.vx ? Math.max(quer, c.vx - C.freio * DT) : Math.min(quer, c.vx + C.arranque * DT);
  c.x += c.vx * DT; seguirFaixa(m, c);
  if (c.x > c.parar - 0.4 && c.vx < 0.6) { c.estado = 'parado'; c.vx = c.vz = 0; return; }
  // Alguém surgiu na frente e não dá mais para parar: o motorista joga o volante para o outro lado.
  if (m.fase === 'confusao' && quem && c.vx > C.desvia && d < (c.vx * c.vx) / (2 * C.freio) - 0.5) { perderControle(m, c, empurradaPor(m, quem), 0.8, 0, -Math.sign(quem.z - c.z) || 1, 1.3); return; }
  if (antes > 3 && antes - c.vx > C.freio * DT * 0.9 && m.t - c.tBuzina > 5) { c.tBuzina = m.t; m.evento('freou', -1, -1, { x: c.x, y: c.y + 0.3, z: c.z, forca: antes }); }
  if (c.vx < 3) { c.tBloqueado += DT; if (c.vx < 0.2 && d < 2 && c.tBloqueado > 2.5 && m.t - c.tBuzina > 6) { c.tBuzina = m.t; m.evento('buzinou', -1, -1, { x: c.x, y: c.y + 1, z: c.z }); } } else c.tBloqueado = 0;
  if (c.x > m.planta.limite.x1 + C.margem) { c.estado = 'fora'; c.x = c.px = -99; if (m.motoristas && c.tipo === 'comum') darAVolta(m, c); else c.tProximo = m.t + m.rng.entre(...intervalo); return; }
  // Quem passeia espera na beirada quando o carro não consegue mais parar.
  const naFila = m.carros.length > 1 && c.vx < 0.5 && !quem && !l.movel && d < 2; // preso atrás de outro carro, deixa passar
  const parar = naFila ? -99 : minhaVez(c) ? 5 : c.vx < 0.5 ? -99 : (c.vx * c.vx) / (2 * C.freio * 0.8) + 0.8;
  for (const p of m.pessoas) {
    const dx = p.x - c.x - C.frente, dz = p.z - pista, longe = Math.abs(dz);
    if (((p.estado === 'andando' && calmo(p)) || (m.espalha && NA_CORRERIA.has(p.estado))) && dx > -3 && dx < parar && longe > NA_FRENTE && longe < NA_FRENTE + 0.7 && dz * p.vz < 0) { p.vx = p.vz = 0; p.x = p.px; p.y = p.py; p.z = p.pz; p.tPreso = 0; }
    // Parado de bobeira no meio da pista: com o carro esperando, trata de sair.
    else if (p.estado === 'parado' && c.vx < 0.5 && dx > -1 && dx < 3 && longe < C.raio + 0.7) p.tRotina = Math.min(p.tRotina, 0.4);
  }
}

/** Sem controle: segue pelo impulso, gira, rola se bater forte e só para quando a energia acaba. */
function derrapar(m: Mundo, c: Carro): void {
  const t = m.t - c.tSolto, fx = sen(c.dir), fz = cosseno(c.dir), rolando = c.vtomb !== 0;
  const aoLongo = c.vx * fx + c.vz * fz, lx = c.vx - fx * aoLongo, lz = c.vz - fz * aoLongo, freio = (rolando ? 3 : t < C.susto ? 1.2 : C.freio * 0.6) * DT;
  const k = Math.max(0, 1 - (rolando ? 1 : 3.2) * DT), v = Math.max(0, Math.abs(aoLongo) - freio) * Math.sign(aoLongo);
  c.vx = fx * v + lx * k; c.vz = fz * v + lz * k; c.giro *= Math.max(0, 1 - 1.1 * DT);
  if (m.planta.relevo) { const s = m.planta.relevo.inclinacao(c.x, c.z); c.vx -= s.x * LADEIRA.carro * DT; c.vz -= s.z * LADEIRA.carro * DT; tropecarNaGuia(m, c, c.vx * fz - c.vz * fx); }
  c.dir += c.giro * DT; c.x += c.vx * DT; c.z += c.vz * DT;
  bater(m, c);
  const resta = hyp(c.vx, c.vz);
  if (rolando) { // rola enquanto tem velocidade e termina apoiado em um dos lados
    const quarto = Math.PI / 2, apoio = (c.vtomb > 0 ? Math.ceil(c.tomb / quarto) : Math.floor(c.tomb / quarto)) * quarto;
    if (resta > 1) c.tomb += c.vtomb * DT;
    else if (Math.abs(apoio - c.tomb) > 0.03) c.tomb += Math.max(1.6, Math.abs(c.vtomb) * 0.6) * DT * Math.sign(c.vtomb);
    else { c.tomb = apoio; c.vtomb = 0; }
  }
  if (resta > 0.25 || c.vtomb !== 0 || t < 0.5) return;
  c.estado = 'parado'; c.vx = c.vz = c.giro = 0;
  if (c.dano >= C.danoQueQueima) { c.tEstoura = m.t + m.rng.entre(...C.pavio); m.evento('vazou', c.autor, -1, { x: c.x, y: c.y + 1, z: c.z, forca: 4, credito: c.autor, carro: true }); }
  else if (c.dano >= C.danoQueQueima * FAISCA.dano && m.planta.relevo && m.rng.chance(FAISCA.chance)) acender(m, c.x, c.z, c.autor); // batida feia sem explosão: só pega fogo no motor
}

function queimar(m: Mundo, c: Carro): void {
  if (m.t >= c.tEstoura) { c.estado = 'queimado'; c.tEstoura = Infinity; if (m.motoristas) estourarOcupantes(m, c); explodir(m, c.x, c.z, c.autor, C.explosao, 'carro'); return; }
  if (m.tick % 15 !== 0) return;
  for (const p of m.pessoas) if (vivo(p) && !noAr(p) && (calmo(p) || p.estado === 'discutindo') && dist(p, c) < C.explosao + 1 && m.planta.enxerga(p.x, p.z, c.x, c.z) && m.rng.chance(C.fuga * DT * 15)) fugirDoPerigo(m, p, c);
}

/** Ninguém ocupa o mesmo lugar que o carro. Devagar, ele só empurra; depressa, atropela. */
function encostar(m: Mundo, c: Carro): void {
  const rodas = rodasDe(c);
  for (const p of m.pessoas) {
    if (Math.abs(p.x - c.x) > 3 || Math.abs(p.z - c.z) > 3 || noTeto(m, c, p, rodas)) continue;
    if (levado(p) || p.y - c.y > C.altura || Math.abs(p.x - c.x) > 2.6 || Math.abs(p.z - c.z) > 2.6) continue;
    for (const r of rodas) empurraPara(m, c, p, r.x, r.z, r.raio + p.raio);
  }
  for (const q of m.rodados) for (const r of rodas) baterNoRodado(m, c, q, r.x, r.z, r.raio + 0.34);
  for (const o of m.objetos) {
    if (o.tipo === 'garrafa' || o.estado === 'mao' || o.estado === 'quebrada' || o.ocupante >= 0 || o.y - c.y > C.altura || Math.abs(o.x - c.x) > 2.6 || Math.abs(o.z - c.z) > 2.6) continue;
    for (const r of rodas) {
      const dx = o.x - r.x, dz = o.z - r.z, d = hyp(dx, dz) || 0.001, rr = r.raio + o.raio; if (d >= rr) continue;
      const nx = dx / d, nz = dz / d, k = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz, voando = o.estado === 'voando', chegou = hyp(o.vx, o.vz);
      o.x += nx * (rr - d); o.z += nz * (rr - d);
      if (k > 0) { o.vx += nx * k * 1.15; o.vz += nz * k * 1.15; }
      if (voando && o.ativo && chegou > C.vidroDoCarro && c.estado === 'andando' && c.vx > 3) perderControle(m, c, o.autor, r.d, nx, nz, 1);
      if (voando) o.ativo = false;
      colidirFixos(m.planta, o);
    }
  }
}

function empurraPara(m: Mundo, c: Carro, p: Pessoa, x: number, z: number, rr: number): void {
  const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz) || 0.001; if (d >= rr) return;
  const nx = dx / d, nz = dz / d, contra = c.vx * nx + c.vz * nz, chegando = -(p.kx * nx + p.kz * nz);
  // Um corpo arremessado contra o carro balança o motorista.
  if (noAr(p) && chegando > C.corpoNoCarro && c.estado === 'andando' && c.vx > 2) perderControle(m, c, empurradaPor(m, p), 0.8, -nx, -nz, 1.2);
  const ax = p.x, az = p.z;
  if (contra > C.atropela && (m.fase === 'confusao' || m.fase === 'calmaria') && !(m.t - (c.tocou[p.id] ?? -9) < 1.5)) { c.tocou[p.id] = m.t; atropelar(m, c, p, nx, nz, contra); }
  else if (chegando > 0) { p.kx += nx * chegando * 1.2; p.kz += nz * chegando * 1.2; }
  p.x += nx * (rr - d); p.z += nz * (rr - d);
  colidirFixos(m.planta, p, p.y);
  if (!m.alcanca(ax, az, p.x, p.z)) { p.x = ax; p.z = az; }
  if (m.planta.relevo && !noAr(p) && p.vy === 0) { const h = m.chao(p.x, p.z); if (Math.abs(h - p.y) < DEGRAU) p.y = h; }
}
