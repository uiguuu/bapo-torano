import { extremos, xDaColuna, zDaLinha } from '../modelo/relevo.ts';
import type { Mapa, Relevo, Terreno } from '../modelo/tipos.ts';
import type { Vista } from './vista.ts';

/** Curvas de nível e sombra de ladeira, para ler o relevo visto de cima. Feitas uma vez por relevo. */
interface Feito { linhas: { y: number; forte: boolean; traco: Path2D; rotulo: [number, number] | null }[]; sombra: HTMLCanvasElement; passo: number }
const FEITOS = new WeakMap<Relevo, Feito>();
/** Metros entre uma curva e outra: de dez a vinte linhas no mapa todo. */
export const passoDasCurvas = (t: Terreno): number => { const [a, b] = extremos(t); return [0.25, 0.5, 1, 2, 5].find((p) => (b - a) / p <= 16) ?? 10; };

function fazer(t: Terreno, r: Relevo): Feito {
  const [min, max] = extremos(t), passo = passoDasCurvas(t), linhas: Feito['linhas'] = [];
  for (let n = Math.floor(min / passo) + 1; n * passo < max - 1e-6; n++) {
    const y = n * passo + 1e-4, traco = new Path2D(); let rotulo: [number, number] | null = null, perto = Infinity;
    for (let j = 0; j < r.linhas - 1; j++) for (let i = 0; i < r.colunas - 1; i++) {
      const q = [r.alturas[j][i], r.alturas[j][i + 1], r.alturas[j + 1][i + 1], r.alturas[j + 1][i]]; if (Math.min(...q) > y || Math.max(...q) < y) continue;
      const x0 = xDaColuna(t, r, i), x1 = xDaColuna(t, r, i + 1), z0 = zDaLinha(t, r, j), z1 = zDaLinha(t, r, j + 1), c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], p: [number, number][] = [];
      for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if ((a > y) !== (b > y)) { const u = (y - a) / (b - a), [s, w] = c[k], [e, f] = c[(k + 1) % 4]; p.push([s + (e - s) * u, w + (f - w) * u]); } }
      for (let k = 0; k + 1 < p.length; k += 2) { traco.moveTo(...p[k]); traco.lineTo(...p[k + 1]); }
      // O número vai para o lado direito da curva, longe das bordas.
      if (p.length) { const d = Math.abs(p[0][0] - t.largura * 0.36) + Math.abs(p[0][1]) * 0.2; if (d < perto && Math.abs(p[0][1]) < t.profundidade * 0.46) { perto = d; rotulo = p[0]; } }
    }
    linhas.push({ y: n * passo, forte: n % 4 === 0, traco, rotulo });
  }
  const sombra = document.createElement('canvas'); sombra.width = r.colunas; sombra.height = r.linhas; const c = sombra.getContext('2d')!, im = c.createImageData(r.colunas, r.linhas), dx = t.largura / (r.colunas - 1), dz = t.profundidade / (r.linhas - 1), em = (j: number, i: number) => r.alturas[Math.min(r.linhas - 1, Math.max(0, j))][Math.min(r.colunas - 1, Math.max(0, i))];
  for (let j = 0; j < r.linhas; j++) for (let i = 0; i < r.colunas; i++) { const luz = ((em(j, i + 1) - em(j, i - 1)) / (2 * dx)) * 0.55 + ((em(j + 1, i) - em(j - 1, i)) / (2 * dz)) * 0.8, k = (j * r.colunas + i) * 4, v = luz > 0 ? 255 : 20; im.data.set([v, v, luz > 0 ? 220 : 30, Math.min(120, Math.abs(luz) * 190)], k); }
  c.putImageData(im, 0, 0); return { linhas, sombra, passo };
}
const de = (t: Terreno): Feito | null => { const r = t.relevo; if (!r) return null; let f = FEITOS.get(r); if (!f) FEITOS.set(r, (f = fazer(t, r))); return f; };

/** Em metros: quem chama já pôs o centro e a escala. */
export function sombrear(c: CanvasRenderingContext2D, mapa: Mapa): void { const t = mapa.terreno, f = de(t); if (!f) return; c.save(); c.imageSmoothingEnabled = true; c.drawImage(f.sombra, -t.largura / 2, -t.profundidade / 2, t.largura, t.profundidade); c.restore(); }
export function curvasDeNivel(c: CanvasRenderingContext2D, mapa: Mapa, escala: number): void { const f = de(mapa.terreno); if (!f) return; for (const l of f.linhas) { c.strokeStyle = l.forte ? 'rgba(74,38,16,.85)' : 'rgba(74,38,16,.5)'; c.lineWidth = (l.forte ? 1.8 : 1.1) / escala; c.stroke(l.traco); } }
/** Na tela, com o tamanho da letra fixo. */
export function numerosDasCurvas(c: CanvasRenderingContext2D, mapa: Mapa, v: Vista): void {
  const f = de(mapa.terreno); if (!f) return; c.font = '700 11.5px "Barlow Semi Condensed", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; let ultimo = -99;
  for (const l of f.linhas) if (l.rotulo) { const [x, y] = v.paraTela(...l.rotulo); if (Math.abs(y - ultimo) < 17) continue; ultimo = y; const t = `${l.y.toLocaleString('pt-BR')} m`, w = c.measureText(t).width + 6; c.fillStyle = 'rgba(255,243,208,.9)'; c.fillRect(x - w / 2, y - 7, w, 14); c.fillStyle = '#4a2610'; c.fillText(t, x, y + 0.5); }
}
