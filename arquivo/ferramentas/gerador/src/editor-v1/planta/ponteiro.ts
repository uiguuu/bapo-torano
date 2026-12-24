/** Mouse, caneta e dedos no mesmo lugar. Um ponteiro age na cena; dois dedos sempre deslizam e aproximam. Posições em pixels da área. */
export interface Toque { x: number; y: number; ev: PointerEvent }
export interface Escuta {
  baixa(t: Toque): void; move(t: Toque): void; solta(t: Toque, cancelado: boolean): void;
  paira?(t: Toque | null): void;
  dois(dx: number, dy: number, f: number, x: number, y: number): void;
  roda(ev: WheelEvent, x: number, y: number): void;
}
export function ouvirPonteiro(el: HTMLElement, e: Escuta): void {
  const ativos = new Map<number, Toque>(); let dupla = false;
  const ler = (ev: PointerEvent): Toque => { const r = el.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top, ev }; };
  const par = () => { const [a, b] = [...ativos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  el.addEventListener('pointerdown', (ev) => {
    if (ativos.size >= 2) return;
    const t = ler(ev); ativos.set(ev.pointerId, t); el.setPointerCapture(ev.pointerId);
    if (ativos.size === 2) { dupla = true; e.solta([...ativos.values()][0], true); return; }
    dupla = false; e.baixa(t);
  });
  el.addEventListener('pointermove', (ev) => {
    const t = ler(ev);
    if (!ativos.has(ev.pointerId)) { if (ev.pointerType !== 'touch') e.paira?.(t); return; }
    if (ativos.size === 2) { const a = par(); ativos.set(ev.pointerId, t); const b = par(); e.dois(b.x - a.x, b.y - a.y, b.d / a.d, b.x, b.y); return; }
    ativos.set(ev.pointerId, t); if (!dupla) e.move(t);
  });
  const fim = (ev: PointerEvent, cancelado: boolean) => { if (!ativos.delete(ev.pointerId)) return; if (!dupla) e.solta(ler(ev), cancelado); if (!ativos.size) dupla = false; };
  el.addEventListener('pointerup', (ev) => fim(ev, false)); el.addEventListener('pointercancel', (ev) => fim(ev, true));
  el.addEventListener('pointerleave', () => { if (!ativos.size) e.paira?.(null); });
  el.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = el.getBoundingClientRect(); e.roda(ev, ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
  el.addEventListener('contextmenu', (ev) => ev.preventDefault());
}
/** Roda do mouse e pinça do touchpad na mesma medida. */
export const fatorDaRoda = (ev: WheelEvent): number => Math.exp(-Math.max(-120, Math.min(120, ev.deltaMode ? ev.deltaY * 30 : ev.deltaY)) * (ev.ctrlKey ? 0.01 : 0.0016));
