import type { Aviso } from '../analise/avisos.ts';
import type { Resultado } from '../analise/trajeto.ts';
import type { PortaEscolhida } from '../app/loja.ts';
import { vaos } from '../modelo/acoes.ts';
import { alturasDe, andarDe, ateDe, lanceDe } from '../modelo/alturas.ts';
import { paraFora, passagens, pegada, passagemDeEdificio } from '../modelo/geometria.ts';
import { curvaDaVia, paralela, pontosNoMapa } from '../modelo/manchas.ts';
import type { P } from '../modelo/poligonos.ts';
import type { Item, Mapa, Ponto, Ret, Via } from '../modelo/tipos.ts';
import { ALCAS } from '../gestos/alcas.ts';
import type { LugarDePorta } from '../gestos/busca.ts';
import { numerosDasCurvas } from './niveis.ts';
import { desenharGrade, desenharItem, desenharMapa } from './pincel.ts';
import type { Vista } from './vista.ts';

/** Cores dos trajetos. Todas se leem sobre asfalto, pedra e grama, com a borda clara em volta. */
export const CORES_DE_ROTA = ['#d61f7c', '#1f4fc4', '#6b2aa0', '#00716a', '#c2500a'] as const;

export interface Cenario {
  mapa: Mapa; vista: Vista; andar: number; so: boolean; via: Via | null; tracado: readonly P[]; pincel: (Ponto & { raio: number }) | null; selecao: ReadonlySet<string>; porta: PortaEscolhida | null; area: Item | null; realce: readonly string[];
  avisos: readonly Aviso[]; rotas: readonly Resultado[];
  fantasma: { item: Item; serve: boolean; medir: boolean } | null; vaga: LugarDePorta | null;
  cerca: Ret | null; mira: Ponto | null; partida: Ponto | null; ate: Ponto | null;
}
const AMARELO = '#ffd45e', TINTA = '#2a1712', VERMELHO = '#d8352a', REGUA = 20;

export function desenharPlanta(c: CanvasRenderingContext2D, s: Cenario): void {
  const { vista: v, mapa } = s, tela = (r: Ret): [number, number, number, number] => { const [x, y] = v.paraTela(r.x0, r.z0); return [x, y, (r.x1 - r.x0) * v.escala, (r.z1 - r.z0) * v.escala]; };
  const emMetros = (faz: () => void) => { c.save(); c.translate(v.w / 2 - v.x * v.escala, v.h / 2 - v.z * v.escala); c.scale(v.escala, v.escala); faz(); c.restore(); };
  c.clearRect(0, 0, v.w, v.h); emMetros(() => desenharMapa(c, mapa, v, s.andar, s.so)); desenharGrade(c, v, mapa); numerosDasCurvas(c, mapa, v); nomes(c, s);

  const contorno = (r: Ret, cor: string, largura = 2, folga = 2) => { const [x, y, w, h] = tela(r); c.strokeStyle = TINTA; c.lineWidth = largura + 2.5; c.strokeRect(x - folga, y - folga, w + folga * 2, h + folga * 2); c.strokeStyle = cor; c.lineWidth = largura; c.strokeRect(x - folga, y - folga, w + folga * 2, h + folga * 2); };
  /** Peça curva ganha o contorno dela; as outras, o do retângulo que ocupam. */
  const cerco = (i: Item, cor: string, largura = 2, folga = 2) => { if (i.tipo !== 'via') { contorno(pegada(i, mapa), cor, largura, folga); return; } const p = bordaDaVia(i).map((q) => v.paraTela(...q)); c.lineJoin = 'round'; for (const [q, l] of [[TINTA, largura + 2.5], [cor, largura]] as const) { c.strokeStyle = q; c.lineWidth = l; c.beginPath(); p.forEach((k, n) => (n ? c.lineTo(...k) : c.moveTo(...k))); c.closePath(); c.stroke(); } };
  for (const i of mapa.itens) if (s.realce.includes(i.id)) cerco(i, '#ff8a5c', 3, 4);
  for (const i of mapa.itens) if (s.selecao.has(i.id)) cerco(i, AMARELO, s.porta ? 1 : 2);
  rotas(c, s);

  if (s.porta) { const e = mapa.itens.find((i) => i.id === s.porta!.item); const q = e?.tipo === 'edificio' ? vaos(e, s.porta.que ?? 'portas')[s.porta.indice] : null; if (e?.tipo === 'edificio' && q) { const p = passagemDeEdificio(e, q, 0), w = p.nx ? 0.35 : p.largura, d = p.nx ? p.largura : 0.35, x = p.x - p.nx * 0.1, z = p.z - p.nz * 0.1; contorno({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }, AMARELO, 3); } }
  if (s.fantasma) {
    const { item, serve, medir } = s.fantasma, r = pegada(item, mapa); c.globalAlpha = 0.72; emMetros(() => desenharItem(c, item, mapa, s.andar)); c.globalAlpha = 1; cerco(item, serve ? AMARELO : VERMELHO);
    if ('giro' in item && item.tipo !== 'ligacao' && item.tipo !== 'cruzamento') { const m = item.tipo === 'movel' || item.tipo === 'edificio' ? null : passagens(item, mapa); if (!m?.length) { const d = (item.giro % 2 ? r.x1 - r.x0 : r.z1 - r.z0) / 2, [ax, az] = paraFora(item, 0, d + 10 / v.escala), [bx, bz] = paraFora(item, 0, d + 24 / v.escala); flecha(c, v.paraTela(ax, az), v.paraTela(bx, bz)); } }
    if (medir) cotas(c, r, v);
  }
  if (s.vaga) { const { edificio: e, porta: q, serve } = s.vaga, p = passagemDeEdificio(e, q, 0), w = p.nx ? 0.3 : p.largura, d = p.nx ? p.largura : 0.3; const r = { x0: p.x - p.nx * 0.1 - w / 2, x1: p.x - p.nx * 0.1 + w / 2, z0: p.z - p.nz * 0.1 - d / 2, z1: p.z - p.nz * 0.1 + d / 2 }, [x, y, a, b] = tela(r); c.fillStyle = serve ? AMARELO : VERMELHO; c.fillRect(x, y, a, b); contorno(r, serve ? AMARELO : VERMELHO); }
  if (s.area) { const r = pegada(s.area, mapa); for (const a of Object.values(ALCAS)) { const [x, y] = v.paraTela(...a.onde(r)); c.fillStyle = TINTA; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = AMARELO; c.fillRect(x - 4, y - 4, 8, 8); } cotas(c, r, v); }
  if (s.via) for (const [x, z] of pontosNoMapa(s.via)) bolinha(c, v.paraTela(x, z));
  if (s.tracado.length) for (const [x, z] of s.tracado) bolinha(c, v.paraTela(x, z));
  if (s.pincel) { const [x, y] = v.paraTela(s.pincel.x, s.pincel.z); for (const [cor, l] of [[TINTA, 4], [AMARELO, 1.8]] as const) { c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); c.arc(x, y, s.pincel.raio * v.escala, 0, 7); c.stroke(); } }
  avisos(c, s);
  if (s.cerca) { const [x, y, w, h] = tela(s.cerca); c.fillStyle = 'rgba(255,212,94,.16)'; c.fillRect(x, y, w, h); c.strokeStyle = AMARELO; c.lineWidth = 1.5; c.setLineDash([6, 4]); c.strokeRect(x, y, w, h); c.setLineDash([]); }
  if (s.partida) { const a = v.paraTela(s.partida.x, s.partida.z); if (s.ate) { const b = v.paraTela(s.ate.x, s.ate.z); c.strokeStyle = '#fff3d0'; c.lineWidth = 5; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.strokeStyle = CORES_DE_ROTA[0]; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]); } anel(c, a, CORES_DE_ROTA[0]); }
  if (s.mira) { const [x, y] = v.paraTela(s.mira.x, s.mira.z); for (const [cor, l] of [[TINTA, 5], [AMARELO, 2]] as const) { c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x - 4, y); c.moveTo(x + 4, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y - 4); c.moveTo(x, y + 4); c.lineTo(x, y + 14); c.stroke(); } }
  regua(c, v);
}

export const bordaDaVia = (i: Via): P[] => { const l = i.largura / 2 + i.calcada, k = curvaDaVia(i), no = (d: number) => paralela(k, d).map(([x, z]): P => [x + i.x, z + i.z]); return [...no(l), ...no(-l).reverse()]; };
const bolinha = (c: CanvasRenderingContext2D, [x, y]: [number, number]) => { c.beginPath(); c.arc(x, y, 6.5, 0, 7); c.fillStyle = AMARELO; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.stroke(); };
function etiqueta(c: CanvasRenderingContext2D, t: string, x: number, y: number, fundo = TINTA, cor = '#fff3d0', tam = 13): void {
  c.font = `600 ${tam}px "Barlow Semi Condensed", "Segoe UI", sans-serif`; const w = c.measureText(t).width + 10; c.fillStyle = fundo; c.beginPath(); c.roundRect(x - w / 2, y - tam * 0.72, w, tam * 1.44, 4); c.fill(); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.5);
}
const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
function cotas(c: CanvasRenderingContext2D, r: Ret, v: Vista): void { const [x0, y0] = v.paraTela(r.x0, r.z0), [x1, y1] = v.paraTela(r.x1, r.z1); etiqueta(c, `${num(r.x1 - r.x0)} m`, (x0 + x1) / 2, y0 - 19); etiqueta(c, `${num(r.z1 - r.z0)} m`, x1 + 32, (y0 + y1) / 2); }
function nomes(c: CanvasRenderingContext2D, s: Cenario): void {
  const { vista: v, mapa } = s, postos: [number, number, number][] = [];
  if (v.escala >= 13) for (const i of mapa.itens) if (i.tipo === 'ligacao') { // para onde a escada leva
    const de = andarDe(i), ate = ateDe(i); if (s.andar < de || s.andar > Math.max(de, ate)) continue; const k = lanceDe(i, mapa), curto = (n: number) => (n ? `${n}º` : 'térreo'), perto = v.escala >= 34, t = ate > de ? (i.forma === 'elevador' && alturasDe(mapa).plataformaEm(i.x, i.z) ? (perto ? `${curto(de)} ao ${curto(ate)}` : '↕') : s.andar > de ? (perto ? `↓ ${curto(s.andar - 1)}` : '↓') : perto ? `↑ ${curto(ate)}` : '↑') : Math.abs(k.sobe) > 0.1 ? `${k.sobe > 0 ? '+' : '−'}${num(Math.abs(Math.round(k.sobe * 10) / 10))} m` : ''; if (t) { const [x, y] = v.paraTela(i.x, i.z); etiqueta(c, t, x, y, 'rgba(47,79,94,.94)', '#fff3d0', 12); postos.push([x, y, 30]); }
  }
  for (const i of mapa.itens) {
    const nome = i.tipo === 'edificio' ? i.nome : i.tipo === 'modulo' ? mapa.modulos.find((m) => m.id === i.modulo)?.nome : ''; if (!nome) continue;
    const r = pegada(i, mapa), w = (r.x1 - r.x0) * v.escala; if (w < 56) continue;
    const [x, y] = v.paraTela(i.x, r.z0); let t = nome; c.font = '600 13px "Barlow Semi Condensed", "Segoe UI", sans-serif'; while (t.length > 3 && c.measureText(t).width > w + 44) t = `${t.replace(/…$/, '').slice(0, -1).trimEnd()}…`; const meia = c.measureText(t).width / 2 + 8, alto = y + 13; if (postos.some(([a, b, m]) => Math.abs(a - x) < m + meia && Math.abs(b - alto) < 20)) continue; postos.push([x, alto, meia]); etiqueta(c, t, x, y + 13, '#14513f');
  }
}
const anel = (c: CanvasRenderingContext2D, [x, y]: [number, number], cor: string) => { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fillStyle = '#fff3d0'; c.fill(); c.strokeStyle = cor; c.lineWidth = 3.5; c.stroke(); };
function flecha(c: CanvasRenderingContext2D, [ax, ay]: [number, number], [bx, by]: [number, number]): void { const a = Math.atan2(by - ay, bx - ax); c.fillStyle = AMARELO; c.strokeStyle = TINTA; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by); c.lineTo(ax - Math.sin(a) * 8, ay + Math.cos(a) * 8); c.lineTo(ax + Math.sin(a) * 8, ay - Math.cos(a) * 8); c.closePath(); c.stroke(); c.fill(); }

function rotas(c: CanvasRenderingContext2D, s: Cenario): void {
  const { vista: v } = s;
  s.mapa.trajetos.forEach((t, k) => {
    const r = s.rotas.find((q) => q.id === t.id), fora = (p: { andar?: number }) => (p.andar ?? 0) !== s.andar, cor = r && !r.chega ? VERMELHO : CORES_DE_ROTA[k % CORES_DE_ROTA.length], a = v.paraTela(t.de.x, t.de.z), b = v.paraTela(t.para.x, t.para.z), forte = s.selecao.has(t.id) || s.realce.includes(t.id);
    const linha = (pontos: [number, number][], cheia: boolean) => { if (pontos.length < 2) return; c.lineJoin = c.lineCap = 'round'; for (const [q, l] of [['#fff3d0', forte ? 9 : 6], [cor, forte ? 5 : 3]] as const) { c.strokeStyle = q; c.lineWidth = l; if (!cheia && q === cor) c.setLineDash([3, 8]); c.beginPath(); pontos.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.setLineDash([]); } };
    if (r) {
      // O trecho em outro piso fica apagado: a linha cheia é só a do piso que se está olhando.
      if (r.pontos.some((p) => p.y !== undefined)) { const p = r.pontos; let i = 0; while (i < p.length - 1) { let j = i + 1; const f = fora(p[i]); while (j < p.length - 1 && fora(p[j]) === f) j++; c.globalAlpha = f ? 0.35 : 1; linha(p.slice(i, j + 1).map((q) => v.paraTela(q.x, q.z)), true); i = j; } c.globalAlpha = 1; } else linha(r.pontos.map((p) => v.paraTela(p.x, p.z)), true); if (!r.chega) linha([r.pontos.length ? v.paraTela(r.pontos.at(-1)!.x, r.pontos.at(-1)!.z) : a, b], false); }
    anel(c, a, cor); const [x, y] = b; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 15, y - 15, x - 11, y - 29, x, y - 29); c.bezierCurveTo(x + 11, y - 29, x + 15, y - 15, x, y); c.fillStyle = cor; c.strokeStyle = '#fff3d0'; c.lineWidth = 2.5; c.fill(); c.stroke();
    c.font = '700 13px "Barlow Semi Condensed", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(String(k + 1), x, y - 17);
    if (r && !r.chega && r.pontos.length) { const [p, q] = v.paraTela(r.pontos.at(-1)!.x, r.pontos.at(-1)!.z); c.strokeStyle = VERMELHO; c.lineWidth = 4; c.beginPath(); c.moveTo(p - 6, q - 6); c.lineTo(p + 6, q + 6); c.moveTo(p + 6, q - 6); c.lineTo(p - 6, q + 6); c.stroke(); }
  });
}
function avisos(c: CanvasRenderingContext2D, s: Cenario): void {
  for (const a of s.avisos.slice(0, 200)) {
    const [x, y] = s.vista.paraTela(a.x, a.z), grave = a.nivel === 'problema'; c.fillStyle = grave ? VERMELHO : '#f0a81e'; c.strokeStyle = TINTA; c.lineWidth = 2; c.beginPath();
    if (grave) c.arc(x, y, 10, 0, 7); else { c.moveTo(x, y - 11); c.lineTo(x + 11, y + 8); c.lineTo(x - 11, y + 8); c.closePath(); } c.stroke(); c.fill();
    c.font = '700 14px "Barlow Semi Condensed", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = grave ? '#fff' : TINTA; c.fillText('!', x, y + 1);
  }
}
/** Régua de metros no alto e à esquerda, como a da base de corte. */
function regua(c: CanvasRenderingContext2D, v: Vista): void {
  c.fillStyle = '#0d3329'; c.fillRect(0, 0, v.w, REGUA); c.fillRect(0, 0, REGUA, v.h);
  const passo = [1, 5, 10, 20, 50].find((p) => p * v.escala >= 34) ?? 100, fino = passo / 5, [x0, z0] = v.paraMapa(REGUA, REGUA), [x1, z1] = v.paraMapa(v.w, v.h); c.strokeStyle = '#6fa593'; c.lineWidth = 1; c.fillStyle = '#cfe6da'; c.font = '600 11px "Barlow Semi Condensed", "Segoe UI", sans-serif'; c.textBaseline = 'middle'; c.beginPath();
  for (let n = Math.ceil(x0 / fino); n * fino <= x1; n++) { const x = Math.round(v.paraTela(n * fino, 0)[0]) + 0.5, forte = n % 5 === 0; c.moveTo(x, REGUA); c.lineTo(x, forte ? 4 : REGUA - 5); if (forte) { c.textAlign = 'left'; c.fillText(num(n * fino), x + 3, 8); } }
  for (let n = Math.ceil(z0 / fino); n * fino <= z1; n++) { const y = Math.round(v.paraTela(0, n * fino)[1]) + 0.5, forte = n % 5 === 0; c.moveTo(REGUA, y); c.lineTo(forte ? 4 : REGUA - 5, y); if (forte) { c.save(); c.translate(8, y - 3); c.rotate(-Math.PI / 2); c.textAlign = 'left'; c.fillText(num(n * fino), 0, 0); c.restore(); } }
  c.stroke(); c.fillStyle = '#0d3329'; c.fillRect(0, 0, REGUA, REGUA); c.fillStyle = '#6fa593'; c.textAlign = 'center'; c.fillText('m', REGUA / 2, REGUA / 2 + 1);
}
