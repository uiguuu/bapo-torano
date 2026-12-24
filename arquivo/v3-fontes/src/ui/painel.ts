import { ajustar, CARGA_MAXIMA, mudados, NOMES_AJUSTE } from '../jogo/endereco.ts';
import type { Rodada } from '../jogo/partida.ts';
import { type Ajustes, AJUSTES_PADRAO, LIMITES_AJUSTE } from '../sim/parametros.ts';
import { $, botao, el, numero } from './dom.ts';

/** Ajustes de desenvolvimento. Cada mudança repete a rodada do começo, com a mesma semente, para dar para comparar. */
const TEXTO: Record<keyof Ajustes, [nome: string, efeito: string]> = {
  agressividade: ['Agressividade', 'Mais gente compra briga e demora a parar'],
  coragem: ['Coragem', 'Menos gente foge e mais gente encara'],
  forca: ['Força', 'Golpes machucam e empurram mais longe'],
  arremesso: ['Arremessos', 'Mais cadeiras e garrafas voando'],
  agarrao: ['Agarrões', 'Mais moradores jogados pelo salão'],
  gravidade: ['Gravidade', 'Menos gravidade, voos mais longos'],
  desmaio: ['Tempo de desmaio', 'Quanto tempo cada um fica apagado'],
  letalidade: ['Letalidade', 'No zero, ninguém morre'],
};
const vezes = (v: number) => `${numero(v, 1)}×`;

/** Escolhas de aparência. Valem na hora e não repetem a rodada. */
export interface Visual { sangue: boolean; facetado: boolean }
const VISUAL: [chave: keyof Visual, nome: string, efeito: string][] = [
  ['sangue', 'Sangue', 'Respingos e marcas no chão'],
  ['facetado', 'Bapinho low poly', 'Desligado, volta o liso da versão 2'],
];

export interface AcoesPainel { visual: (v: Visual) => void; repetir: (ajustes: Ajustes) => void; carga: (habitantes: number | null) => void; medir: () => void }

export class Painel {
  private controles = {} as Record<keyof Ajustes, HTMLInputElement>;
  private acoes: AcoesPainel;

  constructor(acoes: AcoesPainel, visual: Visual) {
    this.acoes = acoes;
    const atual = { ...visual };
    for (const [k, nome, efeito] of VISUAL) {
      const l = el('label', 'opcao'), i = el('input'), t = el('span', '', nome); t.append(el('small', '', efeito));
      Object.assign(i, { type: 'checkbox', id: `visual-${k}`, checked: atual[k] });
      i.onchange = () => { atual[k] = i.checked; acoes.visual({ ...atual }); };
      l.append(i, t); $('painel-visual').append(l);
    }
    const campos = el('div', 'ajustes');
    for (const n of NOMES_AJUSTE) campos.append(this.campo(n));
    const padrao = botao('Restaurar padrão', () => acoes.repetir({ ...AJUSTES_PADRAO })); padrao.id = 'ajustes-padrao';
    $('painel-ajustes').append(campos, padrao);

    const n = $<HTMLSelectElement>('carga');
    n.onchange = () => acoes.carga(n.value ? Math.min(CARGA_MAXIMA, Number(n.value)) : null);
    $('medir').onclick = acoes.medir;
  }

  private campo(n: keyof Ajustes): HTMLElement {
    const [nome, efeito] = TEXTO[n], linha = el('label', 'ajuste'), i = el('input'), v = el('output'), [min, max] = LIMITES_AJUSTE[n];
    Object.assign(i, { type: 'range', min: String(min), max: String(max), step: '0.1', name: n });
    i.oninput = () => { v.textContent = vezes(Number(i.value)); };
    i.onchange = () => this.acoes.repetir(this.ler());
    linha.append(el('span', 'nome', nome), v, i, el('small', '', efeito));
    this.controles[n] = i;
    return linha;
  }
  private ler(): Ajustes {
    return Object.fromEntries(NOMES_AJUSTE.map((n) => [n, ajustar(n, Number(this.controles[n].value))])) as unknown as Ajustes;
  }

  /** Mostra os valores que estão valendo. */
  mostrar(r: Rodada): void {
    for (const n of NOMES_AJUSTE) {
      const i = this.controles[n]; i.value = String(r.ajustes[n]);
      const linha = i.parentElement!; linha.querySelector('output')!.textContent = vezes(r.ajustes[n]); linha.classList.toggle('mudou', r.ajustes[n] !== AJUSTES_PADRAO[n]);
    }
    const q = mudados(r.ajustes).length;
    $('painel-estado').textContent = q ? `Rodada ${r.semente} com ${q === 1 ? '1 ajuste' : `${q} ajustes`}.` : `Rodada ${r.semente} no padrão.`;
    ($('ajustes-padrao') as HTMLButtonElement).disabled = !q;
    ($('carga') as HTMLSelectElement).value = r.carga === null ? '' : String(r.carga);
  }
}
