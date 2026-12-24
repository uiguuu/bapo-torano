import type { Camera } from '../cena/camera.ts';

/** Arrastar desliza, roda aproxima, clique escolhe, dois cliques seguem. Mexe só na câmera e na seleção. */
export function ligarPonteiro(tela: HTMLCanvasElement, camera: Camera, a: { clicar: (x: number, y: number) => void; seguir: () => void; soltar: () => void; aproximou: () => void }): void {
  let ap: { x: number; y: number; moveu: number } | null = null;
  tela.onpointerdown = (e) => { ap = { x: e.clientX, y: e.clientY, moveu: 0 }; tela.setPointerCapture(e.pointerId); };
  tela.onpointermove = (e) => {
    if (!ap) return;
    const dx = e.clientX - ap.x, dy = e.clientY - ap.y;
    ap.moveu += Math.abs(dx) + Math.abs(dy); ap.x = e.clientX; ap.y = e.clientY;
    if (ap.moveu > 5) { tela.classList.add('arrastando'); a.soltar(); camera.arrastar(dx, dy); }
  };
  const largar = () => { ap = null; tela.classList.remove('arrastando'); };
  tela.onpointerup = (e) => { if (ap && ap.moveu <= 5) a.clicar(e.clientX, e.clientY); largar(); };
  tela.onpointercancel = largar;
  tela.addEventListener('wheel', (e) => { e.preventDefault(); a.aproximou(); camera.aproximar(Math.exp(-e.deltaY * 0.0012), e.clientX - innerWidth / 2, e.clientY - innerHeight / 2); }, { passive: false });
  tela.ondblclick = a.seguir;
}
