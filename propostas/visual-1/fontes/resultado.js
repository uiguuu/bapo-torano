import { H, W, Molde, acaso, bayer, caixa, calcada, colar, degrade, estrela, fontes, imagem, letra, mancha, mao, mostrar, nova, pintar, sombra } from './tinta.js';
// Rodada 136 da ladeira, como o jogo a termina (cenas/rodada-136.txt).
const VENCEU = { nome: ['Dona', 'Nenzinha'], pontos: 41 }, COMECOU = ['Tico Miolo jura que', 'Varapau roubou na sinuca'];
const OUTROS = [['2º', 'Marcílio', 'Juízo', 38], ['3º', 'Iara', 'Maçarico', 35], ['4º', 'Otacílio', 'Pergunta', 31], ['5º', 'Penha', 'Portão', 30]];
await fontes(); const [cena, rosto, ...rostos] = await Promise.all(['cenas/fim.png', 'retratos/vencedor.png', 'retratos/p2.png', 'retratos/p3.png', 'retratos/p4.png', 'retratos/p5.png'].map(imagem)), c = nova(); c.drawImage(cena, 0, 0);
const PRETO = '#1d1420', PISO = 344, MURO = 484, TOPO = 20;

// ---- o muro: reboco pintado, barrado embaixo, tijolo aparecendo e caco de vidro em cima
function muro() {
  const tijolo = (x, y) => { const f = Math.floor(y / 7), X = x + (f % 2) * 8, j = y % 7 === 0 || X % 16 === 0; return j ? '#8d6a58' : acaso(Math.floor(X / 16), f, 3) > 0.6 ? '#b4563a' : acaso(Math.floor(X / 16), f, 3) > 0.25 ? '#a64a31' : '#94402c'; };
  const fim = (y) => MURO + Math.round((mancha(0, y, 16, 8) - 0.5) * 6), falha = (x, y) => mancha(x, y, 34, 21) * 0.75 + mancha(x, y, 9, 22) * 0.25 + (x > MURO - 26 ? (x - MURO + 26) * 0.012 : 0) + (y > PISO - 22 ? 0.06 : 0);
  caixa(c, 0, TOPO, MURO + 6, PISO - TOPO, (x, y) => { if (x > fim(y)) return null; if (x > fim(y) - 2) return '#4a2a22'; const f = falha(x, y); if (f > 0.71) return f < 0.725 ? '#6d4a3c' : tijolo(x, y); const baixo = y > 258; if (y === 258 || y === 259) return '#7d3b2a'; const s = mancha(x, y, 40, 5) + bayer(x, y) * 0.25; return baixo ? (s > 0.8 ? '#2f8a86' : '#26777a') : s > 0.85 ? '#f3d9a4' : s < 0.35 ? '#ddb878' : '#e9c88c'; });
  for (let x = 2; x < MURO - 4; x += 5 + Math.floor(acaso(x, 1) * 6)) { const h = 4 + Math.floor(acaso(x, 2) * 8), k = ['#5fae6e', '#8fd0b0', '#c98a3c', '#7fb8c9'][Math.floor(acaso(x, 3) * 4)]; pintar(c, Molde.de(7, h + 1, (a, b) => Math.abs(a - 3) <= (b / h) * 3), x, TOPO - h, PRETO); pintar(c, Molde.de(5, h - 1, (a, b) => Math.abs(a - 2) <= (b / h) * 2), x + 1, TOPO - h + 2, k); }
  caixa(c, 0, TOPO, MURO + 4, 7, (x, y) => (y === TOPO ? PRETO : y < TOPO + 3 ? '#fff0cf' : y < TOPO + 6 ? '#cfae84' : '#7d5d52'));
}
/** Papel com beirada comida, rugas de cola e tinta falhando de leve. */
function envelhecer(p, s, forte = 1) {
  const { width: w, height: h } = p.canvas, i = p.getImageData(0, 0, w, h), d = i.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; if (!d[k + 3]) continue; const b = Math.min(x, y, w - 1 - x, h - 1 - y), canto = Math.min(x + y, w - x + y, x + h - y, w - x + h - y);
    if (b < 2 && mancha(x, y, 6, s) > 0.62 - b * 0.12) { d[k + 3] = 0; continue; } if (canto < 9 + acaso(s, canto > 0 ? (x < w / 2 ? 1 : 2) + (y < h / 2 ? 0 : 2) : 0) * 9 && acaso(s, (x < w / 2 ? 1 : 2) + (y < h / 2 ? 0 : 2), 5) > 0.45) { d[k + 3] = 0; continue; }
    const r = Math.abs(((x * 0.9 + y * 0.35 + mancha(x, y, 30, s) * 46) % 71) - 35), claro = r < 1 && mancha(x, y, 24, s + 4) > 0.56 ? 1.13 : r >= 1 && r < 2 && mancha(x, y, 24, s + 4) > 0.56 ? 0.88 : 1; if (claro !== 1 && y < h * forte) for (let n = 0; n < 3; n++) d[k + n] = Math.min(255, d[k + n] * claro); }
  p.putImageData(i, 0, 0); return p;
}
const tipo = (texto, o) => letra(texto.toUpperCase(), { fonte: 'Barlow', ...o });

// ---- o cartaz de quem venceu
function cartaz() {
  const w = 244, h = 306, p = nova(w, h), m = 7; caixa(p, 0, 0, w, h, '#fff3d0');
  const papel = degrade(['#39b7a6', '#a9d45a', '#ffe23f', '#ffd02e', '#ff9a2e', '#f4553c'], 18, h - 26, 0.9), cx = w / 2, cy = 108;
  caixa(p, 4, 4, w - 8, h - 8, (x, y) => { const a = Math.atan2(y - cy, x - cx), raio = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 28) % 2; return raio && y < 178 ? (bayer(x, y) < 0.62 ? '#fff6b0' : papel(x, y)) : papel(x, y); });
  const chamada = tipo('Venceu a rodada', { largura: w - 34, altura: 21 }); caixa(p, 4, 4, w - 8, 33, PRETO); pintar(p, chamada, (w - chamada.w) / 2, 10, '#ffe23f');
  p.drawImage(rosto, 4, 38);
  // nome esticado até a margem, como tipo de madeira
  const [a, b] = VENCEU.nome.map((n, k) => tipo(n, { largura: w - 2 * m - 6, altura: k ? 42 : 30 })); let y = 174;
  for (const l of [a, b]) { const g = l.gordo(2); pintar(p, g, (w - g.w) / 2 + 0, y - 2, '#fff3d0'); pintar(p, l, (w - l.w) / 2, y, PRETO); y += l.h + 5; }
  // como começou, numa tira branca
  caixa(p, 4, y + 1, w - 8, h - y - 5, '#fff3d0'); const t = tipo('Como começou', { altura: 13 }); pintar(p, t, (w - t.w) / 2, y + 2, '#d2261c'); let q = y + 19; for (const l of COMECOU) { const g = tipo(l, { corpo: 16, espaco: 0.6 }); pintar(p, g, (w - g.w) / 2, q, PRETO); q += 14; }
  return envelhecer(p, 3, 0.8);
}
function selo(r, n, legenda) {
  const p = nova(r * 2 + 8, r * 2 + 8), e = estrela(r, 16, 0.86, 0.1); pintar(p, e.gordo(2), 0, 0, PRETO); pintar(p, e, 2, 2, '#d2261c'); pintar(p, estrela(r - 4, 16, 0.86, 0.1), 6, 6, '#ec3a2a');
  const a = mao(String(n), { altura: legenda ? r * 0.8 : r * 0.92, ponta: legenda ? [7, 5] : [4, 3], inclina: 0.1, espaco: 2 }), x = Math.round(r + 2 - a.w / 2), y = Math.round(legenda ? r * 0.42 : r + 2 - a.h / 2); pintar(p, a, x + 1, y + 2, PRETO); pintar(p, a, x, y, '#fff17a');
  if (legenda) { const l = tipo(legenda, { altura: 11, largura: r * 1.22 }); pintar(p, l, r + 2 - l.w / 2, y + a.h + 5, '#ffffff'); } return p;
}
// ---- as tiras dos outros quatro
const PAPEIS = [['#ffe23f', '#ffc22e'], ['#8fd6e8', '#58b4d4'], ['#c8e06a', '#9cc94a'], ['#ffc9a0', '#ff9d6b']];
function tira([lugar, n1, n2], k) {
  const w = 214, h = 70, p = nova(w, h), f = rostos[k]; caixa(p, 0, 0, w, h, '#fff3d0'); caixa(p, 3, 3, w - 6, h - 6, degrade(PAPEIS[k], 0, h, 1)); caixa(p, 3, 3, 38, h - 6, PRETO);
  const l = tipo(lugar, { altura: 30, largura: 29 }); pintar(p, l, 22 - l.w / 2, (h - l.h) / 2, PAPEIS[k][0]); const r = nova(60, h - 6); r.drawImage(f, -8, 0); p.drawImage(r.canvas, 42, 3);
  [n1, n2].forEach((n, i) => { const t = tipo(n, { altura: /[ÍÃ]/.test(n.toUpperCase()) ? 21 : /ç/.test(n) ? 20 : 16, largura: Math.min(82, n.length * 13) }); pintar(p, t, 104, (i ? 56 : 31) - t.h + (/ç/.test(n) ? 4 : 0), PRETO); });
  return envelhecer(p, 11 + k * 7);
}

muro();
// restos de cartazes velhos por baixo
for (const [x, y, w, h, k, s] of [[10, 196, 60, 120, '#d9c9b0', 31], [222, 60, 50, 90, '#c9d8d4', 32], [430, 210, 44, 70, '#e6cfa8', 33], [236, 280, 70, 50, '#d8b8a8', 34]]) caixa(c, x, y, w, h, (X, Y) => (mancha(X, Y, 11, s) + Math.min(X - x, Y - y, x + w - X, y + h - Y) * 0.04 > 0.72 ? (acaso(X >> 1, Y >> 3, s) > 0.85 ? '#a89a88' : k) : null));
calcada(c, PISO, H - PISO);
colar(c, cartaz(), 10, 31, -2, 4);
OUTROS.forEach((o, k) => { const y = 32 + k * 77, dx = [0, 5, -2, 4][k]; colar(c, tira(o, k), 262 + dx, y, [2, -2, 1, -2][k], 3); const s = selo(20, o[3]); c.drawImage(s.canvas, 262 + dx + 190 - (dx > 3 ? 3 : 0), y + 13 + [0, 2, 0, 2][k]); });
c.drawImage(selo(33, VENCEU.pontos, 'pontos').canvas, 186, 60);

// ---- a plaquinha da próxima rodada, num cavalete na calçada
const bw = 142, bh = 92, bx = 494, by = 238; for (const x of [bx + 14, bx + bw - 22]) { caixa(c, x, by - 8, 9, 116, PRETO); caixa(c, x + 1, by - 7, 7, 114, '#94531f'); caixa(c, x + 1, by - 7, 2, 114, '#c98248'); }
const b = nova(bw, bh); caixa(b, 0, 0, bw, bh, PRETO); caixa(b, 2, 2, bw - 4, bh - 4, '#ffd42e'); caixa(b, 5, 5, bw - 10, bh - 10, '#d2261c'); caixa(b, 8, 8, bw - 16, bh - 16, degrade(['#fff17a', '#ffe34d'], 0, bh, 1));
['Outra', 'rodada'].forEach((n, k) => { const t = mao(n, { altura: 24, ponta: [6, 4], inclina: 0.12, espaco: 2.3, estica: k ? 0.8 : 0.95 }), x = Math.round((bw - t.w) / 2), y = 16 + k * 35; pintar(b, t, x + 2, y + 2, PRETO); pintar(b, t, x, y, '#d2261c'); pintar(b, t.menos(t, 1, 1), x, y, '#f4523f'); }); colar(c, b, bx, by, 0, 4);
await mostrar(c);
