import type { Mao } from '../gestos/mao.ts';
import { POR_TECLA } from '../ui/paleta.ts';
import type { Arquivos } from './arquivos.ts';
import type { Editor } from './editor.ts';
import type { Loja } from './loja.ts';

interface Partes { loja: Loja; editor: Editor; mao: Mao; aproximar: (f: number) => void; arquivos: Arquivos; verTudo: () => void; verEscolha: () => void }
/** Atalhos da janela inteira. Dentro de um campo de texto ou de uma janela aberta, só passam os de arquivo. */
export function ligarAtalhos({ loja, editor, mao, aproximar, arquivos, verTudo, verEscolha }: Partes): void {
  window.addEventListener('keydown', (ev) => {
    if (document.querySelector('dialog[open]') || ev.isComposing) return;
    const alvo = ev.target as HTMLElement, escrevendo = !!alvo.closest?.('input:not([type="checkbox"]):not([type="color"]), select, textarea'), k = ev.key.toLowerCase(), fazer = (f: () => void) => { ev.preventDefault(); f(); };
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
      if (k === 's') return fazer(() => { if (escrevendo) alvo.blur(); arquivos.guardar(); }); if (k === 'o') return fazer(() => arquivos.escolher()); if (k === 'e') return fazer(() => { if (escrevendo) alvo.blur(); arquivos.exportar(); });
      if (escrevendo) return;
      if (k === 'z') return fazer(() => (ev.shiftKey ? editor.refazer() : editor.desfazer())); if (k === 'y') return fazer(() => editor.refazer()); if (k === 'd') return fazer(() => editor.duplicar()); if (k === 'a') return fazer(() => editor.escolherTudo());
      return;
    }
    if (escrevendo && k === 'escape') { alvo.blur(); return; }
    if (ev.altKey || escrevendo) return;
    if (k === 'escape') { if (mao.largar()) return; if (loja.ferramenta.tipo !== 'selecionar') loja.usar({ tipo: 'selecionar' }); else loja.escolher([]); return; }
    if (k === 'delete' || k === 'backspace') return fazer(() => { if (!loja.mexendo && !mao.voltarPonto()) editor.apagar(); });
    if (k === 'r') return fazer(() => { if (loja.mexendo) return; const v = ev.shiftKey ? 1 : -1; if (['movel', 'modulo', 'ligacao', 'cruzamento'].includes(loja.ferramenta.tipo)) editor.girarNova(v); else editor.girar(v); });
    if (k === 'f') return fazer(verTudo); if (k === 'g') return fazer(verEscolha); if (k === '+' || k === '=') return fazer(() => aproximar(1.3)); if (k === '-') return fazer(() => aproximar(1 / 1.3));
    if (k === 'pageup' || k === 'pagedown') return fazer(() => loja.verAndar(loja.andar + (k === 'pageup' ? 1 : -1))); if (k === 'i' && !ev.shiftKey) return fazer(() => { if (loja.pisos > 1) loja.verAndar(loja.andar, !loja.so); });
    const f = POR_TECLA.get(k); if (f && !ev.shiftKey) fazer(() => loja.usar(f));
  });
}
