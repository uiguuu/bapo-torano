export interface Atalhos { acoes: Record<string, () => void>; velocidade: (v: number) => void; fechar: () => void; ativo: () => boolean }

/** Atalhos da rodada. Não valem enquanto alguém digita num campo ou usa um controle deslizante. */
export function ligarTeclado(a: Atalhos): void {
  addEventListener('keydown', (e) => {
    if (!a.ativo() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), alvo = e.target;
    if (k === 'escape') { a.fechar(); return; }
    const caixa = alvo instanceof HTMLInputElement && alvo.type === 'checkbox';
    if ((alvo instanceof HTMLInputElement && !caixa && alvo.id !== 'tempo') || alvo instanceof HTMLSelectElement || alvo instanceof HTMLTextAreaElement) return;
    if (k === ' ' && (caixa || alvo instanceof HTMLButtonElement)) return; // o próprio botão ou caixinha já responde ao espaço
    if (a.acoes[k]) { if (!e.repeat) { e.preventDefault(); a.acoes[k](); } }
    else if (k === '1' || k === '2' || k === '3') a.velocidade([0.5, 1, 2][Number(k) - 1]);
  });
}
