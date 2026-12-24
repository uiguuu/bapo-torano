import type { Causa } from '../../sim/tipos.ts';

export type Icone = Causa | 'raiva' | 'suor' | 'susto' | 'paz' | 'zonzo' | 'gol';
const INK = '#2a1712';
type C = CanvasRenderingContext2D;

/** Desenha um ícone num quadrado de 100 unidades centrado em (0,0). */
export function icone(c: C, i: Icone): void {
  c.save();
  c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK;
  const f = (cor: string) => { c.fillStyle = cor; c.fill(); c.stroke(); };
  const ret = (x: number, y: number, w: number, h: number, r: number, cor: string) => { c.beginPath(); c.roundRect(x, y, w, h, r); f(cor); };
  const cir = (x: number, y: number, r: number, cor: string) => { c.beginPath(); c.arc(x, y, r, 0, 7); f(cor); };
  const lin = (...p: number[]) => { c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
  const txt = (s: string, t: number, cor: string, y = 0) => { c.font = `${t}px "Lilita One"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeText(s, 0, y); c.fillStyle = cor; c.fillText(s, 0, y); };
  switch (i) {
    case 'cerveja': c.rotate(0.5); ret(14, -18, 22, 32, 10, '#fff'); ret(-24, -28, 44, 58, 8, '#f7b733'); ret(-28, -40, 52, 20, 10, '#fffaf0'); c.rotate(-0.5); cir(-34, 30, 7, '#f7b733'); cir(-22, 42, 5, '#f7b733'); break;
    case 'sinuca': lin(-40, 40, 40, -40); c.strokeStyle = '#d9a35c'; c.lineWidth = 4; lin(-38, 38, 38, -38); c.strokeStyle = INK; c.lineWidth = 6; cir(14, 18, 22, '#1d1d24'); c.beginPath(); c.arc(14, 18, 10, 0, 7); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK; c.font = '16px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('8', 14, 19); break;
    case 'futebol': case 'gol': cir(0, 0, 36, '#fff'); c.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 1.2566; c.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); } c.closePath(); c.fillStyle = INK; c.fill(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 1.2566; lin(Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a) * 34, Math.sin(a) * 34); } break;
    case 'puxou-cadeira': case 'cadeira': if (i === 'cadeira') c.rotate(0.35); ret(-26, -42, 14, 50, 5, '#f3b92f'); ret(-26, 0, 50, 13, 5, '#f3b92f'); lin(-20, 14, -24, 42); lin(18, 14, 22, 42); if (i === 'puxou-cadeira') { c.strokeStyle = '#d8352a'; c.lineWidth = 8; lin(4, -22, 38, -22); lin(28, -33, 40, -22, 28, -11); } break;
    case 'conta': ret(-26, -40, 52, 80, 4, '#fff'); c.lineWidth = 5; lin(-14, -22, 14, -22); lin(-14, -8, 14, -8); lin(-14, 6, 6, 6); c.font = '26px "Lilita One"'; c.textAlign = 'center'; c.fillStyle = '#d8352a'; c.fillText('R$', 0, 33); break;
    case 'golpe': ret(-32, -22, 56, 46, 16, '#f2b38a'); for (let k = 0; k < 3; k++) lin(-16 + k * 14, -20, -16 + k * 14, -4); ret(-34, 2, 34, 16, 8, '#f2b38a'); lin(32, -26, 44, -34); lin(36, 0, 48, 0); lin(32, 24, 44, 32); break;
    case 'empurrao': ret(-26, -14, 38, 44, 12, '#f2b38a'); for (let k = 0; k < 4; k++) ret(-26 + k * 10, -40 + Math.abs(k - 1.4) * 5, 11, 34, 5, '#f2b38a'); c.lineWidth = 7; lin(24, -18, 42, -18); lin(24, 2, 46, 2); lin(24, 22, 42, 22); break;
    case 'garrafa': c.rotate(0.5); c.beginPath(); c.moveTo(-8, -44); c.lineTo(8, -44); c.lineTo(8, -20); c.lineTo(17, -6); c.lineTo(17, 40); c.lineTo(-17, 40); c.lineTo(-17, -6); c.lineTo(-8, -20); c.closePath(); f('#7a4318'); c.fillStyle = '#fff1c9'; c.fillRect(-14, 6, 28, 18); break;
    case 'mesa': c.rotate(-0.6); ret(-40, -20, 80, 15, 5, '#d9422f'); lin(-28, -4, -34, 38); lin(28, -4, 34, 38); break;
    case 'esbarrao': c.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283, r = k % 2 ? 20 : 42; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); f('#ffd23f'); break;
    case 'amigo': c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-60, -8, -30, -48, 0, -20); c.bezierCurveTo(30, -48, 60, -8, 0, 34); f('#e8415a'); break;
    case 'separou': case 'paz': ret(-22, -10, 44, 44, 12, '#f2b38a'); for (let k = 0; k < 4; k++) ret(-22 + k * 11, -42 + Math.abs(k - 1.4) * 5, 11, 40, 5, '#f2b38a'); ret(-36, 4, 20, 13, 6, '#f2b38a'); break;
    case 'arremessado': c.beginPath(); c.moveTo(-40, 30); c.quadraticCurveTo(-14, -40, 26, -16); c.lineWidth = 8; c.stroke(); lin(8, -34, 28, -15, 4, 2); cir(-26, 24, 15, '#ec4a88'); break;
    case 'raiva': txt('#@!', 46, '#ff4a36'); break;
    case 'suor': c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(30, 4, 20, 22); c.arc(0, 18, 22, 0.2, Math.PI - 0.2); c.quadraticCurveTo(-30, 4, 0, -36); f('#6cc7f2'); break;
    case 'susto': txt('!', 88, '#ffd23f', 4); break;
    case 'zonzo': c.beginPath(); for (let a = 0; a < 15; a += 0.3) c.lineTo(Math.cos(a) * a * 2.5, Math.sin(a) * a * 2.5); c.lineWidth = 8; c.stroke(); break;
  }
  c.restore();
}
