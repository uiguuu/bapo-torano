export interface Atalhos { acoes: Record<string, () => void>; fechar: () => void; ativo: () => boolean }

/** Atalhos da rodada. Não valem enquanto alguém digita num campo. */
export function ligarTeclado(a: Atalhos): void {
  addEventListener('keydown', (e) => {
    if (!a.ativo() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), alvo = e.target;
    if (k === 'escape') { a.fechar(); return; }
    const caixa = alvo instanceof HTMLInputElement && alvo.type === 'checkbox';
    if ((alvo instanceof HTMLInputElement && !caixa) || alvo instanceof HTMLTextAreaElement) return;
    if (k === ' ' && (caixa || alvo instanceof HTMLButtonElement)) return; // o próprio botão ou caixinha já responde ao espaço
    if (a.acoes[k] && !e.repeat) { e.preventDefault(); a.acoes[k](); }
  });
}
