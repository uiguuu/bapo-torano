import type { Escolhida } from '../jogo/escolhidas.ts';
import type { Favoritos } from '../jogo/favoritos.ts';
import { type Ensaio, ENSAIOS } from '../sim/ensaio.ts';
import { $, botao, el } from './dom.ts';

export interface AcoesMomentos { codigo: () => string; abrir: (codigo: string) => string | null; copiar: () => void; demonstrar: (e: Ensaio) => void }

/** Rodadas para testar, momentos guardados e códigos de teste. Tudo que vem de fora entra como texto puro. */
export class Momentos {
  private f: Favoritos;
  private a: AcoesMomentos;
  constructor(f: Favoritos, escolhidas: readonly Escolhida[], a: AcoesMomentos) {
    this.f = f; this.a = a;
    const nota = $<HTMLInputElement>('nota'), codigo = $<HTMLInputElement>('codigo'), arquivo = $<HTMLInputElement>('arquivo');
    const guardar = () => { if (f.guardar(a.codigo(), nota.value)) { nota.value = ''; this.avisar(f.guardou ? 'Guardado neste navegador.' : 'Guardado só até fechar: o navegador não deixou gravar.'); } else this.avisar('A lista está cheia. Apague algum para guardar outro.'); this.mostrar(); };
    $('guardar').onclick = guardar; nota.onkeydown = (e) => { if (e.key === 'Enter') guardar(); };
    $('copiar-codigo').onclick = a.copiar;
    const abrir = () => { const erro = a.abrir(codigo.value); this.avisar(erro ?? ''); if (!erro) codigo.value = ''; };
    $('abrir-codigo').onclick = abrir; codigo.onkeydown = (e) => { if (e.key === 'Enter') abrir(); };
    $('exportar').onclick = () => {
      const url = URL.createObjectURL(new Blob([f.exportar()], { type: 'application/json' })), l = el('a'); l.href = url; l.download = 'bapo-torano-favoritos.json'; l.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    $('importar').onclick = () => arquivo.click();
    arquivo.onchange = async () => {
      const x = arquivo.files?.[0]; arquivo.value = ''; if (!x) return;
      const r = x.size > 500_000 ? null : f.importar(await x.text());
      this.avisar(!r ? 'Este arquivo não é uma lista de favoritos do jogo.' : `${r.entraram} ${r.entraram === 1 ? 'momento entrou' : 'momentos entraram'}${r.recusados ? `, ${r.recusados} ficaram de fora por repetição ou erro` : ''}.`); this.mostrar();
    };
    $('escolhidas').replaceChildren(...escolhidas.map((e) => this.item(e.titulo, e.repare, () => a.abrir(e.codigo))));
    $('demonstracoes').replaceChildren(...(Object.keys(ENSAIOS) as Ensaio[]).map((e) => this.item(ENSAIOS[e].nome, ENSAIOS[e].explica, () => { a.demonstrar(e); return null; })));
    this.mostrar();
  }
  avisar(t: string): void { $('momentos-aviso').textContent = t; }

  private item(titulo: string, detalhe: string, abrir: () => string | null, apagar?: () => void): HTMLElement {
    const li = el('li'), b = botao('', () => { const erro = abrir(); this.avisar(erro ?? ''); }, 'abrir'); b.append(el('b', '', titulo), el('span', '', detalhe)); li.append(b);
    if (apagar) { const x = botao('×', apagar, 'fechar'); x.setAttribute('aria-label', `Apagar ${titulo}`); li.append(x); }
    return li;
  }
  private mostrar(): void {
    const { f, a } = this;
    $('guardados').replaceChildren(...f.lista.map((v, i) => {
      const q = new URLSearchParams(v.codigo.slice(v.codigo.indexOf('#') + 1)), t = Number(q.get('t') ?? 0);
      return this.item(v.nota || `Rodada ${q.get('rodada')}`, `Rodada ${q.get('rodada')}, em ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, () => a.abrir(v.codigo), () => { f.tirar(i); this.mostrar(); });
    }));
    $('sem-guardados').hidden = f.lista.length > 0; ($('exportar') as HTMLButtonElement).disabled = !f.lista.length;
  }
}
