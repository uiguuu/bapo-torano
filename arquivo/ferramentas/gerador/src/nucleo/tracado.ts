import type { Lado, PisoCalcada, PisoRua, Ret } from '../editor-v1/modelo/tipos.ts';
import { Acaso } from './acaso.ts';
import { MINIMO, type Config, type Densidade } from './config.ts';

/** Toda pista tem 6 m, que é o comprimento da faixa de pedestres do editor. */
export const VIA = 6;
export const CALCADA = 3;
export const CANTEIRO = 3;
/** Distância mínima entre duas esquinas desencontradas: menos que isso não cabe faixa. */
const DESENCONTRO = 12;
const MIN = { fundoPonta: 15, fundoMeio: 22, largura: 16 } as const;

export type Eixo = 'x' | 'z';
/** eixo: direção em que se anda. nivel 2 é rua principal. */
export interface Via { eixo: Eixo; r: Ret; nivel: 1 | 2; piso: PisoRua }
/** Pedaço de chão só para pedestre no meio do traçado. */
export interface Largo { r: Ret; tipo: 'largo' | 'calcadao' | 'canteiro'; piso: PisoCalcada; eixo: Eixo }
export interface Quadra { r: Ret; lados: Record<Lado, 0 | 1 | 2>; praca: boolean; miolo: Ret }
export interface Planta { vias: Via[]; largos: Largo[]; quadras: Quadra[] }

const ALVO: Record<Densidade, { largura: number; fundo: number }> = { baixa: { largura: 58, fundo: 36 }, media: { largura: 50, fundo: 32 }, alta: { largura: 44, fundo: 30 } };
const cola = (v: number): number => Math.round(v * 2) / 2;

/** Onde começa cada uma das n vias que dividem um trecho. As pontas do terreno só têm rua de um lado, então podem ser mais rasas. */
function repartir(r: Acaso, de: number, ate: number, n: number, pontaDe: number, pontaAte: number, minPonta: number, minMeio: number): number[] {
  const util = ate - de - n * VIA, minimos = Array.from({ length: n + 1 }, (_, i) => ((i === 0 && pontaDe < 1) || (i === n && pontaAte < 1) ? minPonta : minMeio));
  const pesos = minimos.map((_, i) => (i === 0 ? pontaDe : i === n ? pontaAte : 1) * r.entre(0.88, 1.12)), folga = util - minimos.reduce((a, b) => a + b, 0), soma = pesos.reduce((a, b) => a + b, 0);
  if (folga < 0) return n > 1 ? repartir(r, de, ate, n - 1, pontaDe, pontaAte, minPonta, minMeio) : [cola((de + ate - VIA) / 2)];
  // Tenta a proporção sorteada; quem ficar menor que o mínimo sobe até ele e os outros dividem o resto.
  let tam = pesos.map((p) => (p / soma) * util);
  for (let k = 0; k < 6; k++) { const falta = tam.reduce((s, t, i) => s + Math.max(0, minimos[i] - t), 0); if (falta < 1e-6) break; const sobra = tam.reduce((s, t, i) => s + Math.max(0, t - minimos[i]), 0); tam = tam.map((t, i) => (t <= minimos[i] ? minimos[i] : t - ((t - minimos[i]) / sobra) * falta)); }
  const cortes: number[] = []; let u = de;
  for (let i = 0; i < n; i++) { u += tam[i]; cortes.push(cola(u)); u += VIA; }
  return cortes;
}
const quantas = (total: number, alvo: number, ponta: number): number => Math.max(1, Math.floor((total + (1 - 2 * ponta) * alvo) / (alvo + VIA) + 0.55));

/** Ruas verticais de uma fileira, sem deixar esquinas quase juntas com as da fileira de cima. */
function colunas(r: Acaso, meia: number, alvo: number, vizinhas: readonly number[]): number[] {
  const c = repartir(r, -meia, meia, quantas(meia * 2, alvo, 0.85), 0.85, 0.85, MIN.largura, MIN.largura + 6);
  const s = [...new Set(c.map((x) => vizinhas.find((v) => Math.abs(v - x) < DESENCONTRO) ?? x))].sort((a, b) => a - b);
  const pontas = [-meia - VIA, ...s, meia];
  return pontas.every((x, i) => i === 0 || x - pontas[i - 1] - VIA >= MIN.largura) ? s : [...vizinhas];
}

export function tracar(c: Config, r: Acaso): Planta {
  const W = c.largura / 2, D = c.profundidade / 2, alvo = ALVO[c.densidade], vias: Via[] = [], largos: Largo[] = [], blocos: Ret[] = [];
  const segunda: PisoRua = c.densidade === 'baixa' ? r.um(['terra', 'paralelepipedo', 'asfalto'] as const) : r.um(['asfalto', 'asfalto', 'paralelepipedo'] as const);
  const deitada = (z: number, nivel: 1 | 2, piso: PisoRua) => vias.push({ eixo: 'x', r: { x0: -W, x1: W, z0: z, z1: z + VIA }, nivel, piso });
  const empe = (x: number, z0: number, z1: number, nivel: 1 | 2, piso: PisoRua) => vias.push({ eixo: 'z', r: { x0: x, x1: x + VIA, z0, z1 }, nivel, piso });
  const linhas = (de: number, ate: number, pontaDe: number, pontaAte: number): number[] => {
    const total = ate - de, n = pontaDe < 1 && pontaAte < 1 ? quantas(total, alvo.fundo, 0.65) : Math.max(0, Math.floor((total - 0.65 * alvo.fundo) / (alvo.fundo + VIA) + 0.45));
    return n ? repartir(r, de, ate, n, pontaDe, pontaAte, MIN.fundoPonta, MIN.fundoMeio) : [];
  };
  const pecas = (z0: number, z1: number, cortes: readonly number[]) => { let x = -W; for (const k of cortes) { blocos.push({ x0: x, x1: k, z0, z1 }); x = k + VIA; } blocos.push({ x0: x, x1: W, z0, z1 }); };

  if (c.tracado === 'desencontrado') {
    partir({ x0: -W, x1: W, z0: -D, z1: D }, 0);
  } else {
    // Os outros traçados são fileiras de quadras: ruas deitadas de ponta a ponta e, em cada fileira, ruas em pé.
    let zs: number[], avenida = -1;
    if (c.tracado === 'avenida') {
      const largo = VIA * 2 + CANTEIRO, z = cola(-largo / 2 + r.entre(-0.06, 0.06) * c.profundidade), z0 = Math.min(Math.max(z, -D + MIN.fundoPonta), D - MIN.fundoPonta - largo);
      const cima = linhas(-D, z0, 0.65, 1), baixo = linhas(z0 + largo, D, 1, 0.65);
      zs = [...cima, z0, z0 + VIA + CANTEIRO, ...baixo]; avenida = cima.length;
      largos.push({ r: { x0: -W, x1: W, z0: z0 + VIA, z1: z0 + VIA + CANTEIRO }, tipo: 'canteiro', piso: 'cimento', eixo: 'x' });
    } else if (c.tracado === 'matriz') {
      const fundo = cola(Math.min(34, Math.max(MIN.fundoMeio + 1, c.profundidade * 0.3))), z = cola(-fundo / 2 + r.entre(-1, 1) * Math.min(3, (c.profundidade - MINIMO.matriz[1]) / 4));
      zs = [...linhas(-D, z - VIA, 0.65, 1), z - VIA, z + fundo, ...linhas(z + fundo + VIA, D, 1, 0.65)];
    } else zs = linhas(-D, D, 0.65, 0.65);
    const meio = zs.reduce((a, b) => (Math.abs(b + VIA / 2) < Math.abs(a + VIA / 2) ? b : a));
    zs.forEach((z, i) => { const principal = avenida >= 0 ? i === avenida || i === avenida + 1 : z === meio || (c.tracado === 'matriz' && Math.abs(z + VIA / 2) < 26); deitada(z, principal ? 2 : 1, c.tracado === 'vila' ? 'paralelepipedo' : principal ? 'asfalto' : segunda); });

    const bordas = [-D - VIA, ...zs, D];
    let antes: number[] = [];
    const juntas = c.tracado === 'xadrez' || c.tracado === 'matriz' ? emTodas() : null;
    const principalEmPe = juntas ? r.um(juntas) : NaN;
    for (let i = 1; i < bordas.length; i++) {
      const z0 = bordas[i - 1] + VIA, z1 = bordas[i];
      if (i - 1 === avenida + 1 && avenida >= 0) continue; // canteiro central
      const cortes: number[] = juntas ?? (c.tracado === 'avenida' && antes.length && r.chance(0.6) ? antes : colunas(r, W, alvo.largura, antes));
      antes = cortes;
      for (const x of cortes) {
        if (c.tracado === 'vila') {
          // Beco: a rua morre num largo de pedestres, do lado de fora da vila ou num dos lados da fileira.
          const tam = cola(Math.min(9, Math.max(5, (z1 - z0) * 0.3))), noAlto = i === 1 ? true : i === bordas.length - 1 ? false : r.chance(0.5);
          empe(x, noAlto ? z0 + tam : z0, noAlto ? z1 : z1 - tam, 1, segunda === 'terra' ? 'terra' : 'paralelepipedo');
          largos.push({ r: noAlto ? { x0: x, x1: x + VIA, z0, z1: z0 + tam } : { x0: x, x1: x + VIA, z0: z1 - tam, z1 }, tipo: 'largo', piso: 'praca', eixo: 'z' });
        } else if (c.tracado === 'avenida' && cortes.length > 1 && x === cortes[cortes.length >> 1] && r.chance(0.3)) largos.push({ r: { x0: x, x1: x + VIA, z0, z1 }, tipo: 'calcadao', piso: 'ondas', eixo: 'z' });
        else empe(x, z0, z1, x === principalEmPe ? 2 : 1, x === principalEmPe ? 'asfalto' : segunda);
      }
      pecas(z0, z1, cortes);
    }
  }
  emendar();
  const quadras = blocos.map((b): Quadra => { const lados = ladosDe(b); return { r: b, lados, praca: false, miolo: miolo(b, lados) }; });
  escolherPracas();
  return { vias, largos, quadras };

  function emTodas(): number[] {
    if (c.tracado !== 'matriz') return colunas(r, W, alvo.largura, []);
    const w = cola(Math.min(42, Math.max(26, c.largura * 0.3))), x = cola(-w / 2 + r.entre(-1, 1) * Math.min(3, (c.largura - MINIMO.matriz[0]) / 4)), a = x - VIA, b = x + w;
    const n = (total: number) => Math.max(0, Math.floor((total - 0.85 * alvo.largura) / (alvo.largura + VIA) + 0.45));
    const e = n(a + W), d = n(W - b - VIA);
    return [...(e ? repartir(r, -W, a, e, 0.85, 1, MIN.largura, MIN.largura + 6) : []), a, b, ...(d ? repartir(r, b + VIA, W, d, 1, 0.85, MIN.largura, MIN.largura + 6) : [])];
  }

  /** Corta um retângulo em dois com uma rua e repete nos pedaços, sempre no lado mais comprido. */
  function partir(b: Ret, nivel: number): void {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, porX = w / alvo.largura >= d / alvo.fundo, tam = porX ? w : d, lim = porX ? alvo.largura : alvo.fundo, min = porX ? MIN.largura + 2 : MIN.fundoPonta + 1;
    if (nivel > 0 && tam <= lim * 1.35) { blocos.push(b); return; }
    const eixo: Eixo = porX ? 'z' : 'x', a = porX ? b.x0 : b.z0, z = porX ? b.x1 : b.z1;
    if (tam < min * 2 + VIA) { blocos.push(b); return; }
    // Esquinas que já existem do outro lado das ruas vizinhas: ou alinha com elas, ou fica bem longe.
    const outras = vias.filter((v) => v.eixo === eixo && (porX ? Math.min(Math.abs(v.r.z1 + VIA - b.z0), Math.abs(v.r.z0 - VIA - b.z1)) < 0.1 && v.r.x0 > a && v.r.x1 < z : Math.min(Math.abs(v.r.x1 + VIA - b.x0), Math.abs(v.r.x0 - VIA - b.x1)) < 0.1 && v.r.z0 > a && v.r.z1 < z)).map((v) => (porX ? v.r.x0 : v.r.z0));
    const cabe = (u: number) => u - a >= min && z - u - VIA >= min, longe = (u: number) => outras.every((o) => Math.abs(o - u) < 0.01 || Math.abs(o - u) >= DESENCONTRO);
    let u = NaN;
    for (let k = 0; k < 24 && Number.isNaN(u); k++) { const t = cola(a + (tam - VIA) * r.entre(0.34, 0.66)); if (cabe(t) && longe(t)) u = t; }
    if (Number.isNaN(u)) { const boas = outras.filter((o) => cabe(o) && longe(o)); if (boas.length) u = r.um(boas); else { if (nivel === 0) u = cola((a + z - VIA) / 2); else { blocos.push(b); return; } } }
    const n: 1 | 2 = nivel === 0 ? 2 : 1, piso = nivel === 0 ? 'asfalto' : segunda;
    if (porX) { empe(u, b.z0, b.z1, n, piso); partir({ ...b, x1: u }, nivel + 1); partir({ ...b, x0: u + VIA }, nivel + 1); }
    else { vias.push({ eixo: 'x', r: { x0: b.x0, x1: b.x1, z0: u, z1: u + VIA }, nivel: n, piso }); partir({ ...b, z1: u }, nivel + 1); partir({ ...b, z0: u + VIA }, nivel + 1); }
  }

  /** Junta trechos em pé que continuam do outro lado de uma rua deitada. Sem isso o cruzamento viraria duas esquinas. */
  function emendar(): void {
    for (let mudou = true; mudou;) {
      mudou = false;
      busca: for (const a of vias) for (const b of vias) {
        if (a === b || a.eixo !== b.eixo || a.piso !== b.piso) continue;
        const [k0, k1, u0, u1] = a.eixo === 'z' ? (['x0', 'x1', 'z0', 'z1'] as const) : (['z0', 'z1', 'x0', 'x1'] as const);
        if (a.r[k0] !== b.r[k0] || a.r[k1] !== b.r[k1]) continue;
        const vao = b.r[u0] - a.r[u1]; if (vao < -0.01 || vao > VIA * 2 + CANTEIRO + 0.01) continue;
        const entre = a.eixo === 'z' ? { x0: a.r.x0, x1: a.r.x1, z0: a.r.z1, z1: b.r.z0 } : { z0: a.r.z0, z1: a.r.z1, x0: a.r.x1, x1: b.r.x0 };
        const cruza = vias.filter((v) => v.eixo !== a.eixo && toca(v.r, entre)).length, canteiro = largos.some((l) => l.tipo === 'canteiro' && toca(l.r, entre));
        if (vao > 0.01 && (!cruza || (vao > VIA + 0.01 && !canteiro))) continue;
        a.r[u1] = b.r[u1]; a.nivel = Math.max(a.nivel, b.nivel) as 1 | 2; vias.splice(vias.indexOf(b), 1); mudou = true; break busca;
      }
    }
    // O canteiro da avenida abre onde uma rua passa de um lado ao outro.
    for (const l of [...largos]) if (l.tipo === 'canteiro') {
      const cortes = vias.filter((v) => v.eixo === 'z' && toca(v.r, l.r)).map((v) => v.r).sort((a, b) => a.x0 - b.x0); if (!cortes.length) continue;
      largos.splice(largos.indexOf(l), 1); let x = l.r.x0;
      for (const k of [...cortes, { x0: l.r.x1, x1: l.r.x1 }]) { if (k.x0 - x >= 1) largos.push({ ...l, r: { ...l.r, x0: x, x1: k.x0 } }); x = k.x1; }
    }
  }

  function ladosDe(b: Ret): Record<Lado, 0 | 1 | 2> {
    const n = (borda: Ret): 0 | 1 | 2 => { let m = 0; for (const v of vias) if (toca(v.r, borda)) m = Math.max(m, v.nivel); for (const l of largos) if (toca(l.r, borda)) m = Math.max(m, l.tipo === 'calcadao' ? 2 : 1); return m as 0 | 1 | 2; }, e = 0.5;
    return { frente: n({ x0: b.x0 + 1, x1: b.x1 - 1, z0: b.z1, z1: b.z1 + e }), fundo: n({ x0: b.x0 + 1, x1: b.x1 - 1, z0: b.z0 - e, z1: b.z0 }), direita: n({ x0: b.x1, x1: b.x1 + e, z0: b.z0 + 1, z1: b.z1 - 1 }), esquerda: n({ x0: b.x0 - e, x1: b.x0, z0: b.z0 + 1, z1: b.z1 - 1 }) };
  }

  /** Uma praça a cada tantas quadras, de preferência perto do centro e que não gaste a maior quadra. */
  function escolherPracas(): void {
    if (c.tracado === 'matriz') { const q = perto(quadras); q.praca = true; }
    const n = quadras.length, quer = c.tracado === 'matriz' ? Math.floor(n / 12) : n < 4 ? 0 : 1 + Math.floor(n / (c.densidade === 'baixa' ? 7 : 10));
    const media = quadras.reduce((s, q) => s + area(q.r), 0) / n;
    for (let k = 0; k < quer; k++) {
      const livres = quadras.filter((q) => !q.praca && !quadras.some((p) => p.praca && Math.hypot(cx(p.r) - cx(q.r), cz(p.r) - cz(q.r)) < 40)); if (!livres.length) return;
      r.pesado(livres, (q) => (Object.values(q.lados).filter(Boolean).length / (1 + Math.hypot(cx(q.r) / W, cz(q.r) / D))) * (area(q.r) > media * 1.25 ? 0.15 : 1)).praca = true;
    }
  }
}
const perto = (qs: Quadra[]): Quadra => qs.reduce((a, b) => (Math.hypot(cx(b.r), cz(b.r)) < Math.hypot(cx(a.r), cz(a.r)) ? b : a));
export const cx = (r: Ret): number => (r.x0 + r.x1) / 2;
export const cz = (r: Ret): number => (r.z0 + r.z1) / 2;
export const area = (r: Ret): number => Math.max(0, r.x1 - r.x0) * Math.max(0, r.z1 - r.z0);
/** Os retângulos se encontram por mais que um encosto? */
export const toca = (a: Ret, b: Ret, folga = 0.01): boolean => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > folga && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > folga;

/** O que sobra da quadra depois das calçadas. No limite do terreno fica só um palmo. */
function miolo(b: Ret, l: Record<Lado, number>): Ret {
  const m = (n: number) => (n ? CALCADA : 0.5);
  return { x0: b.x0 + m(l.esquerda), x1: b.x1 - m(l.direita), z0: b.z0 + m(l.fundo), z1: b.z1 - m(l.frente) };
}
/** Trechos de uma via entre um cruzamento e outro, em metros no eixo dela. */
export function trechosLivres(v: Via, p: Planta): [number, number][] {
  const deitada = v.eixo === 'x', de = deitada ? v.r.x0 : v.r.z0, ate = deitada ? v.r.x1 : v.r.z1;
  // As duas pistas de uma avenida contam as mesmas esquinas, para as faixas ficarem alinhadas dos dois lados do canteiro.
  const canteiro = deitada ? p.largos.find((l) => l.tipo === 'canteiro' && (Math.abs(l.r.z1 - v.r.z0) < 0.1 || Math.abs(l.r.z0 - v.r.z1) < 0.1)) : undefined;
  const cheia: Ret = canteiro ? { ...v.r, z0: canteiro.r.z0 - VIA - 0.5, z1: canteiro.r.z1 + VIA + 0.5 } : deitada ? { ...v.r, z0: v.r.z0 - 0.5, z1: v.r.z1 + 0.5 } : { ...v.r, x0: v.r.x0 - 0.5, x1: v.r.x1 + 0.5 };
  const barra = [...p.vias.filter((o) => o !== v && o.eixo !== v.eixo).map((o) => o.r), ...p.largos.filter((l) => l.eixo !== v.eixo).map((l) => l.r)].filter((o) => toca(o, cheia)).map((o): [number, number] => (deitada ? [o.x0, o.x1] : [o.z0, o.z1])).sort((a, b) => a[0] - b[0]);
  const s: [number, number][] = []; let u = de;
  for (const [a, b] of [...barra, [ate, ate] as [number, number]]) { if (a - u > 0.01) s.push([u, a]); u = Math.max(u, b); }
  return s;
}
