import { BEBER, COMPRAR, defronte, type Feito, naFrente, seixo, SUAR, VER } from './comida.ts';
import { DE_COSTAS, type Obreiro, PARA_NOBRE, ret } from './obreiro.ts';
import type { Gesto } from '../tipos.ts';
import { dist } from '../util.ts';

const REZAR: readonly Gesto[] = ['nada', 'nada', 'falar'], TOCAR: readonly Gesto[] = ['vibrar', 'vibrar', 'rir'];

/** Fileiras de assento de frente para a parede nobre, com corredor no meio e nas pontas. */
function fileiras(
  o: Obreiro, nome: string, h: number, v0: number, v1: number, passo: number, d: number, meio: number, lateral: number,
  gestos: readonly Gesto[], cheio: number
): number {
  const { r, C } = o, tres = C > 13.5 && r.chance(0.5), blocos = tres ? 3 : 2, w = (C - 2 * lateral - (blocos - 1) * meio) / blocos; let n = 0;
  for (let v = v0; v + d <= v1; v += passo) {
    n++;
    for (let b = 0; b < blocos; b++) {
      const u = lateral + b * (w + meio), q = ret(u, u + w, v, v + d); if (!o.cabe(q)) continue; o.por(nome, q, h); const l = Math.floor(w / 0.95);
      for (let i = 0; i < l; i++) if (r.chance(cheio)) o.parada(u + ((i + 0.5) / l) * w, v - 0.34, PARA_NOBRE, gestos);
    }
  }
  return n;
}

export function igreja(o: Obreiro): Feito {
  const { r, C, F } = o; o.abrir({ portas: 1, largura: [2.8, 3.4], centro: true, cozinha: F - 3.2 });
  const [a, b] = o.util, u = (a + b) / 2, aw = r.entre(2, 2.6), rw = Math.min(b - a - 0.4, r.entre(2.8, 4.2));
  o.por('retabulo', ret(u - rw / 2, u + rw / 2, 0, 0.4), o.teto('N', 2.3)); o.por('altar', ret(u - aw / 2, u + aw / 2, 1.5, 2.2), 1);
  o.posto(u, 0.95, DE_COSTAS); o.tapete('tapete-vermelho', ret(C / 2 - 0.75, C / 2 + 0.75, 2.4, F));
  o.tapete('tapete-altar', ret(Math.max(0, u - rw / 2 - 0.6), Math.min(C, u + rw / 2 + 0.6), 0.42, 2.9));
  if (r.chance(0.75)) { const l = r.chance(0.5) ? 0.15 : C - 1.75; if (o.cabe(ret(l, l + 1.6, 0.5, 1.2))) o.por('orgao', ret(l, l + 1.6, 0.5, 1.2), 1.4); }
  const passo = r.entre(1.4, 1.65), n = fileiras(o, 'banco-igreja', 0.9, 3.9, F - 2.1, passo, 0.55, 1.7, 1.15, REZAR, 0.72);
  o.encostar('velario', 1.3, 0.5, 1, ['E', 'D', 'L'], { frente: 0.6 }); if (r.chance(0.6)) o.encostar('confessionario', 1.5, 0.9, 1.8, ['L'], { frente: 0.8 });
  const doces = r.chance(0.6) ? o.encostar('mesa-quermesse', 1.9, 0.7, 0.9, ['L', 'E', 'D'], { de: 0.7 }) : null;
  defronte(o, doces, COMPRAR); if (!doces) o.encostar('pia-batismal', 0.7, 0.7, 1, ['L'], {});
  return { equipe: 1, estilo: `${n} fileiras de banco` };
}

export function cinema(o: Obreiro): Feito {
  const { r, C, F } = o, saguao = 4.1; o.abrir({ portas: 2, largura: [2.4, 3], cozinha: F - saguao });
  const [a, b] = o.util, t = (b - a) * r.entre(0.62, 0.78), u = (a + b) / 2; o.por('tela', ret(u - t / 2, u + t / 2, 0, 0.3), o.teto('N', 2.5));
  for (const s of [-1, 1]) {
    const x = u + s * (t / 2 + 0.5);
    if (
      x > 0.4 && x < C - 0.4 && !o.reservas.some((q) => x > q.x0 - 0.4 && x < q.x1 + 0.4 && q.z0 < 1)
    ) o.por('caixa-som', ret(x - 0.35, x + 0.35, 0.05, 0.65), 1.5);
  }
  const n = fileiras(o, 'poltronas', 0.95, 2.6, F - saguao, r.entre(1.45, 1.6), 0.65, 1.6, 1.2, VER, 0.66);
  o.tapete('carpete', ret(0.1, C - 0.1, 0.4, F - saguao + 0.4));
  const doce = o.encostar(
    'bomboniere', r.entre(2.4, 3.2), 0.75, 1.1, naFrente(o), { de: 0.62, frente: 1.1 }
  ) ?? o.encostar('bomboniere', 2, 0.7, 1.1, ['L', 'E', 'D'], { de: 0.6, frente: 0.9 });
  defronte(o, doce, COMPRAR);
  defronte(o, o.encostar('bilheteria', 1.2, 0.9, 1.6, ['L', 'E', 'D'], { de: 0.6 }), COMPRAR);
  for (let i = 0; i < 2; i++) o.encostar('cartaz-filme', 0.9, 0.35, 1.5, ['L', 'E', 'D'], { de: 0.6, frente: 0.5 });
  const jogo = r.chance(0.6); if (jogo) defronte(o, o.encostar('fliperama', 0.75, 0.75, 1.6, ['L', 'E', 'D'], { de: 0.6 }), SUAR);
  return { equipe: 0, estilo: `${n} fileiras${jogo ? ' e fliperama' : ''}` };
}

export function samba(o: Obreiro): Feito {
  const { r, C, F } = o; o.abrir({ portas: 2, largura: [2.5, 3.1], cozinha: 3.6 });
  const [a, b] = o.util, n = Math.min(9, Math.floor((b - a - 3.8) / 0.98)), PASSA = 1.3, l = n * 0.98 + PASSA, u0 = r.entre(a + 1, b - 1 - l);
  o.por('caixa-som', ret(u0 - 0.85, u0 - 0.1, 0.1, 0.8), 1.5); o.por('caixa-som', ret(u0 + l + 0.1, u0 + l + 0.85, 0.1, 0.8), 1.5);
  o.tapete('palco', ret(u0 - 0.05, u0 + l + 0.05, 0, 2.5));
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * 0.98 + (i >= n / 2 ? PASSA : 0);
    o.por(r.um(['surdo', 'surdo', 'tamborim', 'repique']), ret(u - 0.27, u + 0.27, 1.6, 2.14), 0.85); o.parada(u, 1.1, DE_COSTAS, TOCAR);
  }
  o.posto(u0 + l / 2, 2.85, PARA_NOBRE);
  const pr = Math.min(2.9, F / 2 - 2.6, C / 5), cx = r.entre(C * 0.38, C * 0.62), cz = r.entre(3.6 + pr, Math.max(3.7 + pr, F - 1.8 - pr)),
    pista = ret(cx - pr, cx + pr, cz - pr, cz + pr);
  o.tapete('mandala', pista); o.reservas.push(pista);
  for (let i = 0; i < 7; i++) {
    const g = (i / 7) * Math.PI * 2, [s, c] = [[0, 1], [0.78, 0.62], [0.97, -0.22], [0.43, -0.9], [-0.43, -0.9], [-0.97, -0.22], [-0.78, 0.62]][i];
    o.parada(cx + s * pr * 0.72, cz + c * pr * 0.72, g + Math.PI, TOCAR);
  }
  const bicho = r.um(['tucano', 'coroa', 'sol', 'onça']),
    carro = o.encostar(
      'carro-alegorico', r.entre(3.2, 4), r.entre(1.9, 2.3), 2.1, ['E', 'D', 'L'], { frente: 0.9, de: 0.2 }
    ) ?? o.ilha('carro-alegorico', 3.2, 1.9, 2.1, seixo(o, 3.4, 1), 1, 0);
  if (carro) carro.k = ['tucano', 'coroa', 'sol', 'onça'].indexOf(bicho); defronte(o, carro, VER, 1.5);
  const bar = o.encostar('balcao-cerveja', r.entre(2.2, 3), 0.65, 1.05, ['L', 'E', 'D'], { frente: 1 }); defronte(o, bar, BEBER);
  if (bar) for (const s of [0.25, 0.5, 0.75]) o.garrafas.push(
    { x: bar.x0 + (bar.x1 - bar.x0) * (bar.vira % 2 ? 0.5 : s), z: bar.z0 + (bar.z1 - bar.z0) * (bar.vira % 2 ? s : 0.5) }
  );
  for (let i = 0; i < 2 + r.int(2); i++) o.encostar('fantasias', r.entre(1.5, 2.1), 0.55, 1.5, ['E', 'D', 'L'], { frente: 0.7 });
  if (r.chance(0.7)) defronte(o, o.encostar('trofeus', 1.6, 0.45, 1.5, ['E', 'D', 'L']), VER);
  if (r.chance(0.6)) o.encostar('mesa-costura', 1.6, 0.7, 1, ['E', 'D', 'L']);
  o.porMesas(seixo(o, 3), Math.round((C * F) / 45), [3, 4]); return { equipe: 1, estilo: `carro de ${bicho}` };
}

export function academia(o: Obreiro): Feito {
  const { r, C, F } = o, luta = r.chance(0.45); o.abrir({ portas: o.comp(o.rua) > 10 ? 2 : 1, cozinha: 3 });
  const [a, b] = o.util; let u = a + 0.1;
  const aparelhos = r.chance(0.5) ? ['halteres', 'esteira', 'esteira', 'esteira', 'esteira', 'bicicleta', 'bicicleta', 'gaiola']
    : ['bicicleta', 'bicicleta', 'bicicleta', 'gaiola', 'halteres', 'esteira', 'esteira', 'esteira'];
  for (const nome of aparelhos) {
    const [w, d, h] = nome === 'halteres' ? [r.entre(1.8, 2.4), 0.6, 1.1] : nome === 'esteira' ? [0.8, 1.6, 1.25] : nome === 'bicicleta'
      ? [0.6, 1.1, 1.15] : [1.5, 1.2, 1.9];
    if (u + w > b - 0.1) continue; const p = o.por(nome, ret(u, u + w, 0.05, 0.05 + d), nome === 'gaiola' ? o.teto('N', h) : h);
    defronte(o, p, SUAR, 1.6); u += w + r.entre(0.18, 0.4);
  }
  const chao = seixo(o, 3, 0.9);
  for (let i = 0; i < Math.round((C * F) / 40); i++) defronte(o, o.ilha(r.um(['supino', 'supino', 'cavalete']), 1.7, 1.1, 1.1, chao, 1.05), SUAR, 1.7);
  if (luta) {
    const w = Math.min(3.4, F * 0.34), l = r.chance(0.5) ? 0.3 : C - w - 0.3, q = ret(l, l + w, F - w - 0.3, F - 0.3);
    if (o.cabe(q)) {
      o.tapete('ringue', q); o.reservas.push(q);
      for (const [s, t] of [[0.3, 0.3], [0.7, 0.7], [0.7, 0.3]]) o.parada(q.x0 + w * s, q.z0 + w * t, s > 0.5 ? -Math.PI / 2 : Math.PI / 2, SUAR);
    }
  }
  for (let i = 0; i < 2 + r.int(2); i++) {
    const p = o.encostar('saco-pancada', 0.6, 0.6, 1.8, ['E', 'D', 'L'], { frente: 1 }); defronte(o, p, SUAR);
  }
  defronte(o, o.encostar('recepcao', 1.7, 0.65, 1.05, [o.rua, 'E', 'D'], { de: 0.3, frente: 1 }), COMPRAR);
  defronte(o, o.encostar('bebedouro', 0.5, 0.45, 1.2, ['E', 'D', 'L'], { de: 0.3 }), ['beber', 'nada']);
  for (let i = 0; i < 4; i++) {
    const q = ret(0, 0.75, 0, 1.7), x = r.entre(0.6, C - 1.4), z = r.entre(3.4, F - 2.4), t = { ...q, x0: x, x1: x + 0.75, z0: z, z1: z + 1.7 };
    if (o.cabe(t, 0.4) && !o.tapetes.some((k) => k.x0 < t.x1 + 0.2 && k.x1 > t.x0 - 0.2 && k.z0 < t.z1 + 0.2 && k.z1 > t.z0 - 0.2)) {
      o.tapete('colchonete', t); o.parada(x + 0.37, z + 0.9, r.um([0, Math.PI]), SUAR);
    }
  }
  o.posto(C / 2, F * 0.55, DE_COSTAS); espalharHalteres(o); return { equipe: 1, estilo: luta ? 'com tatame' : 'só ferro' };
}

/** Quantos halteres ficam largados no chão, em volta de cada aparelho de peso. */
const LARGADOS: Readonly<Record<string, number>> = { halteres: 2, supino: 1, cavalete: 1 };
/** Sorteados por último, para o resto do lugar ser o mesmo com ou sem eles. */
function espalharHalteres(o: Obreiro): void {
  for (const p of [...o.pecas]) {
    let falta = LARGADOS[p.nome] ?? 0;
    for (let i = 0; i < 12 && falta > 0; i++) {
      const x = o.r.entre(p.x0 - 0.8, p.x1 + 0.8), z = o.r.entre(p.z0 - 0.8, p.z1 + 0.8);
      if (!o.cabe(ret(x - 0.32, x + 0.32, z - 0.32, z + 0.32)) || [...o.paradas, ...o.postos, ...o.soltos].some((q) => dist(q, { x, z }) < 0.6)) continue;
      o.soltos.push({ tipo: 'halter', x, z }); falta--;
    }
  }
}
