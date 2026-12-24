import type { Loja } from '../app/loja.ts';
import type { Palco } from '../cena/palco.ts';
import { ALCAS } from '../gestos/alcas.ts';
import type { Mao } from '../gestos/mao.ts';
import { vaoNovo } from '../gestos/novas.ts';
import { pecaNova, vaos } from '../modelo/acoes.ts';
import { alturasDe, aparece } from '../modelo/alturas.ts';
import { passagemDeEdificio, pegada } from '../modelo/geometria.ts';
import { pontosNoMapa } from '../modelo/manchas.ts';
import type { Edificio, Item, Ret, Vao } from '../modelo/tipos.ts';
import { bordaDaVia, CORES_DE_ROTA } from '../planta/sobreposto.ts';

const AMARELO = '#ffd45e', TINTA = '#2a1712', VERMELHO = '#d8352a';
const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Contornos, alças, medidas e grade por cima da prévia. É um canvas à parte, então continua nítido com o pixel art ligado. */
export class SobreMaquete {
  private c: CanvasRenderingContext2D; private tela: HTMLCanvasElement; private palco: Palco; private loja: Loja; private mao: Mao;
  /** Peças sob o ponteiro na lista ou nos avisos. */
  realce: readonly string[] = [];
  constructor(tela: HTMLCanvasElement, palco: Palco, loja: Loja, mao: Mao) { this.tela = tela; this.c = tela.getContext('2d')!; this.palco = palco; this.loja = loja; this.mao = mao; }
  tamanho(w: number, h: number): void { const k = Math.min(2, window.devicePixelRatio || 1); this.tela.width = Math.round(w * k); this.tela.height = Math.round(h * k); this.c.setTransform(k, 0, 0, k, 0, 0); }

  private ponto = (x: number, z: number, alto = 0, andar?: number): [number, number] => this.palco.projetar(x, this.palco.piso(x, z, andar) + alto, z);
  private traco(pontos: readonly (readonly [number, number])[], cor: string, l: number, fecha = false): void { const { c } = this; c.lineJoin = c.lineCap = 'round'; for (const [q, w] of [[TINTA, l + 2.5], [cor, l]] as const) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); pontos.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); if (fecha) c.closePath(); c.stroke(); } }
  private quadra(r: Ret, y = 0): [number, number][] { return [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]].map(([x, z]) => this.palco.projetar(x, y, z)); }
  /** Contorno do chão, com os cantos subindo até a altura da peça. */
  private caixa(i: Item, cor: string, l = 2): void {
    if (i.tipo === 'via' || i.tipo === 'cruzamento' || ((i.tipo === 'rua' || i.tipo === 'calcada') && this.loja.mapa.terreno.relevo)) { const p = i.tipo === 'via' ? bordaDaVia(i) : this.beirada(pegada(i, this.loja.mapa)); this.traco(p.map(([x, z]) => this.ponto(x, z, 0.03, 0)), cor, l, true); return; }
    const r = pegada(i, this.loja.mapa), y0 = this.palco.baseDe(i), alto = this.palco.topo(i), pe = this.quadra(r, y0), teto = this.quadra(r, y0 + alto);
    if (alto > 0.2) { this.traco(teto, cor, Math.max(1, l - 0.5), true); pe.forEach((p, k) => this.traco([p, teto[k]], cor, 1)); }
    this.traco(pe, cor, l, true);
  }
  /** O retângulo com um ponto por metro, para o contorno acompanhar a ladeira. */
  private beirada(r: Ret): [number, number][] { const q: [number, number][] = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]; return q.flatMap(([a, b], k) => { const [c, d] = q[(k + 1) % 4], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b))); return Array.from({ length: n }, (_, u): [number, number] => [a + ((c - a) * u) / n, b + ((d - b) * u) / n]); }); }
  private etiqueta(t: string, x: number, y: number): void { const { c } = this; c.font = '600 13px "Barlow Semi Condensed", "Segoe UI", sans-serif'; const w = c.measureText(t).width + 10; c.fillStyle = TINTA; c.beginPath(); c.roundRect(x - w / 2, y - 9.5, w, 19, 4); c.fill(); c.fillStyle = '#fff3d0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.5); }
  private cotas(r: Ret): void {
    const meio = [this.ponto((r.x0 + r.x1) / 2, r.z1), this.ponto(r.x1, (r.z0 + r.z1) / 2)], centro = this.ponto((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
    [r.x1 - r.x0, r.z1 - r.z0].forEach((v, k) => { const [x, y] = meio[k], d = Math.hypot(x - centro[0], y - centro[1]) || 1; this.etiqueta(`${num(v)} m`, x + ((x - centro[0]) / d) * 24, y + ((y - centro[1]) / d) * 24); });
  }
  /** Pedaço da grade em volta do que está na mão: mostra onde a peça vai encaixar. */
  private grade(x: number, z: number, raio = 4): void {
    const e = this.loja.ajustes.encaixe; if (!e) return; const { c } = this, passo = Math.max(e, 0.5), cx = Math.round(x / passo) * passo, cz = Math.round(z / passo) * passo; c.lineWidth = 1;
    for (let u = -raio; u <= raio + 1e-6; u += passo) { c.strokeStyle = `rgba(255,243,208,${0.5 * (1 - Math.abs(u) / (raio + passo))})`; for (const [a, b] of [[[cx + u, cz - raio], [cx + u, cz + raio]], [[cx - raio, cz + u], [cx + raio, cz + u]]]) { c.beginPath(); c.moveTo(...this.ponto(a[0], a[1])); c.lineTo(...this.ponto(b[0], b[1])); c.stroke(); } }
  }

  desenhar(): void {
    const { c, mao, loja, palco } = this, { mapa, selecao, porta } = loja, k = Math.min(2, window.devicePixelRatio || 1); c.clearRect(0, 0, this.tela.width / k, this.tela.height / k);
    const g = mao.gesto, movendo = g?.tipo === 'mover' ? mapa.itens.find((i) => selecao.has(i.id)) : null, f = mao.fantasma;
    if (f) this.grade(f.item.x, f.item.z); else if (movendo) this.grade(movendo.x, movendo.z);
    for (const i of mapa.itens) { if (this.realce.includes(i.id)) this.caixa(i, '#ff8a5c', 3); if (selecao.has(i.id) && ((palco.modo === 'fechadas' && !loja.so) || aparece(i, mapa, loja.andar, loja.so))) this.caixa(i, AMARELO, porta ? 1 : 2); }
    if (f) { this.caixa(f.item, f.serve ? AMARELO : VERMELHO); if ('giro' in f.item && f.item.tipo !== 'cruzamento') { const r = pegada(f.item, mapa), [nx, nz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][f.item.giro], d = (nx ? r.x1 - r.x0 : r.z1 - r.z0) / 2; this.traco([this.ponto(f.item.x + nx * (d + 0.15), f.item.z + nz * (d + 0.15)), this.ponto(f.item.x + nx * (d + 0.75), f.item.z + nz * (d + 0.75))], AMARELO, 4); } }
    const marca = (e: Edificio, v: Vao, cor: string) => { const p = passagemDeEdificio(e, v, 0), a = p.largura / 2, x = p.x, z = p.z, base = alturasDe(mapa).de(e) + (v.andar ?? 0) * e.altura, j = v as Partial<{ peitoril: number; altura: number; quebra: string }>, y0 = base + (j.peitoril ?? 0), y1 = y0 + (j.altura ?? (j.quebra ? e.altura : 2.1)); this.traco([[x - p.nz * a, z - p.nx * a, y0], [x + p.nz * a, z + p.nx * a, y0], [x + p.nz * a, z + p.nx * a, y1], [x - p.nz * a, z - p.nx * a, y1]].map(([u, w, h]) => palco.projetar(u, h, w)), cor, 3, true); };
    if (porta) { const e = mapa.itens.find((i) => i.id === porta.item); const v = e?.tipo === 'edificio' ? vaos(e, porta.que ?? 'portas')[porta.indice] : null; if (e?.tipo === 'edificio' && v) marca(e, v, AMARELO); }
    if (mao.vaga) marca(mao.vaga.edificio, vaoNovo(mao.vaga.que, mao.vaga.porta), mao.vaga.serve ? AMARELO : VERMELHO);
    if (mao.cerca && g) { const r = mao.cerca, pe = this.quadra(r); c.fillStyle = 'rgba(255,212,94,.2)'; c.beginPath(); pe.forEach((p, n) => (n ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); if (g.tipo === 'area' && r.x1 > r.x0 && r.z1 > r.z0) { this.caixa(pecaNova(g.que, r), AMARELO); this.cotas(r); } else this.traco(pe, AMARELO, 1.5, true); }
    const area = mao.unicaArea(); if (area) { const r = pegada(area, mapa); for (const a of Object.values(ALCAS)) { const [x, y] = this.ponto(...a.onde(r)); c.fillStyle = TINTA; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = AMARELO; c.fillRect(x - 4, y - 4, 8, 8); } this.cotas(r); }
    for (const [x, z] of [...(mao.unicaVia() ? pontosNoMapa(mao.unicaVia()!) : []), ...mao.tracado]) { c.beginPath(); c.arc(...this.ponto(x, z), 6.5, 0, 7); c.fillStyle = AMARELO; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.stroke(); }
    if (mao.pincel) { const { x, z, raio } = mao.pincel; this.traco(Array.from({ length: 40 }, (_, k) => this.ponto(x + Math.cos((k / 20) * Math.PI) * raio, z + Math.sin((k / 20) * Math.PI) * raio, 0.05, 0)), AMARELO, 2, true); }
    if (mao.partida) { const a = this.ponto(mao.partida.x, mao.partida.z), b = mao.aqui; if (b) this.traco([a, this.ponto(b.x, b.z)], CORES_DE_ROTA[0], 2.5); c.beginPath(); c.arc(...a, 8, 0, 7); c.fillStyle = '#fff3d0'; c.fill(); c.strokeStyle = CORES_DE_ROTA[0]; c.lineWidth = 3.5; c.stroke(); }
    if (mao.mira) { const { x, z } = mao.mira; for (const [u, w] of [[1, 0], [0, 1]]) this.traco([this.ponto(x - u * 0.6, z - w * 0.6), this.ponto(x + u * 0.6, z + w * 0.6)], AMARELO, 2); }
  }
}
