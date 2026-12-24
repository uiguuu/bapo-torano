import type { Palco } from '../desenho/palco.ts';
import { mais, menos, ponto, type V3 } from '../fisica/contas.ts';
import type { Comando, Mira } from '../fisica/sessao.ts';

export type Ferramenta = 'mover' | 'empurrar' | 'jogar' | 'acender' | 'apagar' | 'explodir';
export interface Mando { mirar(o: V3, d: V3): Mira | null; mandar(c: Comando): void; ferramenta(): Ferramenta; soltarCamera(): void }

/** Mouse e toque. Arrastar o fundo gira; botão direito desliza; roda ou pinça aproxima; em cima de um objeto vale a ferramenta. */
export function ligarPonteiro(tela: HTMLCanvasElement, palco: Palco, j: Mando): void {
  const dedos = new Map<number, { x: number; y: number }>(), cam = palco.camera;
  let modo: 'nada' | 'girar' | 'deslizar' | 'levar' | 'regar' = 'nada', pega: V3 | null = null, pinca = 0, meio = { x: 0, y: 0 };
  /** Ponto do raio na altura da tela em que o objeto foi pego: ele anda num plano de frente para a câmera. */
  const noPlano = (x: number, y: number, p: V3): V3 => { const r = cam.raio(x, y); return mais(r.o, r.d, ponto(menos(p, r.o), r.d)); };
  const usar = (x: number, y: number, m: Mira): void => {
    const r = cam.raio(x, y), f = j.ferramenta();
    if (f === 'empurrar') j.mandar({ t: 'empurrar', o: r.o, d: r.d, forca: 6 });
    else if (f === 'jogar') { const p = m.p; j.mandar({ t: 'jogar', o: mais(p, r.d, -5.5), d: r.d }); }
    else if (f !== 'mover') j.mandar({ t: f, p: m.p });
  };
  tela.addEventListener('pointerdown', (e) => {
    tela.focus({ preventScroll: true }); tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) { if (modo === 'levar') j.mandar({ t: 'largar' }); modo = 'deslizar'; const [a, b] = [...dedos.values()]; pinca = Math.hypot(a.x - b.x, a.y - b.y); meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; }
    if (e.button === 2 || e.button === 1) { modo = 'deslizar'; j.soltarCamera(); return; }
    const r = cam.raio(e.clientX, e.clientY), m = j.mirar(r.o, r.d), f = j.ferramenta(), solto = m && (m.dono.corpo.boneco || m.dono.corpo.rb.isDynamic());
    if (m && f === 'mover' && solto) { j.mandar({ t: 'pegar', o: r.o, d: r.d }); pega = m.p; modo = 'levar'; }
    else if (m && (f === 'jogar' || f === 'acender' || f === 'apagar' || f === 'explodir' || (f === 'empurrar' && (solto || m.dono.pedaco)))) { usar(e.clientX, e.clientY, m); modo = f === 'acender' || f === 'apagar' ? 'regar' : 'nada'; }
    else modo = 'girar';
    tela.classList.toggle('arrastando', modo === 'girar' || modo === 'levar');
  });
  tela.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId);
    if (!antes) { if (e.pointerType === 'mouse') { const r = cam.raio(e.clientX, e.clientY), m = j.mirar(r.o, r.d); tela.classList.toggle('mirando', !!m && (j.ferramenta() !== 'mover' || !!m.dono.corpo.boneco || m.dono.corpo.rb.isDynamic())); } return; }
    const dx = e.clientX - antes.x, dy = e.clientY - antes.y; antes.x = e.clientX; antes.y = e.clientY;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a.x - b.x, a.y - b.y), n = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; cam.aproximar(d / (pinca || d)); cam.deslizar(n.x - meio.x, n.y - meio.y); pinca = d; meio = n; j.soltarCamera(); return; }
    if (modo === 'girar') cam.girar(dx, dy); else if (modo === 'deslizar') cam.deslizar(dx, dy);
    else if (modo === 'levar' && pega) { const p = noPlano(e.clientX, e.clientY, pega); p.y = Math.max(0.1, p.y); j.mandar({ t: 'levar', p }); }
    else if (modo === 'regar') { const r = cam.raio(e.clientX, e.clientY), m = j.mirar(r.o, r.d); if (m) usar(e.clientX, e.clientY, m); }
  });
  const fim = (e: PointerEvent): void => { dedos.delete(e.pointerId); if (modo === 'levar') j.mandar({ t: 'largar' }); modo = 'nada'; pega = null; tela.classList.remove('arrastando'); };
  tela.addEventListener('pointerup', fim); tela.addEventListener('pointercancel', fim);
  tela.addEventListener('contextmenu', (e) => e.preventDefault());
  tela.addEventListener('wheel', (e) => { e.preventDefault(); cam.aproximar(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
}
