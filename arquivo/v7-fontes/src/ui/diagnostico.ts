import type { Palco } from '../cena/palco.ts';
import type { Quadros } from '../jogo/quadros.ts';
import { emMarcha, hostil } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import type { Evento, TipoEvento } from '../sim/tipos.ts';
import { focos } from '../sim/focos.ts';
import { pontos } from '../sim/regras/bagunca.ts';
import { descrever, lugarDe } from './anotacoes.ts';
import { $, botao, el, numero, relogio } from './dom.ts';
import { entrada } from './textos.ts';

const INTERVALO = 250, PRESO = 8, ULTIMOS = 80;
/** Barulho demais para a lista: some para o resto aparecer. */
const MIUDEZAS: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['curioso', 'poca', 'aterrissou', 'motivo', 'abaixou', 'ferido', 'pegou', 'cansou', 'soltou', 'arrumou', 'escapuliu', 'trombada', 'freou', 'buzinou']);
const ms = (v: number) => `${numero(v, 2)} ms`;

/** Painel de números. O ritmo da tela e o custo do jogo aparecem separados porque são coisas diferentes. */
export class Diagnostico {
  private ultimo = 0;
  private registrados = -1;

  get aberto(): boolean { return !$('diag').hidden; }
  private maisFocos = 0;
  private listados = -1;
  private ancora: { x: number; z: number; t: number }[] = [];
  private visitar: (t: number) => void;
  constructor(visitar: (t: number) => void) { this.visitar = visitar; }
  limpar(): void { this.registrados = this.listados = -1; this.maisFocos = 0; this.ancora = []; }

  /** Quem quer andar e não sai do lugar há alguns segundos de jogo. */
  private presos(m: Mundo): number {
    let n = 0;
    m.pessoas.forEach((p, i) => {
      const a = this.ancora[i];
      if (!a || !emMarcha(p) || p.estado === 'assistindo' || Math.hypot(p.x - a.x, p.z - a.z) > 0.4 || a.t > m.t) this.ancora[i] = { x: p.x, z: p.z, t: m.t };
      else if (m.t - a.t > PRESO) n++;
    });
    return n;
  }

  quadro(m: Mundo, q: Quadros, palco: Palco, eventos: readonly Evento[]): void {
    if (!this.aberto || performance.now() - this.ultimo < INTERVALO) return;
    this.ultimo = performance.now();
    const conta = (f: (p: Mundo['pessoas'][0]) => boolean) => m.pessoas.filter(f).length, c = m.contagem, tela = palco.render.domElement;
    const f = m.fase === 'confusao' ? focos(m).length : 0, fora = m.planta.bairro ? m.registro.find((e) => e.regiao !== 0) : undefined; this.maisFocos = Math.max(this.maisFocos, f);
    const lider = m.pessoas.reduce<Mundo['pessoas'][0] | null>((a, p) => (pontos(p) > (a ? pontos(a) : 0) ? p : a), null);
    this.lista('numeros', [
      ['Tempo', relogio(m.t)],
      ['Envolvidos na rodada', `${m.registro.length} de ${m.pessoas.length}`],
      ['Duração da confusão', m.tPrimeiroGolpe < 0 ? 'não começou' : relogio((m.tFim > 0 ? m.tFim : m.t) - m.tPrimeiroGolpe)],
      ...(m.planta.bairro ? [['Primeiro fora do boteco', fora ? `${m.pessoas[fora.quem].nome}, ${relogio(fora.t)}` : 'ninguém'] as [string, string]] : []),
      ['Focos agora / máximo visto', `${f} / ${this.maisFocos}`],
      ['Presos no caminho', this.presos(m)],
      ['Brigando agora', conta((p) => hostil(p) || p.estado === 'segurado')],
      ['Fugindo / desmaiados', `${conta((p) => p.estado === 'fugindo')} / ${conta((p) => p.estado === 'desmaiado')}`],
      ['Eliminados', c.mortes],
      ['Só curiosos', conta((p) => p.curioso && !p.envolvido)],
      ['Afetados sem brigar', conta((p) => p.afetado && !p.envolvido)],
      ['Arremessos / em terceiros', `${c.arremessos} / ${c.terceiros}`],
      ['Jogados / quedas em cadeia', `${c.jogados} / ${c.emCadeia}`],
      ['Tropeços / escorregões', `${c.tropecos} / ${c.escorregoes}`],
      ['Defesas com cadeira', c.bloqueios],
      ['Mais bagunceiro', lider ? `${lider.nome}, ${pontos(lider)}` : 'ninguém'],
    ]);
    this.lista('custos', [
      ['Quadros exibidos', `${Math.round(q.exibidos)} por s`],
      ['Simulação, por quadro', ms(q.simulacao)],
      ['Desenho no processador', ms(q.desenho)],
      ['Desenho na placa de vídeo', q.gpu === null ? 'indisponível' : ms(q.gpu)],
      ['Chamadas / triângulos', `${palco.render.info.render.calls} / ${numero(palco.render.info.render.triangles / 1000, 0)} mil`],
      ['Resolução interna', `${tela.width}×${tela.height}`],
    ]);
    $('por-lugar').hidden = !m.planta.bairro;
    if (m.planta.bairro) this.lista('lugares', m.envolvidosEm.map((n, i) => [lugarDe(m, i), n] as [string, number]).filter(([, n]) => n > 0));
    if (m.registro.length !== this.registrados) this.registro(m);
    if (eventos.length !== this.listados) { this.listados = eventos.length; this.acontecimentos(m, eventos); }
  }

  private lista(id: string, dados: [string, string | number][]): void {
    $(id).replaceChildren(...dados.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', String(b))]));
  }
  /** Os mais recentes. Clicar leva a revisão até lá. */
  private acontecimentos(m: Mundo, eventos: readonly Evento[]): void {
    const ol = $('acontecimentos'), ult: Evento[] = [];
    for (let i = eventos.length - 1; i >= 0 && ult.length < ULTIMOS; i--) if (!MIUDEZAS.has(eventos[i].tipo)) ult.unshift(eventos[i]);
    ol.replaceChildren(...ult.map((e) => { const l = el('li'), b = botao('', () => this.visitar(e.t)); b.append(el('time', '', relogio(e.t)), `${descrever(e, m)}${m.planta.bairro && e.tipo !== 'entrou' && e.tipo !== 'fim' ? ` · ${lugarDe(m, e.regiao)}` : ''}`); l.append(b); return l; }));
    ol.scrollTop = ol.scrollHeight;
  }
  private registro(m: Mundo): void {
    this.registrados = m.registro.length;
    const ol = $('registro');
    ol.replaceChildren(...m.registro.map((e) => { const l = el('li'); l.append(el('time', '', relogio(e.t)), entrada(e, m.pessoas)); return l; }));
    if (!m.registro.length) ol.append(el('li', '', 'Ninguém ainda.'));
    ol.scrollTop = ol.scrollHeight;
  }
}
