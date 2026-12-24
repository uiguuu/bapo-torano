import { MURETA, retDaParede, trechos } from '../analise/solidos.ts';
import { andaresDe, aparece, lanceDe, vaosDaLaje } from '../modelo/alturas.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, giroDe, girarRet, inverso, LADOS, ladoDaPorta, medidas, mover, NORMAL, pegada } from '../modelo/geometria.ts';
import { ehMancha, manchas } from '../modelo/manchas.ts';
import { fiosDaMancha, meiosFios, riscosDaRua, riscosDaVia } from '../modelo/pintura.ts';
import type { P } from '../modelo/poligonos.ts';
import { camada } from '../modelo/acoes.ts';
import type { Cruzamento, Edificio, Item, Ligacao, Mapa, Modulo, Ret, Via } from '../modelo/tipos.ts';
import { listrasDaFaixa } from '../cena/chao.ts';
import { ehTelhado } from '../cena/construcoes.ts';
import { COR_DA_QUEBRA, temTerraco } from '../cena/edificio.ts';
import { MARGEM, oficina } from '../cena/oficina.ts';
import { clarear, escurecer, ladrilho, pisoDaCalcada, pisoDaRua, pisoDoTerreno, type Piso } from '../cena/texturas.ts';
import { curvasDeNivel, sombrear } from './niveis.ts';
import type { Vista } from './vista.ts';

/** Desenha as peças vistas de cima, em metros: quem chama já pôs o centro e a escala no contexto. */
const PADROES = new WeakMap<HTMLCanvasElement, CanvasPattern>();
/** Vários polígonos de uma vez, sem emenda entre eles. */
function trilha(polis: readonly (readonly P[])[]): Path2D { const t = new Path2D(); for (const p of polis) { p.forEach((q, i) => (i ? t.lineTo(...q) : t.moveTo(...q))); t.closePath(); } return t; }
function encher(c: CanvasRenderingContext2D, r: Ret | Path2D, p: Piso): void {
  let f = PADROES.get(p.imagem); if (!f) PADROES.set(p.imagem, (f = c.createPattern(p.imagem, 'repeat')!));
  f.setTransform(new DOMMatrix().scale(p.metros[0] / p.imagem.width, p.metros[1] / p.imagem.height)); c.fillStyle = f; if (r instanceof Path2D) { c.fill(r, 'nonzero'); c.strokeStyle = f; c.lineWidth = 0.03; c.stroke(r); } else caixa(c, r);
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

/** Uma peça da V1 tem só o térreo; aqui cada piso tem as próprias paredes. Olhando mais alto que o prédio, aparece o telhado. */
function edificio(c: CanvasRenderingContext2D, e: Edificio, mapa: Mapa, andar: number): void {
  const w = e.largura, d = e.profundidade, n = andaresDe(e), todo = { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 };
  if (andar > n || (andar === n && !temTerraco(e))) { coberta(c, e, todo); return; }
  const terraco = andar === n; encher(c, todo, ladrilho(terraco ? '#c9bfae' : e.corPiso));
  if (andar) for (const f of vaosDaLaje(mapa, pegada(e, mapa), andar)) { const r = girarRet(mover(f, -e.x, -e.z), inverso(e.giro)); c.fillStyle = 'rgba(28,16,10,.72)'; caixa(c, r); }
  const cheios = LADOS.flatMap((l) => { const m = (NORMAL[l][0] ? d : w) / 2; return (terraco ? [[-m, m] as const] : trechos(e, l, andar)).map(([p, q]) => retDaParede(e, l, p, q)); });
  c.fillStyle = 'rgba(40,22,12,.22)'; for (const r of cheios) c.fillRect(r.x0 + 0.1 * (terraco ? MURETA / 3 : 1), r.z0 + 0.14 * (terraco ? MURETA / 3 : 1), r.x1 - r.x0, r.z1 - r.z0);
  for (const r of cheios) { c.fillStyle = escurecer(e.cor, 0.5); caixa(c, r); c.fillStyle = terraco ? clarear(e.cor, 0.35) : e.cor; c.fillRect(r.x0 + 0.04, r.z0 + 0.04, r.x1 - r.x0 - 0.08, r.z1 - r.z0 - 0.08); }
  if (terraco) return; const deste = (v: { andar?: number }) => (v.andar ?? 0) === andar, vao = (v: { lado: Edificio['portas'][number]['lado']; posicao: number; largura: number }) => retDaParede(e, v.lado, v.posicao - v.largura / 2, v.posicao + v.largura / 2);
  for (const j of e.janelas ?? []) if (deste(j)) { const r = vao(j), nx = NORMAL[j.lado][0] ? 1 : 0; c.fillStyle = j.quebra ? COR_DA_QUEBRA[j.quebra] : '#fff3e0'; caixa(c, r); c.fillStyle = '#6fc4dc'; c.fillRect(r.x0 + (nx ? 0.06 : 0.05), r.z0 + (nx ? 0.05 : 0.06), r.x1 - r.x0 - (nx ? 0.12 : 0.1), r.z1 - r.z0 - (nx ? 0.1 : 0.12)); }
  for (const p of e.portas) if (deste(p)) { const r = vao(p); c.fillStyle = '#c8362a'; caixa(c, r); seta(c, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, ...NORMAL[p.lado]); }
  for (const q of e.quebras ?? []) if (deste(q)) { const r = vao(q), deitada = NORMAL[q.lado][0] === 0, L = deitada ? r.x1 - r.x0 : r.z1 - r.z0; c.save(); c.beginPath(); c.rect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); c.clip(); c.strokeStyle = COR_DA_QUEBRA[q.quebra]; c.lineWidth = 0.12; for (let u = -0.2; u < L + 0.2; u += 0.28) { c.beginPath(); if (deitada) { c.moveTo(r.x0 + u, r.z1); c.lineTo(r.x0 + u + 0.2, r.z0); } else { c.moveTo(r.x0, r.z0 + u); c.lineTo(r.x1, r.z0 + u + 0.2); } c.stroke(); } c.restore(); c.strokeStyle = COR_DA_QUEBRA[q.quebra]; c.lineWidth = 0.05; c.strokeRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); }
}
function coberta(c: CanvasRenderingContext2D, e: Edificio, r: Ret): void {
  const telha = e.telhado === 'telha', w = e.largura, d = e.profundidade; c.fillStyle = telha ? '#cf5f3c' : '#d9ccb4'; caixa(c, r); if (!telha) { c.strokeStyle = '#b3a68c'; c.lineWidth = 0.14; c.strokeRect(r.x0 + 0.1, r.z0 + 0.1, w - 0.2, d - 0.2); return; }
  const longo = w >= d; c.strokeStyle = 'rgba(110,42,22,.5)'; c.lineWidth = 0.08; c.beginPath(); for (let u = 0.3; u < (longo ? w : d); u += 0.6) if (longo) { c.moveTo(r.x0 + u, r.z0); c.lineTo(r.x0 + u, r.z1); } else { c.moveTo(r.x0, r.z0 + u); c.lineTo(r.x1, r.z0 + u); } c.stroke(); c.fillStyle = '#a8452a'; if (longo) c.fillRect(r.x0, -0.12, w, 0.24); else c.fillRect(-0.12, r.z0, 0.24, d);
}
/** Escada com os degraus, rampa com a seta e elevador com o X. A seta aponta para onde sobe. */
function ligacao(c: CanvasRenderingContext2D, l: Ligacao, mapa: Mapa): void {
  const w = l.largura / 2, d = l.profundidade / 2, k = lanceDe(l, mapa), corre = d - k.corre; c.fillStyle = l.forma === 'elevador' ? '#dfe9ec' : '#cfc4b0'; c.fillRect(-w, -d, w * 2, d * 2); c.strokeStyle = '#2f4f5e'; c.lineWidth = 0.07; c.lineCap = 'butt';
  if (l.forma === 'elevador') { c.strokeRect(-w + 0.1, -d + 0.1, w * 2 - 0.2, d * 2 - 0.2); c.beginPath(); c.moveTo(-w + 0.1, -d + 0.1); c.lineTo(w - 0.1, d - 0.1); c.moveTo(w - 0.1, -d + 0.1); c.lineTo(-w + 0.1, d - 0.1); c.stroke(); }
  else {
    if (l.forma === 'escada') { c.strokeStyle = 'rgba(60,45,30,.6)'; c.lineWidth = 0.045; c.beginPath(); for (let i = 0; i <= k.degraus; i++) { const z = d - (k.corre * i) / k.degraus; c.moveTo(-w, z); c.lineTo(w, z); } c.stroke(); }
    c.strokeStyle = '#2f4f5e'; c.lineWidth = 0.08; c.strokeRect(-w + 0.04, -d + 0.04, w * 2 - 0.08, d * 2 - 0.08); const [a, b] = k.sobe >= 0 ? [d - 0.25, corre + 0.3] : [corre + 0.25, d - 0.3], s = Math.sign(b - a); c.beginPath(); c.moveTo(0, a); c.lineTo(0, b); c.moveTo(-0.24, b - s * 0.32); c.lineTo(0, b); c.lineTo(0.24, b - s * 0.32); c.strokeStyle = '#c8362a'; c.lineWidth = 0.1; c.stroke();
  }
}
/** Rua ou calçada em pedaços. classe separa a passada do asfalto da passada das calçadas, que ficam por cima. */
function curva(c: CanvasRenderingContext2D, i: Via | Cruzamento, mapa: Mapa, classe?: 'rua' | 'calcada'): void {
  const m = manchas(i), de = (q: string) => m.filter((x) => x.classe === q).map((x) => x.poli), rua = de('rua'), passeio = de('calcada');
  if (classe !== 'calcada' && rua.length) { encher(c, trilha(rua), pisoDaRua((i.tipo === 'via' && i.classe === 'calcada' ? 'asfalto' : i.piso) as 'asfalto')); c.fillStyle = '#f5cf5b'; if (i.tipo === 'via') c.fill(trilha(riscosDaVia(i, mapa))); else { c.fillStyle = '#f3efe4'; c.fill(trilha(listrasDaFaixa(i))); } }
  if (classe !== 'rua' && passeio.length) { encher(c, trilha(passeio), pisoDaCalcada(i.tipo === 'via' && i.classe === 'calcada' ? (i.piso as 'ondas') : 'ondas')); c.fillStyle = '#d8d1c3'; c.fill(trilha(fiosDaMancha(i))); }
}
/** Seta de quem entra, do lado de fora da porta. */
function seta(c: CanvasRenderingContext2D, x: number, z: number, nx: number, nz: number, cor = '#c8362a'): void {
  const p = (longe: number, lado: number): [number, number] => [x + nx * longe + nz * lado, z + nz * longe + nx * lado];
  c.fillStyle = cor; c.strokeStyle = '#fff3d0'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(...p(0.2, 0)); c.lineTo(...p(0.62, -0.3)); c.lineTo(...p(0.62, 0.3)); c.closePath(); c.stroke(); c.fill();
}

export function desenharItem(c: CanvasRenderingContext2D, i: Item, mapa: Mapa, andar = 0): void {
  if (i.tipo === 'rua') { encher(c, pegada(i, mapa), pisoDaRua(i.piso)); return; }
  if (i.tipo === 'calcada') { encher(c, pegada(i, mapa), pisoDaCalcada(i.piso)); return; }
  if (ehMancha(i)) { curva(c, i, mapa); return; }
  c.save(); c.translate(i.x, i.z); c.rotate((-giroDe(i) * Math.PI) / 2);
  if (i.tipo === 'edificio') edificio(c, i, mapa, andar);
  else if (i.tipo === 'ligacao') ligacao(c, i, mapa);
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

/** andar: o piso que se está olhando. so: esconde o que não é dele. */
export function desenharMapa(c: CanvasRenderingContext2D, mapa: Mapa, v: Vista, andar = 0, so = false): void {
  const t = mapa.terreno, r: Ret = { x0: -t.largura / 2, x1: t.largura / 2, z0: -t.profundidade / 2, z1: t.profundidade / 2 };
  c.fillStyle = '#5a3a2a'; c.fillRect(r.x0 - 0.4, r.z0 - 0.4, t.largura + 0.8, t.profundidade + 0.8); encher(c, r, pisoDoTerreno(t.piso)); sombrear(c, mapa);
  const [vx0, vz0] = v.paraMapa(0, 0), [vx1, vz1] = v.paraMapa(v.w, v.h), naTela = (i: Item) => { const [w, d] = medidas(i, mapa), a = Math.hypot(w, d) / 2 + 1; return i.x + a > vx0 && i.x - a < vx1 && i.z + a > vz0 && i.z - a < vz1; };
  const porCamada: Item[][] = [[], [], [], [], []]; for (const i of mapa.itens) if (naTela(i) && aparece(i, mapa, andar, so)) porCamada[camada(i)].push(i);
  // O cruzamento cobre o que passa por baixo; as faixas soltas vêm depois dele.
  porCamada[2].sort((a, b) => Number(b.tipo === 'cruzamento') - Number(a.tipo === 'cruzamento'));
  porCamada.forEach((lista, n) => {
    if (n === 1) for (const i of porCamada[0]) if (i.tipo === 'via') curva(c, i, mapa, 'calcada');
    // De um piso alto, o chão da rua recua para o piso aparecer.
    if (n === 3 && (andar || so)) { c.fillStyle = so ? 'rgba(13,51,41,.72)' : 'rgba(13,51,41,.34)'; caixa(c, r); }
    if (n === 3) curvasDeNivel(c, mapa, v.escala);
    for (const i of lista) if (n === 0 && i.tipo === 'via') curva(c, i, mapa, 'rua'); else desenharItem(c, i, mapa, andar);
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
