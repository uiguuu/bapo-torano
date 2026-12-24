import { H, W, Molde, acaso, arco, bayer, caixa, calcada, colar, degrade, estrela, fontes, imagem, letra, mancha, mao, mostrar, nova, pintar, sombra } from './tinta.js';
await fontes(); const [cena, bapinho] = await Promise.all([imagem('cenas/inicio.png'), imagem('retratos/bebendo.png')]), c = nova(); c.drawImage(cena, 0, 0); caixa(c, 0, 0, W, H, sombra(0.91, 1.03)); // o bairro fica um passo atrás

// ---- a placa do boteco
function placa() {
  const w = 430, h = 150, p = nova(w, h + 6), canto = 13, forma = (r) => (x, y) => { if (x < r || y < r || x >= w - r || y >= h - r) return 0; const a = Math.min(x, w - 1 - x) - r, b = Math.min(y, h - 1 - y) - r; return a * a + b * b >= canto * canto; };
  pintar(p, Molde.de(w, h, forma(0)), 0, 5, '#2a1712'); pintar(p, Molde.de(w, h, forma(0)), 0, 0, '#2a1712'); pintar(p, Molde.de(w, h, forma(2)), 0, 0, '#ffd45e'); pintar(p, Molde.de(w, h, forma(6)), 0, 0, '#8a1f17');
  const fundo = degrade(['#d8432f', '#c8362a', '#b02a20'], 0, h, 0.9); pintar(p, Molde.de(w, h, forma(8)), 0, 0, (x, y) => (mancha(x, y, 30, 3) > 0.78 && bayer(x, y) < 0.2 ? '#e0553f' : fundo(x, y)));
  // o nome, com volume, contorno e brilho de pincel
  const t = arco('Bapo Torano', { largura: 382, altura: 92, barriga: 0.2, espaco: 1 }), X = 23, Y = 12, gordo = t.gordo(2);
  for (let i = 8; i >= 1; i--) pintar(p, gordo, X - 2 + i, Y - 2 + i, i === 8 ? '#0d2b3a' : i > 5 ? '#123f54' : '#1c6479');
  pintar(p, gordo, X - 2, Y - 2, '#2a1712'); const ouro = degrade(['#fff3d0', '#ffe38a', '#ffc93f', '#f79a2c'], Y + 12, Y + 92, 0.5); pintar(p, t, X, Y, ouro);
  pintar(p, t.menos(t, 2, 2), X, Y, '#ffffff'); pintar(p, t.menos(t, -2, -2), X, Y, (x, y) => (y > Y + 40 ? '#d96a1c' : '#f2b13a'));
  // o recado da casa
  const r = mao('Tudo tranquilo. Por enquanto.', { altura: 13, ponta: [3, 2], inclina: 0.16, espaco: 2.3, estica: 1.02 }), rx = (w - r.w) / 2, ry = 118; pintar(p, r, rx + 1, ry + 1, '#5e120d'); pintar(p, r, rx, ry, '#fff3d0');
  // tinta gasta nas beiradas e parafusos
  const i = p.getImageData(0, 0, w, h), d = i.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = Math.min(x, y, w - 1 - x, h - 1 - y), k = (y * w + x) * 4; if (d[k + 3] && b > 1 && b < 16 && mancha(x, y, 5, 9) * 0.7 + mancha(x, y, 21, 2) * 0.5 > 0.9 + b * 0.012) { const v = acaso(x, y, 7) > 0.5 ? [122, 74, 50] : [148, 94, 60]; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; } } p.putImageData(i, 0, 0);
  return p;
}
function corrente(x, ate) { for (let y = -4; y < ate; y += 7) { caixa(c, x - 2, y, 5, 8, '#2a1712'); caixa(c, x - 1, y + 1, 3, 6, '#b9a58c'); caixa(c, x, y + 2, 1, 4, '#5b4636'); } }

// ---- a plaquinha de preço que é o botão
function preco() {
  const w = 236, h = 74, p = nova(w, h); caixa(p, 0, 0, w, h, '#2a1712'); caixa(p, 2, 2, w - 4, h - 4, degrade(['#ffe34d', '#ffd42e'], 0, h, 1)); caixa(p, 5, 5, w - 10, h - 10, '#d2261c'); caixa(p, 8, 8, w - 16, h - 16, degrade(['#fff17a', '#ffe34d'], 0, h, 1));
  const t = mao('Começar', { altura: 32, ponta: [7, 5], inclina: 0.16, estica: 0.92, espaco: 2.15 }), x = Math.round((w - t.w) / 2), y = 17; pintar(p, t, x + 2, y + 2, '#2a1712'); pintar(p, t, x, y, '#d2261c'); pintar(p, t.menos(t, 1, 1), x, y, '#f4523f'); return p;
}
// ---- a lousa do prato do dia, com os nomes do chat
function lousa() {
  const w = 158, h = 168, p = nova(w, h); caixa(p, 0, 0, w, h, '#2a1712'); caixa(p, 1, 1, w - 2, h - 2, (x, y) => (mancha(x * (y < 9 || y > h - 10 ? 0.25 : 1), y * (y < 9 || y > h - 10 ? 1 : 0.25), 3, 1) > 0.55 ? '#a9652f' : '#94531f')); caixa(p, 1, 1, w - 2, 2, '#c98248'); caixa(p, 1, 1, 2, h - 2, '#c98248');
  caixa(p, 7, 7, w - 14, h - 14, '#2a1712'); caixa(p, 9, 9, w - 18, h - 18, (x, y) => (mancha(x + y * 0.6, y - x * 0.2, 26, 5) + bayer(x, y) * 0.3 > 0.86 ? '#35554a' : '#243f36'));
  const giz = (cor) => (x, y) => (acaso(x, y, 11) > 0.93 ? null : cor), t1 = mao('Nomes', { altura: 17, ponta: [4, 3], espaco: 2.3, inclina: 0.08, estica: 1.1 }), t2 = mao('do chat', { altura: 17, ponta: [4, 3], espaco: 2, inclina: 0.08, estica: 0.98 });
  pintar(p, t1, (w - t1.w) / 2, 14, giz('#ffe28a')); pintar(p, t2, (w - t2.w) / 2, 37, giz('#ffe28a')); caixa(p, 22, 62, w - 44, 2, (x, y) => (acaso(x, 0, 2) > 0.12 ? '#ffe28a' : null));
  ['Pão de queijo', 'Tia do gás', 'Capivara', 'Zé bolado'].forEach((n, k) => { const m = mao(n, { altura: 11, ponta: [2, 2], treme: 0.6, s: k, espaco: 1.9, estica: 1 }); pintar(p, m, 17, 73 + k * 18 - m.acima, giz('#f4efe0')); });
  const m = mao('+ cole a lista', { altura: 11, ponta: [2, 2], espaco: 1.7 }); pintar(p, m, 17, 145 - m.acima, '#8fd0b0'); return p;
}

const PISO = 326;
corrente(166, 14); corrente(474, 14); colar(c, placa(), 105, 10, 0, 5);
for (const x of [250, 390]) { caixa(c, x - 1, 164, 3, 20, '#2a1712'); caixa(c, x, 164, 1, 20, '#d9c39a'); }
colar(c, preco(), 202, 182, 0, 4);
calcada(c, PISO, H - PISO);
const chao = (x, w, y) => pintar(c, Molde.de(w, 13, (a, b) => ((a - w / 2) / (w / 2)) ** 2 + ((b - 6) / 6) ** 2 < 1), x, y, sombra(0.6)); chao(20, 120, 338); chao(462, 170, 338);
for (const x of [482, 604]) { caixa(c, x, 300, 9, 48, '#2a1712'); caixa(c, x + 1, 300, 7, 47, '#94531f'); caixa(c, x + 1, 300, 2, 47, '#c98248'); }
colar(c, lousa(), 468, 162, 0, 4);
c.drawImage(bapinho, 4, 158);
await mostrar(c);
