import type { Palco } from '../cena/palco.ts';

/** Arrastar gira, roda e pinça aproximam, setas e + − fazem o mesmo pelo teclado. */
export function gestos(tela: HTMLCanvasElement, palco: Palco): void {
  const dedos = new Map<number, { x: number; y: number }>(); let vao = 0;
  const distancia = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  tela.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) vao = distancia(); tela.classList.add('girando'); });
  tela.addEventListener('pointermove', (e) => {
    const d = dedos.get(e.pointerId); if (!d || palco.naRua) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (dedos.size === 1) { palco.girar(dx * 0.0095); palco.inclinar(dy * 0.005); } else if (dedos.size === 2) { const v = distancia(); if (vao > 0) palco.aproximar(v / vao); vao = v; }
  });
  const solta = (e: PointerEvent) => { if (!dedos.delete(e.pointerId)) return; if (!dedos.size) { palco.soltar(); tela.classList.remove('girando'); } };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
  tela.addEventListener('wheel', (e) => { e.preventDefault(); if (!palco.naRua) palco.aproximar(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * 0.0016)); }, { passive: false });
  tela.addEventListener('dblclick', () => palco.deFrente());
  tela.addEventListener('keydown', (e) => {
    const f = ({ ArrowLeft: () => palco.girar(-0.3, true), ArrowRight: () => palco.girar(0.3, true), ArrowUp: () => palco.inclinar(0.1), ArrowDown: () => palco.inclinar(-0.1), '+': () => palco.aproximar(1.2), '=': () => palco.aproximar(1.2), '-': () => palco.aproximar(1 / 1.2), Home: () => palco.deFrente() } as Record<string, () => void>)[e.key];
    if (f && !palco.naRua && !e.ctrlKey && !e.metaKey) { e.preventDefault(); f(); }
  });
}
