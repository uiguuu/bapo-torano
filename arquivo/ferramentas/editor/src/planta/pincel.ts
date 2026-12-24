import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { retDaParede, trechos } from '../analise/solidos.ts';
import { acharModulo, giroDe, LADOS, ladoDaPorta, medidas, NORMAL, pegada } from '../modelo/geometria.ts';
import { meiosFios, riscosDaRua } from '../modelo/pintura.ts';
import { camada } from '../modelo/acoes.ts';
import type { Edificio, Item, Mapa, Modulo, Ret } from '../modelo/tipos.ts';
import { ehTelhado } from '../cena/construcoes.ts';
import { MARGEM, oficina } from '../cena/oficina.ts';
import { clarear, escurecer, ladrilho, pisoDaCalcada, pisoDaRua, pisoDoTerreno, type Piso } from '../cena/texturas.ts';
import type { Vista } from './vista.ts';

/** Desenha as peças vistas de cima, em metros: quem chama já pôs o centro e a escala no contexto. */
const PADROES = new WeakMap<HTMLCanvasElement, CanvasPattern>();
function encher(c: CanvasRenderingContext2D, r: Ret, p: Piso): void {
  let f = PADROES.get(p.imagem); if (!f) PADROES.set(p.imagem, (f = c.createPattern(p.imagem, 'repeat')!));
  f.setTransform(new DOMMatrix().scale(p.metros[0] / p.imagem.width, p.metros[1] / p.imagem.height)); c.fillStyle = f; caixa(c, r);
}
const caixa = (c: CanvasRenderingContext2D, r: Ret) => c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);

const FOTOS = new WeakMap<Modulo, HTMLCanvasElement>();
/** As caixas de um módulo de baixo para cima, sem o telhado, guardadas numa imagem. */
function fotoDoModulo(m: Modulo): HTMLCanvasElement {
  let cv = FOTOS.get(m); if (cv) return cv;
  const k = Math.min(64, 1200 / Math.max(m.largura, m.profundidade)); cv = document.createElement('canvas'); cv.width = Math.ceil((m.largura + SOBRA * 2) * k); cv.height = Math.ceil((m.profundidade + SOBRA * 2) * k);
  const c = cv.getContext('2d')!; c.setTransform(k, 0, 0, k, cv.width / 2, cv.height / 2); c.fillStyle = '#c5baa6'; c.fillRect(-m.largura / 2, -m.profundidade / 2, m.largura, m.profundidade);
  for (const p of [...m.pecas].filter((q) => !ehTelhado(q, m)).sort((a, b) => a.y + a.altura / 2 - b.y - b.altura / 2)) {
    const alto = Math.min(1, Math.max(0, (p.y + p.altura / 2) / 3)), x = p.x - p.largura / 2, z = p.z - p.profundidade / 2;
    c.fillStyle = `rgba(30,18,10,${0.22 * alto})`; c.fillRect(x + 0.09 * alto, z + 0.13 * alto, p.largura, p.profundidade);
    c.fillStyle = clarear(p.cor, 0.06 + alto * 0.1); c.fillRect(x, z, p.largura, p.profundidade);
    if (p.altura > 0.12 && Math.min(p.largura, p.profundidade) * k > 3) { c.strokeStyle = 'rgba(30,18,10,.32)'; c.lineWidth = 1 / k; c.strokeRect(x, z, p.largura, p.profundidade); }
  }
  FOTOS.set(m, cv); return cv;
}
const SOBRA = 1;

function edificio(c: CanvasRenderingContext2D, e: Edificio): void {
  const w = e.largura, d = e.profundidade; encher(c, { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 }, ladrilho(e.corPiso));
  c.fillStyle = 'rgba(40,22,12,.22)'; for (const l of LADOS) for (const [a, b] of trechos(e, l)) { const r = retDaParede(e, l, a, b); c.fillRect(r.x0 + 0.1, r.z0 + 0.14, r.x1 - r.x0, r.z1 - r.z0); }
  for (const l of LADOS) for (const [a, b] of trechos(e, l)) { const r = retDaParede(e, l, a, b); c.fillStyle = escurecer(e.cor, 0.5); caixa(c, r); c.fillStyle = e.cor; c.fillRect(r.x0 + 0.04, r.z0 + 0.04, r.x1 - r.x0 - 0.08, r.z1 - r.z0 - 0.08); }
  for (const p of e.portas) { const r = retDaParede(e, p.lado, p.posicao - p.largura / 2, p.posicao + p.largura / 2); c.fillStyle = '#c8362a'; caixa(c, r); seta(c, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, ...NORMAL[p.lado]); }
}
/** Seta de quem entra, do lado de fora da porta. */
function seta(c: CanvasRenderingContext2D, x: number, z: number, nx: number, nz: number, cor = '#c8362a'): void {
  const p = (longe: number, lado: number): [number, number] => [x + nx * longe + nz * lado, z + nz * longe + nx * lado];
  c.fillStyle = cor; c.strokeStyle = '#fff3d0'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(...p(0.2, 0)); c.lineTo(...p(0.62, -0.3)); c.lineTo(...p(0.62, 0.3)); c.closePath(); c.stroke(); c.fill();
}

export function desenharItem(c: CanvasRenderingContext2D, i: Item, mapa: Mapa): void {
  if (i.tipo === 'rua') { encher(c, pegada(i, mapa), pisoDaRua(i.piso)); return; }
  if (i.tipo === 'calcada') { encher(c, pegada(i, mapa), pisoDaCalcada(i.piso)); return; }
  c.save(); c.translate(i.x, i.z); c.rotate((-giroDe(i) * Math.PI) / 2);
  if (i.tipo === 'edificio') edificio(c, i);
  else if (i.tipo === 'movel') {
    const k = itemDoCatalogo(i.movel), f = oficina.deCima(i.movel);
    if (k && f) { if (!k.chao) { c.fillStyle = 'rgba(40,22,12,.18)'; c.beginPath(); c.ellipse(0.07, 0.1, k.largura / 2, k.profundidade / 2, 0, 0, 7); c.fill(); } c.drawImage(f, -k.largura / 2 - MARGEM, -k.profundidade / 2 - MARGEM, k.largura + MARGEM * 2, k.profundidade + MARGEM * 2); }
    else if (k) { c.fillStyle = k.cor; c.fillRect(-k.largura / 2, -k.profundidade / 2, k.largura, k.profundidade); c.strokeStyle = 'rgba(30,18,10,.6)'; c.lineWidth = 0.05; c.strokeRect(-k.largura / 2, -k.profundidade / 2, k.largura, k.profundidade); }
  } else {
    const m = acharModulo(mapa, i.modulo);
    if (m) { const f = fotoDoModulo(m); c.drawImage(f, -m.largura / 2 - SOBRA, -m.profundidade / 2 - SOBRA, m.largura + SOBRA * 2, m.profundidade + SOBRA * 2); for (const p of m.portas) seta(c, p.x, p.z, ...NORMAL[ladoDaPorta(m, p)]); }
  }
  c.restore();
}

export function desenharMapa(c: CanvasRenderingContext2D, mapa: Mapa, v: Vista): void {
  const t = mapa.terreno, r: Ret = { x0: -t.largura / 2, x1: t.largura / 2, z0: -t.profundidade / 2, z1: t.profundidade / 2 };
  c.fillStyle = '#5a3a2a'; c.fillRect(r.x0 - 0.4, r.z0 - 0.4, t.largura + 0.8, t.profundidade + 0.8); encher(c, r, pisoDoTerreno(t.piso));
  const [vx0, vz0] = v.paraMapa(0, 0), [vx1, vz1] = v.paraMapa(v.w, v.h), aparece = (i: Item) => { const [w, d] = medidas(i, mapa), a = Math.hypot(w, d) / 2 + 1; return i.x + a > vx0 && i.x - a < vx1 && i.z + a > vz0 && i.z - a < vz1; };
  const porCamada: Item[][] = [[], [], [], [], []]; for (const i of mapa.itens) if (aparece(i)) porCamada[camada(i)].push(i);
  porCamada.forEach((lista, n) => {
    for (const i of lista) desenharItem(c, i, mapa);
    if (n === 0) { c.fillStyle = '#f5cf5b'; for (const q of riscosDaRua(mapa)) caixa(c, q); }
    if (n === 1) { c.fillStyle = '#d8d1c3'; for (const q of meiosFios(mapa)) caixa(c, q); }
  });
}

/** Grade por cima do mapa: linha a cada metro, mais forte a cada cinco. De longe, as finas somem. */
export function desenharGrade(c: CanvasRenderingContext2D, v: Vista, mapa: Mapa): void {
  const [x0, z0] = v.paraMapa(0, 0), [x1, z1] = v.paraMapa(v.w, v.h), W = mapa.terreno.largura / 2, D = mapa.terreno.profundidade / 2;
  const linhas = (passo: number, dentro: string, fora: string, menos: number) => {
    for (const [cor, soDentro] of [[fora, false], [dentro, true]] as const) {
      const a = soDentro ? Math.max(x0, -W) : x0, b = soDentro ? Math.min(x1, W) : x1, d = soDentro ? Math.max(z0, -D) : z0, e = soDentro ? Math.min(z1, D) : z1; if (b <= a || e <= d) continue;
      c.save(); if (!soDentro) { c.beginPath(); c.rect(0, 0, v.w, v.h); const [p, q] = v.paraTela(-W, -D); c.rect(p, q, W * 2 * v.escala, D * 2 * v.escala); c.clip('evenodd'); }
      c.strokeStyle = cor; c.lineWidth = 1; c.beginPath();
      for (let x = Math.ceil(a / passo) * passo; x <= b + 1e-6; x += passo) if (!menos || Math.round(x / passo) % menos) { const [p, q] = v.paraTela(x, d), y = v.paraTela(x, e)[1]; c.moveTo(Math.round(p) + 0.5, q); c.lineTo(Math.round(p) + 0.5, y); }
      for (let z = Math.ceil(d / passo) * passo; z <= e + 1e-6; z += passo) if (!menos || Math.round(z / passo) % menos) { const [p, q] = v.paraTela(a, z), y = v.paraTela(b, z)[0]; c.moveTo(p, Math.round(q) + 0.5); c.lineTo(y, Math.round(q) + 0.5); }
      c.stroke(); c.restore();
    }
  };
  if (v.escala >= 9) linhas(1, 'rgba(30,20,10,.13)', 'rgba(255,255,255,.09)', 5);
  linhas(5, 'rgba(30,20,10,.3)', 'rgba(255,255,255,.2)', 0);
}
