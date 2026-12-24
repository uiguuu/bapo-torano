import { ajustar, caber, mudados, NOMES_AJUSTE, temRotas } from '../jogo/endereco.ts';
import type { Mapa, Rodada } from '../jogo/partida.ts';
import { AVULSOS, comAvulsos, doPerfil, type Perfil, perfilDe, PERFIS } from '../sim/perfis.ts';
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
  preparo: ['Preparo do golpe', 'Espera antes de acertar. 1× é o da versão 3'],
  contagio: ['Contágio', 'Quanta gente uma briga puxa'],
  teimosia: ['Teimosia', 'Demora mais a cansar e a fugir'],
  fragilidade: ['Fragilidade', 'Cada pancada machuca mais'],
  perigos: ['Botijões', 'Em 1×, uma pancada forte faz explodir'],
  transito: ['Trânsito', 'Em 1×, passam carros na rua'],
  tiroteio: ['Tiroteio', 'Em 1×, seis moradores andam armados'],
  briga: ['Briga nova', 'Em 1×, a briga da versão 6. Em 0×, a da 5'],
  espalha: ['Briga que anda', 'Em 1×, a fuga sai do lugar e conhecidos acodem'],
  motoristas: ['Motoristas', 'Em 1×, moradores dirigem os carros. Precisa de trânsito'],
};
const vezes = (v: number) => `${numero(v, Math.round(v * 100) % 10 ? 2 : 1)}×`;

/** Escolhas de aparência. Valem na hora e não repetem a rodada. */
export interface Visual { sangue: boolean; facetado: boolean; poucos: boolean; estilo: Estilo; /** Quanto a câmera sente explosão e capotamento, de 0 a 1. */ impulso: number }
export type Estilo = 'original' | 'fino' | 'medio' | 'grosso';
/** Quantas linhas o mundo tem fica em cena/pixel. */
export const ESTILOS: [id: Estilo, nome: string][] = [['original', 'Original'], ['medio', 'Pixel art'], ['fino', 'Pixel art, mais detalhe'], ['grosso', 'Pixel art, pixels grandes']];
const VISUAL: [chave: 'sangue' | 'facetado' | 'poucos', nome: string, efeito: string][] = [
  ['sangue', 'Sangue', 'Respingos e marcas no chão'],
  ['facetado', 'Bapinho low poly', 'Desligado, volta o liso da versão 2'],
  ['poucos', 'Movimento em poucos quadros', 'Só no pixel art. Lembra animação desenhada à mão'],
];

/** repetir recomeça a mesma semente com o que mudou. */
export interface AcoesPainel { visual: (v: Visual) => void; repetir: (r: Partial<Rodada>) => void; lugar: (mapa: Mapa) => void; medir: () => void }

const GENTE: Record<Mapa, number[]> = { ladeira: [40, 80, 100, 120, 146], quarteirao: [40, 80, 100, 120, 146], boteco: [26], patio: [26, 50, 100, 250, 500, 1000] };

export class Painel {
  private controles = {} as Record<keyof Ajustes, HTMLInputElement>;
  private acoes: AcoesPainel;
  /** Troca o visual por fora do painel. */
  estilo: (e: Estilo) => void;

  constructor(acoes: AcoesPainel, visual: Visual) {
    this.acoes = acoes;
    const atual = { ...visual }, estilo = $<HTMLSelectElement>('estilo');
    for (const [id, nome] of ESTILOS) estilo.append(new Option(nome, id));
    estilo.value = atual.estilo; estilo.onchange = () => { this.estilo(estilo.value as Estilo); estilo.blur(); };
    this.estilo = (e) => { atual.estilo = e; estilo.value = e; acoes.visual({ ...atual }); };
    for (const [k, nome, efeito] of VISUAL) {
      const l = el('label', 'opcao'), i = el('input'), t = el('span', '', nome); t.append(el('small', '', efeito));
      Object.assign(i, { type: 'checkbox', id: `visual-${k}`, checked: atual[k] });
      i.onchange = () => { atual[k] = i.checked; acoes.visual({ ...atual }); };
      l.append(i, t); $('painel-visual').append(l);
    }
    this.impulso(atual);
    const perfil = $<HTMLSelectElement>('perfil');
    for (const p of PERFIS) perfil.append(new Option(p.nome, p.id));
    const outro = new Option('Personalizado', ''); outro.disabled = true; perfil.append(outro);
    for (const k of AVULSOS) { const c = $<HTMLInputElement>(k); c.onchange = () => acoes.repetir({ ajustes: { ...this.ler(), [k]: c.checked ? 1 : 0 } }); }
    perfil.onchange = () => acoes.repetir({ ajustes: comAvulsos(doPerfil(perfil.value as Perfil['id']), this.ler()) });
    const campos = el('div', 'ajustes');
    for (const n of NOMES_AJUSTE) { const c = this.campo(n); if (AVULSOS.has(n)) c.hidden = true; campos.append(c); } // estes têm a sua própria caixa
    const padrao = botao('Voltar tudo a 1×', () => acoes.repetir({ ajustes: { ...AJUSTES_PADRAO } })); padrao.id = 'ajustes-padrao';
    $('painel-ajustes').append(campos, padrao);

    const lugar = $<HTMLSelectElement>('lugar'), n = $<HTMLSelectElement>('moradores'), rotas = $<HTMLInputElement>('rotas-novas');
    lugar.onchange = () => acoes.lugar(lugar.value as Mapa);
    n.onchange = () => acoes.repetir({ moradores: caber(lugar.value as Mapa, Number(n.value)) });
    rotas.onchange = () => acoes.repetir({ rotas: rotas.checked ? 'novas' : 'natural' });
    $('medir').onclick = acoes.medir;
  }

  /** Quanto a câmera se mexe quando algo explode ou capota no quadro. Golpe nunca mexe nela. */
  private impulso(atual: Visual): void {
    const linha = el('label', 'ajuste'), i = el('input'), v = el('output'), dizer = () => { v.textContent = Number(i.value) ? `${i.value}%` : 'parada'; };
    Object.assign(i, { type: 'range', id: 'visual-impulso', min: '0', max: '100', step: '10', value: String(Math.round(atual.impulso * 100)) }); dizer();
    i.oninput = () => { dizer(); atual.impulso = Number(i.value) / 100; this.acoes.visual({ ...atual }); };
    linha.append(el('span', 'nome', 'Balanço da câmera'), v, i, el('small', '', 'Só em explosão, capotamento e batida forte. No zero, a câmera nunca balança')); $('painel-visual').append(linha);
  }

  private campo(n: keyof Ajustes): HTMLElement {
    const [nome, efeito] = TEXTO[n], linha = el('label', 'ajuste'), i = el('input'), v = el('output'), [min, max] = LIMITES_AJUSTE[n];
    Object.assign(i, { type: 'range', min: String(min), max: String(max), step: max === 1 ? '1' : '0.05', name: n });
    i.oninput = () => { v.textContent = vezes(Number(i.value)); };
    i.onchange = () => this.acoes.repetir({ ajustes: this.ler() });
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
    const p = perfilDe(r.ajustes);
    $('painel-estado').textContent = p?.efeito ? `${p.efeito}.` : `${q === 1 ? '1 ajuste diferente' : `${q} ajustes diferentes`} da versão 3.`;
    ($('perfil') as HTMLSelectElement).value = p?.id ?? '';
    ($('ajustes-padrao') as HTMLButtonElement).disabled = !q;
    $<HTMLSelectElement>('lugar').value = r.mapa;
    const n = $<HTMLSelectElement>('moradores'), opcoes = [...new Set([...GENTE[r.mapa], r.moradores])].sort((a, b) => a - b);
    n.replaceChildren(...opcoes.map((v) => new Option(v.toLocaleString('pt-BR'), String(v)))); n.value = String(r.moradores); n.disabled = opcoes.length < 2;
    for (const k of AVULSOS) { $(`linha-${k}`).hidden = r.mapa !== 'ladeira'; $<HTMLInputElement>(k).checked = r.ajustes[k] >= 0.5; }
    $('linha-rotas').hidden = !temRotas(r.mapa); $<HTMLInputElement>('rotas-novas').checked = r.rotas === 'novas';
  }
}
