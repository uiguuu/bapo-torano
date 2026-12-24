import { cosseno, sen } from '../contas.ts';
import { alturaCorpo, deitado, noAr, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { BRIGA, CORPO, FISICA } from '../parametros.ts';
import type { CausaDano, Objeto, Pessoa } from '../tipos.ts';
import { angulo, difAng, dist, hyp, lim } from '../util.ts';
import { creditar } from './bagunca.ts';
import { machucar } from './ferimentos.ts';
import { sentirPancada } from './quedas.ts';
import { arrancarDaCadeira, empurrar, largar } from './corpo.ts';
import { aparar, armarDefesa, estaProtegido } from './defesa.ts';
import { quebrar } from './garrafas.ts';
import { ofender } from './motivos.ts';
import { cansar } from './ritmo.ts';
import { testemunhar } from './testemunhas.ts';

/** Golpes, arremessos e o que eles fazem com quem recebe. */

export function violencia(m: Mundo, x: number, z: number, autor: number, vitima: number): void {
  if (m.fase === 'fim' && m.planta.relevo) return; // carro que ainda bate num carro quebrado não reabre a rodada
  m.tViolencia = m.t; m.anotarViolencia(x, z);
  if (m.fase !== 'confusao') { m.fase = 'confusao'; m.tFim = -1; }
  testemunhar(m, x, z, autor, vitima);
}

/**
 * Dano e força chegam no ritmo de base; o ajuste de força entra aqui.
 * autor é quem provocou de verdade e leva o crédito. culpado é de quem a vítima fica com raiva, que pode se enganar.
 */
export function ferir(m: Mundo, v: Pessoa, autor: number, dano: number, dx: number, dz: number, forca: number, causa: Exclude<CausaDano, 'parede' | 'tropeco' | 'escorregao' | 'escada' | 'fogo'>, gravidade: number, culpado = autor): void {
  dano *= m.ajustes.forca; forca *= m.ajustes.forca;
  violencia(m, v.x, v.z, autor, v.id);
  arrancarDaCadeira(m, v, dx, dz, forca, autor);
  empurrar(m, v, dx, dz, forca, autor);
  largar(m, v);
  cansar(m, v, 0.06);
  if (machucar(m, v, dano, causa, autor)) sentirPancada(m, v, dano, forca, autor);
  if (culpado >= 0) ofender(m, v, culpado, causa, gravidade);
}

/** Golpe corpo a corpo. Pode errar e pode pegar outra pessoa que estava na frente. */
export function golpear(m: Mundo, p: Pessoa, alvo: Pessoa): void {
  const r = m.rng, fx = sen(p.dir), fz = cosseno(p.dir), empurrao = p.acao === 'empurrao';
  const v = quemEstaNaFrente(m, p, alvo, fx, fz);
  p.folego = Math.max(0, p.folego - 7);
  cansar(m, p, 0.05);
  p.vx += fx * 1.4; p.vz += fz * 1.4; // o corpo vai junto com o braço
  if (!v || (v === alvo && !semControle(alvo) && r.chance(0.07 + alvo.agilidade * 0.16))) {
    m.contagem.errados++;
    m.evento('errou', p.id, alvo.id);
    violencia(m, p.x, p.z, p.id, alvo.id);
    return;
  }
  m.direcaoDe(p).golpes++;
  if (estaProtegido(m, v, p)) return aparar(m, v, p);
  m.contagem.golpes++;
  const forte = !empurrao && r.chance(0.18 + p.forca * 0.15);
  const dano = empurrao ? 4 : (11 + p.forca * 11) * (forte ? 1.45 : 1) * r.entre(0.85, 1.15);
  const forca = empurrao ? 5.4 + p.forca * 1.4 : (3.1 + p.forca * 1.7) * (forte ? 1.5 : 1);
  const causa = empurrao ? 'empurrao' : 'golpe';
  m.evento('golpe', p.id, v.id, { c: alvo.id, x: v.x - fx * 0.3, y: v.y + (alturaCorpo(v) - v.y) * 0.65, z: v.z - fz * 0.3, forca: empurrao ? 0.4 : forte ? 1 : 0.7, causa, credito: p.id });
  m.envolver(p.id, 'deu', v.id, p.causa);
  m.envolver(v.id, 'recebeu', p.id, causa);
  ferir(m, v, p.id, dano, fx, fz, forca, causa, v === alvo ? 0.5 : 0.62);
}

export function quemEstaNaFrente(m: Mundo, p: Pessoa, alvo: Pessoa, fx: number, fz: number, alcance: number = BRIGA.alcance): Pessoa | null {
  let melhor: Pessoa | null = null, md = 9;
  for (const q of m.pessoas) {
    if (q === p || deitado(q) || noAr(q)) continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz);
    if (d > alcance + (q === alvo ? 0.06 : -0.12) || (dx * fx + dz * fz) / (d || 1) < 0.62 || !m.alcanca(p.x, p.z, q.x, q.z)) continue;
    const peso = q === alvo ? d - 0.25 : d;
    if (peso < md) { md = peso; melhor = q; }
  }
  return melhor;
}

export function arremessar(m: Mundo, p: Pessoa, alvo: Pessoa): void {
  const o = m.objetos[p.item], r = m.rng, g = FISICA.gravidade * m.ajustes.gravidade, garrafa = o.tipo === 'garrafa';
  p.item = -1; p.quer = -1; p.acao = 'arremesso'; o.reserva = -1;
  const y0 = p.y + CORPO.maos, piso = m.chao(alvo.x, alvo.z), yAlvo = piso + (alturaCorpo(alvo) - piso) * 0.62;
  const velocidade = (garrafa ? 8.2 : 6.6) * (0.9 + p.forca * 0.25);
  // Com menos gravidade o voo fica mais longo e flutuante, sem perder o alvo.
  const T = lim(dist(alvo, p) / velocidade, 0.3, 1.15) / Math.sqrt(Math.sqrt(m.ajustes.gravidade));
  const ax = alvo.x + alvo.vx * T * 0.6, az = alvo.z + alvo.vz * T * 0.6;
  const a = angulo(ax - p.x, az - p.z) + r.sino() * (1.05 - p.mira) * 0.55;
  const d = Math.max(0.6, hyp(ax - p.x, az - p.z) * (1 + r.sino() * (1.05 - p.mira) * 0.22));
  o.estado = 'voando'; o.ativo = true; o.autor = p.id; o.pretendido = alvo.id; o.tVoo = 0;
  o.giro = (garrafa ? r.entre(13, 20) : r.entre(7, 13)) * r.sinal();
  o.x = p.x + sen(a) * 0.25; o.z = p.z + cosseno(a) * 0.25; o.y = y0;
  o.vx = sen(a) * (d / T); o.vz = cosseno(a) * (d / T);
  o.vy = (yAlvo - y0) / T + 0.5 * g * T;
  p.vx += sen(a) * 1.5; p.vz += cosseno(a) * 1.5;
  m.contagem.arremessos++;
  m.evento('arremesso', p.id, alvo.id, { obj: o.id, objeto: o.tipo, y: y0 });
  violencia(m, p.x, p.z, p.id, alvo.id);
  m.envolver(p.id, 'deu', alvo.id, p.causa);
  // Quem vê o objeto vindo levanta uma cadeira ou se abaixa.
  if (semControle(alvo) || Math.abs(difAng(alvo.dir, a + Math.PI)) > 1.5) return;
  if (armarDefesa(m, alvo, p, T)) return;
  if (r.chance(0.12 + alvo.agilidade * 0.34)) alvo.tAbaixar = m.t + Math.max(0.05, T - 0.24);
}

/** Um objeto arremessado chegou em alguém. */
export function impacto(m: Mundo, o: Objeto, p: Pessoa): void {
  const autor = o.autor, cad = o.tipo === 'cadeira', causa = cad ? 'cadeira' : 'garrafa', terceiro = p.id !== o.pretendido;
  const { vx, vz } = o;
  o.ativo = false;
  const protegido = estaProtegido(m, p, { x: p.x - vx, z: p.z - vz });
  if (cad) { o.vx *= -0.25; o.vz *= -0.25; o.vy = 2.2; o.giro *= -0.8; o.impactos++; }
  if (protegido) aparar(m, p, m.pessoas[autor], o);
  else {
    m.contagem.acertos++;
    if (terceiro) m.contagem.terceiros++;
    m.evento('impacto', autor, p.id, { c: o.pretendido, x: o.x, y: o.y, z: o.z, obj: o.id, objeto: o.tipo, forca: hyp(vx, vz), credito: autor });
    m.envolver(p.id, 'recebeu', autor, causa);
    creditar(m, autor, 'objeto', p.id);
    ferir(m, p, autor, (cad ? 27 : 21) * m.rng.entre(0.85, 1.2), vx, vz, cad ? 5 : 2.9, causa, terceiro ? 0.75 : 0.65);
  }
  if (!cad) quebrar(m, o, 1);
}
