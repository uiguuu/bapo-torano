import type { Foto } from '../../cena/retrato.ts';
import { $ } from '../dom.ts';
import { calcada, corrente, lousa, pe, pincelada, preco, sombraNoChao, TINTA } from '../tinta/materiais.ts';
import { acaso, mancha, type Molde, Molde as M } from '../tinta/molde.ts';
import { arco, bayer, caixa, degrade, entortar, nova, pintar, por, type Tela } from '../tinta/pincel.ts';
import { mao } from '../tinta/tracos.ts';
import { type Grade, situar, vestir } from './grade.ts';

const RECADO = ['Tudo tranquilo.', 'Por enquanto.'];

/** O nome do jogo com volume, contorno e brilho de pincel. */
function letreiro(p: Tela, t: Molde, X: number, Y: number, fundo: number): void {
  const borda = t.w > 220 ? 2 : 1, gordo = t.gordo(borda);
  for (let i = fundo; i >= 1; i--) pintar(p, gordo, X - borda + i, Y - borda + i, i === fundo ? '#0d2b3a' : i > fundo * 0.6 ? '#123f54' : '#1c6479');
  pintar(p, gordo, X - borda, Y - borda, TINTA); pintar(p, t, X, Y, degrade(['#fff3d0', '#ffe38a', '#ffc93f', '#f79a2c'], Y + t.h * 0.13, Y + t.h, 0.5));
  pintar(p, t.beira(borda, borda), X, Y, '#ffffff'); pintar(p, t.beira(-borda, -borda), X, Y, (_, y) => (y > Y + t.h * 0.43 ? '#d96a1c' : '#f2b13a'));
}
/** A placa do boteco. Em pé, o nome vai em duas linhas. */
function placa(w: number, h: number, emPe: boolean): Tela {
  const p = nova(w, h + 6), canto = Math.round(Math.min(13, h / 9)), forma = (r: number) => M.de(w, h, (x, y) => { if (x < r || y < r || x >= w - r || y >= h - r) return 0; const a = Math.min(x, w - 1 - x) - r, b = Math.min(y, h - 1 - y) - r; return a * a + b * b >= canto * canto; });
  const g = h > 125 ? [2, 6, 8] : [2, 4, 5]; pintar(p, forma(0), 0, 5, TINTA); pintar(p, forma(0), 0, 0, TINTA); pintar(p, forma(g[0]), 0, 0, '#ffd45e'); pintar(p, forma(g[1]), 0, 0, '#8a1f17');
  const fundo = degrade(['#d8432f', '#c8362a', '#b02a20'], 0, h, 0.9); pintar(p, forma(g[2]), 0, 0, (x, y) => (mancha(x, y, 30, 3) > 0.78 && bayer(x, y) < 0.2 ? '#e0553f' : fundo(x, y)));
  const recado = (l: string, a: number, y: number) => { let r; do { r = mao(l, { altura: a, ponta: [a > 10 ? 3 : 2, a > 7 ? 2 : 1], inclina: 0.16, espaco: a > 10 ? 2.3 : 1.9 }); } while (r.w > w - 26 && a-- > 6); const x = (w - r.w) / 2; pintar(p, r, x + 1, y + 1 - r.acima, '#5e120d'); pintar(p, r, x, y - r.acima, '#fff3d0'); };
  if (emPe) {
    const util = h - 32, a1 = Math.round(util * 0.37), a2 = Math.round(util * 0.33), v = Math.max(3, Math.round(h / 28)), b = arco('Bapo', Math.round(w * 0.52), a1, 0.14), t = arco('Torano', Math.round(w * 0.8), a2, 0.14);
    letreiro(p, b, (w - b.w - v) / 2, 9, v); letreiro(p, t, (w - t.w - v) / 2, 9 + a1 * 0.94, v); RECADO.forEach((l, k) => recado(l, 10, h - 37 + k * 14));
  } else { const t = arco('Bapo Torano', Math.round(w * 0.888), Math.round(h * 0.613), 0.2); letreiro(p, t, Math.round(w * 0.0535), Math.round(h * 0.08), Math.max(4, Math.round(h * 0.053))); recado(RECADO.join(' '), Math.round(h * 0.087), Math.round(h * 0.787)); }
  const i = p.getImageData(0, 0, w, h), d = i.data; // tinta gasta nas beiradas
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = Math.min(x, y, w - 1 - x, h - 1 - y), k = (y * w + x) * 4; if (d[k + 3] && b > 1 && b < 9 && mancha(x, y, 5, 9) * 0.7 + mancha(x, y, 21, 2) * 0.5 > 0.9 + b * 0.012) { const v = acaso(x, y, 7) > 0.5 ? [122, 74, 50] : [148, 94, 60]; for (const n of [0, 1, 2]) d[k + n] = v[n]; } }
  p.putImageData(i, 0, 0); return p;
}
const cartaz = (w: number, h: number): Tela => { const p = preco(w, h); pincelada(p, ['Começar'], 8, h - 16); return p; };

/** Lousa de cavalete: título em giz e espaço para o campo, que é um campo de verdade por cima. */
const TITULO = { duas: 57, uma: 32 };
function quadro(w: number, h: number, linhas: string[]): Tela {
  const p = lousa(w, h), a = linhas.length > 1 ? 17 : 13; linhas.forEach((l, k) => { let e = k || linhas.length < 2 ? 0.96 : 1.08, t; do { t = mao(l, { altura: a, ponta: a > 15 ? [4, 3] : [3, 2], espaco: e < 0.8 ? 2.5 : 2.1, inclina: 0.08, estica: e }); } while (t.w > w - 24 && (e -= 0.06) > 0.4); pintar(p, t, (w - t.w) / 2, 13 + k * 22, '#ffe28a'); });
  const y = linhas.length > 1 ? TITULO.duas : TITULO.uma; caixa(p, 18, y, w - 36, 2, (x) => (acaso(x, 0, 2) > 0.08 ? '#ffe28a' : null)); return p;
}

/**
 * Arruma a tela de início para a janela de agora, ainda sem o Bapinho, que depende da cena 3D.
 * Devolve quem o põe no lugar: foto o dá sentado, tomando uma.
 */
export function pintarAbertura(g: Grade): (foto: (f: Foto) => HTMLCanvasElement) => void {
  const { n, W, H, emPe } = g, cena = nova(W, H), k = emPe ? 1 : Math.max(0.78, Math.min(1.35, W / 640, H / 360));
  const piso = H - (emPe ? 18 : Math.round(34 * Math.min(1, k))); por(cena, calcada(W, H - piso), 0, piso);
  const pw = emPe ? Math.min(W - 6, 300) : Math.round(430 * k), ph = emPe ? Math.round(Math.min(pw * 0.7, H * 0.36)) : Math.round(150 * k), px = Math.round((W - pw) / 2), py = emPe ? 6 : Math.round(10 * k);
  const bw = emPe ? Math.min(W - 24, 230) : Math.round(236 * k), bh = emPe ? Math.round(Math.min(58, H * 0.135)) : Math.round(74 * k), bx = Math.round((W - bw) / 2), by = py + ph + (emPe ? 11 : Math.round(22 * k));
  const lw = emPe ? Math.min(W - 10, 220) : Math.round(Math.max(150, 166 * k)), folga = piso - by - bh, lh = emPe ? Math.round(Math.min(190, folga - (folga > 215 ? 62 : 5))) : Math.round(Math.max(150, 172 * k)), lx = emPe ? Math.round((W - lw) / 2) : W - lw - Math.round(12 * k), ly = emPe ? piso + 3 - lh : Math.max(py + ph + 3, piso + 6 - lh), uma = lh < 160;
  for (const x of [px + pw * 0.14, px + pw * 0.86]) corrente(cena, Math.round(x), py + 4);
  for (const x of [bx + bw * 0.2, bx + bw * 0.8]) { caixa(cena, Math.round(x) - 1, py + ph, 3, by - py - ph + 4, TINTA); caixa(cena, Math.round(x), py + ph, 1, by - py - ph + 4, '#d9c39a'); }
  sombraNoChao(cena, lx - 6, H - 15, lw + 12); for (const x of [lx + 14, lx + lw - 23]) pe(cena, x, ly + lh - 24, Math.min(H - 2, ly + lh + 20) - (ly + lh - 24));
  const t = $('abertura'); vestir(t, cena, n); situar(t, n, 0, 0, W, H);
  const s = $('placa'); situar(s, n, px, py, pw, ph); vestir(s, entortar(placa(pw, ph, emPe), 0, 5), n);
  const c = $('iniciar'); situar(c, n, bx, by, bw, bh); vestir(c, entortar(cartaz(bw, bh), 0, 4), n);
  const q = $('lousa'); situar(q, n, lx, ly, lw, lh); vestir(q, entortar(quadro(lw, lh, uma ? ['Nomes do chat'] : ['Nomes', 'do chat']), 0, 4), n);
  q.style.setProperty('--titulo', `${(uma ? TITULO.uma : TITULO.duas) + 5}`);
  return (foto) => {
    if (emPe) {
      const alto = folga - lh; if (alto <= 45) return;
      const a = Math.min(alto + 26, 130), b = foto({ pose: 'comemorando', giro: 0.1, w: 150, h: a, ppm: a * 0.9, y: 1.28 }); cena.drawImage(b, Math.round((W - b.width) / 2), ly - a + 26);
    } else {
      const b = foto({ pose: 'bebendo', giro: 0.35, alto: 2.2, w: Math.round(150 * k), h: Math.round(200 * k), ppm: 112 * k, y: 0.8 });
      sombraNoChao(cena, Math.round(20 * k), Math.round(H - 22 * k), Math.round(120 * k)); cena.drawImage(b, 4, H - Math.round(202 * k));
    }
    vestir(t, cena, n);
  };
}
