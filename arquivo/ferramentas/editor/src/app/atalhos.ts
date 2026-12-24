import type { Planta } from '../planta/planta.ts';
import { POR_TECLA } from '../ui/paleta.ts';
import type { Arquivos } from './arquivos.ts';
import type { Editor } from './editor.ts';
import type { Loja } from './loja.ts';

interface Partes { loja: Loja; editor: Editor; planta: Planta; arquivos: Arquivos; verTudo: () => void; verEscolha: () => void }
/** Atalhos da janela inteira. Dentro de um campo de texto ou de uma janela aberta, só passam os de arquivo. */
export function ligarAtalhos({ loja, editor, planta, arquivos, verTudo, verEscolha }: Partes): void {
  window.addEventListener('keydown', (ev) => {
    if (document.querySelector('dialog[open]') || ev.isComposing) return;
    const alvo = ev.target as HTMLElement, escrevendo = !!alvo.closest?.('input:not([type="checkbox"]):not([type="color"]), select, textarea'), k = ev.key.toLowerCase(), fazer = (f: () => void) => { ev.preventDefault(); f(); };
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
      if (k === 's') return fazer(() => { if (escrevendo) alvo.blur(); arquivos.guardar(); }); if (k === 'o') return fazer(() => arquivos.escolher()); if (k === 'e') return fazer(() => { if (escrevendo) alvo.blur(); arquivos.exportar(); });
      if (escrevendo) return;
      if (k === 'z') return fazer(() => (ev.shiftKey ? editor.refazer() : editor.desfazer())); if (k === 'y') return fazer(() => editor.refazer()); if (k === 'd') return fazer(() => editor.duplicar()); if (k === 'a') return fazer(() => editor.escolherTudo());
      return;
    }
    if (ev.altKey || escrevendo) return;
    if (k === 'escape') { if (planta.largar()) return; if (loja.ferramenta.tipo !== 'selecionar') loja.usar({ tipo: 'selecionar' }); else loja.escolher([]); return; }
    if (k === 'delete' || k === 'backspace') return fazer(() => { if (!loja.mexendo) editor.apagar(); });
    if (k === 'r') return fazer(() => { if (loja.mexendo) return; const v = ev.shiftKey ? 1 : -1; if (['movel', 'modulo'].includes(loja.ferramenta.tipo)) editor.girarNova(v); else editor.girar(v); });
    if (k === 'f') return fazer(verTudo); if (k === 'g') return fazer(verEscolha); if (k === '+' || k === '=') return fazer(() => planta.aproximar(1.3)); if (k === '-') return fazer(() => planta.aproximar(1 / 1.3));
    const f = POR_TECLA.get(k); if (f && !ev.shiftKey) fazer(() => loja.usar(f));
  });
}
