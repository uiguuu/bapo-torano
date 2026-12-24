import * as T from 'three';
import { retDaParede, trechos } from '../analise/solidos.ts';
import { comprimento, LADOS, NORMAL } from '../modelo/geometria.ts';
import { PAREDE } from '../modelo/limites.ts';
import type { Edificio, Lado, Modulo, Peca } from '../modelo/tipos.ts';
import { malha, MATERIAL, Molde, tela } from './molde.ts';
import { clarear, escurecer, ladrilho } from './texturas.ts';

/** abertas: sem telhado e com as paredes da frente baixas, como no jogo. fechadas: tudo. cortadas: tudo na altura da cintura. */
export type Modo = 'abertas' | 'fechadas' | 'cortadas';
export const CORTE = 1.3;
const VERGA = 2.15, BAIXA = 0.9;

/** baixas: lados voltados para a câmera, que ficam baixos no modo aberto. */
export function desenharEdificio(e: Edificio, modo: Modo, baixas: ReadonlySet<Lado>): T.Group {
  const g = new T.Group(), m = new Molde(), base = escurecer(e.cor, 0.38), topo = escurecer(e.cor, 0.5), w = e.largura, d = e.profundidade;
  const altura = (l: Lado) => (modo === 'cortadas' ? CORTE : modo === 'abertas' && baixas.has(l) ? BAIXA : e.altura);
  const bloco = (l: Lado, a: number, b: number, y0: number, y1: number, cor: string, folga = 0) => { const r = retDaParede(e, l, a, b); m.caixa(cor, r.x1 - r.x0 + folga * 2, y1 - y0, r.z1 - r.z0 + folga * 2, (r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); };
  for (const l of LADOS) {
    const h = altura(l), [nx, nz] = NORMAL[l];
    for (const [a, b] of trechos(e, l)) {
      bloco(l, a, b, 0, 0.5, base, 0.012); bloco(l, a, b, 0.5, h, e.cor); bloco(l, a, b, h, h + 0.06, topo, 0.02);
      if (h > 2 && b - a > 2.2) for (let k = 0, n = Math.floor((b - a) / 2.6) || 1; k < n; k++) { // janelas
        const u = a + ((k + 0.5) * (b - a)) / n, r = retDaParede(e, l, u - 0.55, u + 0.55), ex = nx ? 0.03 : 0, ez = nz ? 0.03 : 0;
        for (const [cor, k2] of [['#fff3e0', 0], ['#9fd0dc', 0.12]] as const) m.caixa(cor, r.x1 - r.x0 + ex * (k2 ? 3 : 2) - (nx ? 0 : k2), 0.95 - k2, r.z1 - r.z0 + ez * (k2 ? 3 : 2) - (nz ? 0 : k2), (r.x0 + r.x1) / 2, 1.5, (r.z0 + r.z1) / 2);
      }
    }
    for (const p of e.portas) if (p.lado === l) {
      const a = p.posicao - p.largura / 2, b = p.posicao + p.largura / 2;
      if (h > VERGA) { bloco(l, a, b, VERGA, h, e.cor); bloco(l, a, b, h, h + 0.06, topo, 0.02); }
      for (const u of [a, b]) bloco(l, u - 0.05, u + 0.05, 0, Math.min(h + 0.08, VERGA + 0.05), '#7a4022', 0.03);
      if (h > VERGA) bloco(l, a - 0.05, b + 0.05, VERGA - 0.02, VERGA + 0.1, '#7a4022', 0.03);
      bloco(l, a, b, 0, 0.025, '#c8362a');
    }
  }
  if (modo === 'fechadas') telhado(m, e);
  g.add(malha(m.geometria()));
  g.add(chapa(w - 0.02, d - 0.02, 0.006, e.corPiso));
  if (e.nome && modo !== 'cortadas') g.add(...placas(e, modo, baixas));
  return g;
}

function chapa(w: number, d: number, y: number, cor: string): T.Mesh {
  const p = ladrilho(cor), t = new T.CanvasTexture(p.imagem); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / p.metros[0], d / p.metros[1]); t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t, roughness: 0.88 })); m.position.y = y; m.receiveShadow = true; m.userData.proprio = true; return m;
}

function telhado(m: Molde, e: Edificio): void {
  const w = e.largura, d = e.profundidade, h = e.altura + 0.06;
  if (e.telhado === 'laje') {
    m.caixa('#d9ccb4', w, 0.16, d, 0, h + 0.08, 0);
    for (const s of [-1, 1]) m.caixa('#c9bba1', w, 0.4, 0.14, 0, h + 0.3, s * (d / 2 - 0.07)).caixa('#c9bba1', 0.14, 0.4, d, s * (w / 2 - 0.07), h + 0.3, 0);
    m.tubo('#3f7fd0', 0.55, 0.48, 0.8, w / 2 - 1, h + 0.56, -d / 2 + 1, 0, 0, 0, 14).tubo('#2f63a8', 0.6, 0.6, 0.08, w / 2 - 1, h + 0.98, -d / 2 + 1, 0, 0, 0, 14);
    return;
  }
  // Duas águas com a cumeeira no comprimento e um beiral para fora.
  const longo = w >= d, c = (longo ? w : d) + 0.5, meia = (longo ? d : w) / 2 + 0.3, inclina = Math.atan(0.42), lado = meia / Math.cos(inclina), pico = meia * 0.42;
  for (const s of [-1, 1]) {
    const meioAgua = s * (meia / 2), y = h + pico / 2, rx = longo ? s * inclina : 0, rz = longo ? 0 : -s * inclina;
    m.caixa('#cf5f3c', longo ? c : lado, 0.12, longo ? lado : c, longo ? 0 : meioAgua, y, longo ? meioAgua : 0, rx, 0, rz);
    const n = Math.floor(c / 0.6);
    for (let i = 0; i <= n; i++) { const u = (i - n / 2) * 0.6; m.caixa('#b84f30', longo ? 0.09 : lado, 0.17, longo ? lado : 0.09, longo ? u : meioAgua, y, longo ? meioAgua : u, rx, 0, rz); }
  }
  m.caixa('#a8452a', longo ? c + 0.04 : 0.3, 0.14, longo ? 0.3 : c + 0.04, 0, h + pico + 0.05, 0);
  // Empenas, para o vão embaixo do telhado não ficar aberto.
  for (const s of [-1, 1]) {
    const b = (longo ? d : w) / 2, forma = new T.Shape([new T.Vector2(-b, 0), new T.Vector2(b, 0), new T.Vector2(0, b * 0.42 + 0.08)]), g = new T.ExtrudeGeometry(forma, { depth: PAREDE, bevelEnabled: false }).translate(0, 0, -PAREDE / 2), u = s * ((longo ? w : d) / 2 - PAREDE / 2);
    m.por(g, e.cor, longo ? u : 0, h, longo ? 0 : u, 0, longo ? Math.PI / 2 : 0, 0);
  }
}

/** Placa com o nome: na fachada quando ela está inteira; na parede do fundo, por dentro, quando a da frente está baixa. */
function placas(e: Edificio, modo: Modo, baixas: ReadonlySet<Lado>): T.Mesh[] {
  const aberta = modo === 'abertas', candidatas = LADOS.filter((l) => !aberta || !baixas.has(l)).sort((a, b) => (aberta ? comprimento(e, b) - comprimento(e, a) : 0)), l = candidatas[0];
  if (!l) return [];
  const h = 0.62, w = Math.min(comprimento(e, l) - 0.6, Math.max(1.6, e.nome.length * 0.27 + 0.5)), k = 180, dentro = aberta;
  const t = new T.CanvasTexture(tela(Math.round(w * k), Math.round(h * k), (c) => {
    const W = c.canvas.width, H = c.canvas.height; c.fillStyle = '#14513f'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffd45e'; c.lineWidth = 7; c.strokeRect(8, 8, W - 16, H - 16);
    let f = 66; do c.font = `${f}px "Lilita One", "Arial Black", sans-serif`; while (c.measureText(e.nome).width > W - 44 && --f > 18);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c8362a'; c.fillText(e.nome, W / 2 + 3, H / 2 + 6, W - 40); c.fillStyle = '#fff3d0'; c.fillText(e.nome, W / 2, H / 2 + 2, W - 40);
  })); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const [nx, nz] = NORMAL[l], s = dentro ? -1 : 1, afasta = dentro ? -PAREDE - 0.05 : 0.06, m = new T.Mesh(new T.BoxGeometry(w, h, 0.05), [MATERIAL_PLACA, MATERIAL_PLACA, MATERIAL_PLACA, MATERIAL_PLACA, new T.MeshStandardMaterial({ map: t, roughness: 0.7 }), MATERIAL_PLACA]);
  m.position.set(nx * (e.largura / 2 + afasta), Math.min(e.altura - 0.36, 2.72), nz * (e.profundidade / 2 + afasta)); m.rotation.y = Math.atan2(nx * s, nz * s); m.castShadow = true; m.userData.proprio = true;
  return [m];
}
const MATERIAL_PLACA = new T.MeshStandardMaterial({ color: '#0f3d30', roughness: 0.8 });

/** Uma tampa alta que cobre boa parte do piso é tratada como telhado. */
export const ehTelhado = (p: Peca, m: Modulo): boolean => p.y - p.altura / 2 >= 2 && p.largura * p.profundidade > m.largura * m.profundidade * 0.3;
export function geometriaDoModulo(m: Modulo, modo: Modo): T.BufferGeometry {
  const k = new Molde();
  for (const p of m.pecas) {
    const y0 = p.y - p.altura / 2; let y1 = p.y + p.altura / 2;
    if (modo === 'cortadas') { if (y0 >= CORTE) continue; y1 = Math.min(y1, CORTE); } else if (modo === 'abertas' && ehTelhado(p, m)) continue;
    k.caixa(p.cor, p.largura, y1 - y0, p.profundidade, p.x, (y0 + y1) / 2, p.z);
  }
  return k.geometria();
}
/** Fundo claro sob o módulo, para ele não parecer solto na grama quando não traz piso próprio. */
export function soleira(m: Modulo): T.Mesh { const x = malha(new Molde().caixa(clarear('#b9ad98', 0.1), m.largura, 0.055, m.profundidade, 0, -0.03, 0).geometria(), MATERIAL, false); x.userData.proprio = true; return x; }
