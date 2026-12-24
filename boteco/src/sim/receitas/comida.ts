import type { Gesto } from '../tipos.ts';
import { DE_COSTAS, type Face, type Obreiro, PARA_D, PARA_E, PARA_NOBRE, ret } from './obreiro.ts';

/** Bar não entra aqui: ele tem o elenco e a sinuca, em bar.ts. */
export const COMPRAR: readonly Gesto[] = ['falar', 'nada', 'servir'], VER: readonly Gesto[] = ['nada', 'nada', 'falar'], BEBER: readonly Gesto[] = ['beber', 'falar', 'beber'], SUAR: readonly Gesto[] = ['vibrar', 'nada', 'vibrar'];
/** Cada receita põe as coisas no lugar e diz quantos funcionários quer e qual a variação que saiu. */
export interface Feito { equipe: number; estilo: string }
export const naFrente = (o: Obreiro): Face[] => (['L', 'E', 'D'] as const).filter((f) => f !== o.rua);
export const seixo = (o: Obreiro, v0: number, folga = 0.3) => ret(folga, o.C - folga, v0, o.F - folga);

export interface Armario { nome: string; w: readonly [number, number]; d: number; h: number }
/**
 * Balcão de atender: armários na parede nobre, corredor de quem trabalha, balcão e freguesia na frente. Uma ponta fica aberta para o funcionário passar.
 * Devolve onde o balcão termina, para o resto do lugar se arrumar em volta.
 */
export function atendimento(o: Obreiro, armarios: readonly Armario[], balcao: string, { frac = [0.6, 0.86], prof = 0.7, h = 1.05, faixa = 1.15, garrafas = 0 }: { frac?: readonly [number, number]; prof?: number; h?: number; faixa?: number; garrafas?: number } = {}): { u0: number; u1: number; v: number } {
  const { r } = o, [a, b] = o.util, noFim = a > 0.1 ? true : b < o.C - 0.1 ? false : r.chance(0.5), d = Math.max(...armarios.map((q) => q.d)); let s = 0.05;
  for (const q of armarios) { const w = Math.min(r.entre(q.w[0], q.w[1]), b - a - s - 0.05); if (w < q.w[0] * 0.75) break; const u = noFim ? b - s - w : a + s; o.por(q.nome, ret(u, u + w, 0, q.d), o.teto('N', q.h)); s += w + (r.chance(0.5) ? 0 : 0.12); }
  if (b - a - s > 0.75 && r.chance(0.5)) { const g = noFim ? b - s - 0.3 : a + s + 0.3; o.botijoes.push({ x: g, z: 0.25 }); }
  const l = Math.max(2.4, Math.min(b - a - 1.25, (b - a) * r.entre(frac[0], frac[1]))), u0 = noFim ? b - l : a, v = d + faixa; o.por(balcao, ret(u0, u0 + l, v, v + prof), h);
  const n = Math.max(1, Math.round(l / 1.7)); for (let i = 0; i < n; i++) o.posto(u0 + ((i + 0.5) / n) * l, v - 0.45, DE_COSTAS);
  const f = Math.floor(l / 0.95); for (let i = 0; i < f; i++) o.parada(u0 + ((i + 0.5) / f) * l, v + prof + 0.45, PARA_NOBRE, COMPRAR);
  for (let i = 0; i < garrafas; i++) o.garrafas.push({ x: u0 + ((i + 0.6) / (garrafas + 0.2)) * l, z: v + prof * 0.3 });
  return { u0, u1: u0 + l, v: v + prof };
}
/** Parada na frente de um móvel já posto, olhando para ele. */
export function defronte(o: Obreiro, p: { x0: number; x1: number; z0: number; z1: number; vira: number } | null, gestos: readonly Gesto[], passo = 1): void {
  if (!p) return; const deitado = p.vira % 2 === 0, w = deitado ? p.x1 - p.x0 : p.z1 - p.z0, n = Math.max(1, Math.floor(w / passo));
  for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * w, F = 0.42; if (deitado) o.parada(p.x0 + s, p.vira ? p.z0 - F : p.z1 + F, p.vira ? DE_COSTAS : PARA_NOBRE, gestos); else o.parada(p.vira === 1 ? p.x1 + F : p.x0 - F, p.z0 + s, p.vira === 1 ? PARA_E : PARA_D, gestos); }
}

export function padaria(o: Obreiro): Feito {
  const { r } = o, cafe = r.chance(0.45); o.abrir({ portas: o.comp(o.rua) > 9.5 ? 2 : 1 });
  const forno: Armario = { nome: 'forno', w: [1.6, 2.4], d: 0.95, h: 1.9 }, pao: Armario = { nome: 'estante-pao', w: [1.7, 2.6], d: 0.45, h: 1.8 }, b = atendimento(o, r.chance(0.5) ? [forno, pao, pao] : [pao, forno, pao], 'balcao-pao', { garrafas: 2 });
  if (r.chance(0.7)) o.encostar('cesto-pao', 1.3, 0.6, 1, naFrente(o), { de: 0.35 }); defronte(o, o.encostar('geladeira', r.entre(1.1, 1.8), 0.7, 1.9, ['E', 'D'], { de: 0.3 }), COMPRAR);
  if (cafe) { const c = o.encostar('balcao-cafe', r.entre(2, 3), 0.55, 1.05, naFrente(o), { frente: 1.1 }); defronte(o, c, BEBER); if (c) o.garrafas.push({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 }); } else o.ilha('mesa-bolo', 1.3, 0.8, 0.9, seixo(o, b.v + 1.4));
  o.porMesas(seixo(o, b.v + 0.9), Math.round(o.C * o.F / 26)); return { equipe: 2, estilo: cafe ? 'com café' : 'com bolos' };
}

const COZINHAS = { quilo: ['fogao', 'geladeira-inox', 'pia'], pizza: ['forno-pizza', 'pia', 'geladeira-inox'], churrasco: ['churrasqueira', 'geladeira-inox', 'fogao'], massa: ['fogao', 'pia', 'geladeira-inox', 'fogao'] } as const;
export function restaurante(o: Obreiro): Feito {
  const { r } = o, estilo = r.um(['quilo', 'pizza', 'churrasco', 'massa'] as const); o.abrir({ portas: o.comp(o.rua) > 11 ? 2 : 1 });
  const b = atendimento(o, COZINHAS[estilo].map((nome): Armario => ({ nome, w: nome === 'forno-pizza' || nome === 'churrasqueira' ? [2, 2.6] : [1.1, 1.6], d: 0.95, h: nome === 'pia' || nome === 'fogao' ? 1 : 1.9 })), 'balcao-comida', { frac: [0.5, 0.75], garrafas: 3 });
  o.botijoes.length = 0; for (const q of [b.u0 > 0.8 ? b.u0 - 0.35 : b.u1 + 0.35]) if (q > 0.3 && q < o.C - 0.3 && r.chance(0.8)) o.botijoes.push({ x: q < b.u0 ? Math.max(0.3, q) : Math.min(o.C - 0.3, q), z: b.v - 0.35 });
  if (estilo === 'quilo') for (let i = 0; i < (o.C * o.F > 110 ? 2 : 1); i++) { const p = o.ilha('bufe', r.entre(2.4, 3.4), 0.9, 1, seixo(o, b.v + 1.3, 1.2), 1.1, 0); if (p) for (const [z, dir] of [[p.z0 - 0.42, DE_COSTAS], [p.z1 + 0.42, PARA_NOBRE]] as const) for (const u of [0.25, 0.75]) o.parada(p.x0 + (p.x1 - p.x0) * u, z, dir, COMPRAR); }
  const caixa = o.encostar('caixa', 1.3, 0.65, 1.05, [o.rua, 'E', 'D'], { frente: 1, de: 0.3 }); defronte(o, caixa, COMPRAR); defronte(o, o.encostar('geladeira', 1.3, 0.7, 1.9, ['E', 'D'], { de: 0.3 }), COMPRAR);
  if (r.chance(0.6)) o.encostar('vaso', 0.55, 0.55, 0.9, ['L', 'E', 'D'], { de: 0.3 });
  o.porMesas(seixo(o, b.v + 1), Math.round(o.C * o.F / 13), [2, 3, 4, 4]); return { equipe: 3, estilo };
}

export function mercado(o: Obreiro): Feito {
  const { r, C, F } = o, deitadas = r.chance(0.35) && F > 9; o.abrir({ portas: o.comp(o.rua) > 10 ? 2 : 1, largura: [2.5, 3.2] });
  const frios: Armario = { nome: 'frios', w: [2, 3], d: 0.85, h: 1.8 }, carnes = r.chance(0.5) && F > 9.5, [a, b] = o.util; let v = 1;
  if (carnes) v = atendimento(o, [{ nome: 'camara-fria', w: [2, 3], d: 0.6, h: 1.9 }, frios], 'acougue', { frac: [0.4, 0.6], prof: 0.85 }).v; else for (let u = a + 0.1; u < b - 1.8;) { const w = Math.min(r.entre(1.8, 3), b - u - 0.05), q = o.por(r.um(['frios', 'geladeira', 'estante-mercado']), ret(u, u + w, 0, 0.75), o.teto('N', 1.8)); defronte(o, q, COMPRAR, 1.4); u += w + r.entre(0.05, 0.5); }
  // caixas em fila, de frente para a saída
  const c = o.comp(o.rua), t = 1.75, caixas = Math.max(1, Math.min(4, Math.round(c / 5))); let feitos = 0;
  for (let i = 0; i < 12 && feitos < caixas; i++) { const s = r.entre(0.9, c - 1.7), q = o.junto(o.rua, s, s + 0.75, t, t + 1.55); if (!o.cabe(q, 1) || o.reservas.some((z) => z.x0 < q.x1 && z.x1 > q.x0 && z.z0 < q.z1 && z.z1 > q.z0)) continue; const p = o.por('caixa-mercado', q, 1, o.rua === 'L' ? 0 : o.rua === 'E' ? 3 : 1); feitos++; const m = o.junto(o.rua, s - 0.45, s - 0.45, t + 0.8, t + 0.8), f = o.junto(o.rua, s + 1.2, s + 1.2, t + 0.8, t + 0.8), giro = p.vira % 2 ? 0 : PARA_D; o.posto(m.x0, m.z0, giro || (o.rua === 'E' ? DE_COSTAS : PARA_NOBRE)); o.parada(f.x0, f.z0, giro ? PARA_E : PARA_NOBRE, COMPRAR); }
  // gôndolas em corredores, no miolo que sobrou
  const x0 = o.rua === 'E' ? t + 3 : 1.35, x1 = C - (o.rua === 'D' ? t + 3 : 1.35), z0 = v + 1.35, z1 = F - (o.rua === 'L' ? t + 3 : 1.35), [ao, tr] = deitadas ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0], n = Math.max(1, Math.floor((tr + 1.45) / r.entre(2.35, 2.75))), partes = ao > 6.6 ? 2 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < partes; j++) {
    const s = n > 1 ? (i * (tr - 0.9)) / (n - 1) : (tr - 0.9) / 2, l = Math.min(4.2, (ao - (partes - 1) * 1.35) / partes) * r.entre(0.82, 1), de = j * (ao + 1.35) / partes, q = deitadas ? ret(x0 + de, x0 + de + l, z0 + s, z0 + s + 0.9) : ret(x0 + s, x0 + s + 0.9, z0 + de, z0 + de + l);
    if (l < 1.3 || !o.cabe(q, 0.9)) continue; const p = o.por(r.chance(0.78) ? 'gondola' : 'hortifruti', q, 1.25, deitadas ? 0 : 1); defronte(o, p, COMPRAR, 1.5);
  }
  defronte(o, o.encostar('freezer', r.entre(1.8, 2.8), 0.8, 0.95, ['E', 'D', 'L'], { de: 0.25 }), COMPRAR, 1.4); o.encostar('engradados', 1.2, 0.5, 1, ['E', 'D', 'L']); if (r.chance(0.7)) o.encostar('carrinhos', 1.6, 0.7, 0.95, [o.rua]);
  return { equipe: carnes ? 3 : 2, estilo: `${carnes ? 'com açougue' : 'com frios'}, corredores ${deitadas ? 'atravessados' : 'para o fundo'}` };
}
