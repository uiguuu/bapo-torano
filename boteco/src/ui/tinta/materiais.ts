import { acaso, mancha, Molde } from './molde.ts';
import { bayer, caixa, type Cor, degrade, estrela, medir, nova, escrever, pintar, por, type Tela } from './pincel.ts';
import { mao } from './tracos.ts';

export const PRETO = '#1d1420', CREME = '#fff3d0', TINTA = '#2a1712', VERMELHO = '#d2261c', AMARELO = '#ffe23f';

const veio = (x: number, y: number, deitada: boolean): string => (mancha(x * (deitada ? 0.25 : 1), y * (deitada ? 1 : 0.25), 3, 1) > 0.55 ? '#a9652f' : '#94531f');
/** Lousa do prato do dia: moldura de madeira e quadro verde. O meio fica limpo, para o texto não brigar com o giz apagado. */
export function lousa(w: number, h: number): Tela {
  const p = nova(w, h), W = p.canvas.width, H = p.canvas.height; caixa(p, 0, 0, W, H, TINTA); caixa(p, 1, 1, W - 2, H - 2, (x, y) => veio(x, y, y < 7 || y > H - 8)); caixa(p, 1, 1, W - 2, 1, '#c98248'); caixa(p, 1, 1, 1, H - 2, '#c98248');
  caixa(p, 6, 6, W - 12, H - 12, TINTA); caixa(p, 7, 7, W - 14, H - 14, (x, y) => { const b = Math.min(x - 7, y - 7, W - 8 - x, H - 8 - y); return mancha(x + y * 0.6, y - x * 0.2, 26, 5) + bayer(x, y) * 0.3 + Math.max(0, 6 - b) * 0.02 > 0.98 ? '#2c4a40' : '#243f36'; }); return p;
}
/** Papel creme colado, com a beirada comida e pontos de cola. */
export function papel(w: number, h: number): Tela {
  const p = nova(w, h), W = p.canvas.width, H = p.canvas.height; caixa(p, 0, 0, W, H, (x, y) => { const b = Math.min(x, y, W - 1 - x, H - 1 - y); if (b < 2 && mancha(x, y, 6, 7) > 0.66 - b * 0.14) return null; return b < 2 ? '#e2cda2' : acaso(x, y, 6) > 0.985 ? '#ecdab2' : CREME; }); return p;
}
/** Cartaz de preço: papel amarelo com friso vermelho. */
export function preco(w: number, h: number): Tela {
  const p = nova(w, h), W = p.canvas.width, H = p.canvas.height; caixa(p, 0, 0, W, H, TINTA); caixa(p, 2, 2, W - 4, H - 4, degrade(['#ffe34d', '#ffd42e'], 0, H, 1)); caixa(p, 5, 5, W - 10, H - 10, VERMELHO); caixa(p, 8, 8, W - 16, H - 16, degrade(['#fff17a', '#ffe34d'], 0, H, 1)); return p;
}
/** Letra de cartazista em cima do cartaz de preço: sombra dura, tinta e o brilho da pincelada. Escolhe a altura que cabe. */
export function pincelada(p: Tela, linhas: string[], y0: number, altura: number, folga = 13): void {
  const W = p.canvas.width, passo = altura / linhas.length;
  linhas.forEach((l, k) => {
    let a = Math.round(Math.min(34, passo * 0.72)), t: Molde;
    do { t = mao(l, { altura: a, ponta: [Math.max(2, Math.round(a * 0.22)), Math.max(2, Math.round(a * 0.16))], inclina: 0.15, estica: 0.9, espaco: 2.15 }); } while (t.w > W - folga * 2 && a-- > 7);
    const x = Math.round((W - t.w) / 2) - 1, y = Math.round(y0 + k * passo + (passo - (a + 2)) / 2) - t.acima - 1, s = a > 18 ? 2 : 1; pintar(p, t, x + s, y + s, TINTA); pintar(p, t, x, y, VERMELHO); pintar(p, t.beira(1, 1), x, y, '#f4523f');
  });
}

/** Piso de pedra portuguesa em onda, como a calçada do jogo, com a guia em cima. */
export function calcada(w: number, h: number): Tela {
  const p = nova(w, h); caixa(p, 0, 0, w, p.canvas.height, (x, v) => { if (v < 2) return '#fff0cf'; if (v < 5) return '#c9ab84'; if (v === 5) return '#7d5d52'; const f = (((v + Math.sin(x / 13) * 4.4) % 13) + 13) % 13; return f < 5.5 ? (acaso(x >> 1, v >> 1, 4) > 0.9 ? '#a08474' : '#8d7265') : acaso(x >> 1, v >> 1, 5) > 0.9 ? '#dcc6a4' : '#efdcbb'; }); return p;
}
export const sombraNoChao = (p: Tela, x: number, y: number, w: number): void => pintar(p, Molde.de(w, 13, (a, b) => ((a - w / 2) / (w / 2)) ** 2 + ((b - 6) / 6) ** 2 < 1), x, y, '#3a24244d');
export function pe(p: Tela, x: number, y: number, h: number): void { caixa(p, x, y, 9, h, TINTA); caixa(p, x + 1, y, 7, h - 1, '#94531f'); caixa(p, x + 1, y, 2, h - 1, '#c98248'); }
export function corrente(p: Tela, x: number, ate: number): void { for (let y = -4; y < ate; y += 7) { caixa(p, x - 2, y, 5, 8, TINTA); caixa(p, x - 1, y + 1, 3, 6, '#b9a58c'); caixa(p, x, y + 2, 1, 4, '#5b4636'); } }

/** O muro do cartaz: reboco, barrado, tijolo aparecendo e caco de vidro em cima. aberto diz se ele acaba no meio da tela, e solto, se também começa no meio. topo é onde o muro começa e piso, onde encosta na calçada. */
export function muro(w: number, h: number, topo: number, piso: number, aberto: boolean, solto = false): Tela {
  const c = nova(w + 6, h), barra = Math.round(topo + (piso - topo) * 0.735), fim = (y: number) => (aberto ? w + Math.round((mancha(0, y, 16, 8) - 0.5) * 6) : w + 9), ini = (y: number) => (solto ? 2 + Math.round(mancha(9, y, 16, 8) * 6) : -9);
  const tijolo = (x: number, y: number): string => { const f = Math.floor(y / 7), X = x + (f % 2) * 8, a = acaso(Math.floor(X / 16), f, 3); return y % 7 === 0 || X % 16 === 0 ? '#8d6a58' : a > 0.6 ? '#b4563a' : a > 0.25 ? '#a64a31' : '#94402c'; };
  const falha = (x: number, y: number) => mancha(x, y, 34, 21) * 0.75 + mancha(x, y, 9, 22) * 0.25 + (aberto && x > w - 26 ? (x - w + 26) * 0.012 : 0) + (solto && x < 26 ? (26 - x) * 0.012 : 0) + (y > piso - 22 ? 0.06 : 0);
  caixa(c, 0, topo, w + 6, piso - topo, (x, y): Cor => {
    if (x > fim(y) || x < ini(y)) return null; if (x > fim(y) - 2 || x < ini(y) + 2) return '#4a2a22'; const f = falha(x, y); if (f > 0.71) return f < 0.725 ? '#6d4a3c' : tijolo(x, y); if (y === barra || y === barra + 1) return '#7d3b2a';
    const s = mancha(x, y, 40, 5) + bayer(x, y) * 0.25; return y > barra ? (s > 0.8 ? '#2f8a86' : '#26777a') : s > 0.85 ? '#f3d9a4' : s < 0.35 ? '#ddb878' : '#e9c88c';
  });
  for (let x = 2; x < w - 4; x += 5 + Math.floor(acaso(x, 1) * 6)) { const a = 4 + Math.floor(acaso(x, 2) * 8), k = ['#5fae6e', '#8fd0b0', '#c98a3c', '#7fb8c9'][Math.floor(acaso(x, 3) * 4)]; pintar(c, Molde.de(7, a + 1, (i, b) => Math.abs(i - 3) <= (b / a) * 3), x, topo - a, PRETO); pintar(c, Molde.de(5, a - 1, (i, b) => Math.abs(i - 2) <= (b / a) * 2), x + 1, topo - a + 2, k); }
  caixa(c, 0, topo, w + 4, 7, (_, y) => (y === topo ? PRETO : y < topo + 3 ? '#fff0cf' : y < topo + 6 ? '#cfae84' : '#7d5d52'));
  // restos de cartazes velhos por baixo
  const H = piso - topo; for (const [x, y, a, b, k, s] of [[0.02, 0.54, 60, 120, '#d9c9b0', 31], [0.46, 0.12, 50, 90, '#c9d8d4', 32], [0.89, 0.58, 44, 70, '#e6cfa8', 33], [0.49, 0.8, 70, 50, '#d8b8a8', 34], [0.62, 0.3, 80, 60, '#d9c9b0', 35]] as const) {
    const x0 = Math.round(w * x), y0 = Math.round(topo + H * y); caixa(c, x0, y0, Math.min(a, w - x0 - 4), Math.min(b, piso - y0), (X, Y) => (mancha(X, Y, 11, s) + Math.min(X - x0, Y - y0, x0 + a - X, y0 + b - Y) * 0.04 > 0.72 ? (acaso(X >> 1, Y >> 3, s) > 0.85 ? '#a89a88' : k) : null));
  }
  return c;
}

/** Etiqueta vermelha com os pontos. */
export function selo(r: number, n: number, legenda = ''): Tela {
  const p = nova(r * 2 + 6, r * 2 + 7), e = estrela(r); pintar(p, e.gordo(2), 0, 0, PRETO); pintar(p, e, 2, 2, VERMELHO); pintar(p, estrela(r - 3), 5, 5, '#ec3a2a');
  let alto = Math.round(legenda ? r * 0.8 : r * 0.92), a: Molde; do { const g = alto / (legenda ? 26 : 18); a = mao(String(n), { altura: alto, ponta: [Math.max(2, Math.round((legenda ? 7 : 4) * g)), Math.max(2, Math.round((legenda ? 5 : 3) * g))], inclina: 0.1, espaco: 2 }); } while (a.w > r * (legenda ? 1.5 : 1.55) && alto-- > 6);
  const x = Math.round(r + 2 - a.w / 2), y = Math.round(legenda ? r * 0.75 - a.h / 2 : r + 2 - a.h / 2); pintar(p, a, x + 1, y + 2, PRETO); pintar(p, a, x, y, '#fff17a');
  if (legenda) { const l = escrever(legenda, '#ffffff', { altura: Math.max(7, Math.round(r / 3)), largura: Math.min(r * 1.22, medir(legenda, r * 0.5)) }); por(p, l, r + 2 - l.canvas.width / 2, r * 1.33); }
  return p;
}
