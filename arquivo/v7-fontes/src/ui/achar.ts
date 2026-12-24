import { vivo } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Pessoa } from '../sim/tipos.ts';
import { buscar } from './busca.ts';
import { $, botao, el } from './dom.ts';
import { agora } from './textos.ts';

/** Procura um morador pelo nome e segue quem for escolhido. Nenhum nome aparece sobre a cena. */
export class Achar {
  private mundo: () => Mundo;
  private escolher: (id: number) => void;
  constructor(mundo: () => Mundo, escolher: (id: number) => void) {
    this.mundo = mundo; this.escolher = escolher;
    const campo = $<HTMLInputElement>('nome');
    campo.oninput = () => this.mostrar();
    campo.onkeydown = (e) => { if (e.key === 'Escape') this.fechar(); else if (e.key === 'Enter') { e.preventDefault(); const p = buscar(mundo().pessoas, campo.value)[0]; if (p) this.ir(p); } };
  }
  abrir(): void { $('achar').hidden = false; const c = $<HTMLInputElement>('nome'); c.value = ''; this.mostrar(); c.focus(); }
  fechar(): void { $('achar').hidden = true; $('procurar').focus(); }
  alternar(): void { if ($('achar').hidden) this.abrir(); else this.fechar(); }

  private ir(p: Pessoa): void { this.escolher(p.id); this.fechar(); }
  private mostrar(): void {
    const m = this.mundo(), q = $<HTMLInputElement>('nome').value, l = buscar(m.pessoas, q);
    $('achados').replaceChildren(...l.map((p) => {
      const li = el('li'), b = botao('', () => this.ir(p)); b.append(el('b', '', p.nome), el('span', vivo(p) ? '' : 'fora', agora(p, m.pessoas))); li.append(b); return li;
    }), ...(q.trim() && !l.length ? [el('li', 'nota', 'Ninguém com esse nome nesta rodada.')] : []));
  }
}
