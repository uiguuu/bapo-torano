import type { Palco } from '../cena/palco.ts';
import type { Quadros } from '../jogo/quadros.ts';
import { hostil } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import { pontos } from '../sim/regras/bagunca.ts';
import { $, el, numero, relogio } from './dom.ts';
import { entrada } from './textos.ts';

const INTERVALO = 250;
const ms = (v: number) => `${numero(v, 2)} ms`;

/** Painel de números. O ritmo da tela e o custo do jogo aparecem separados porque são coisas diferentes. */
export class Diagnostico {
  private ultimo = 0;
  private registrados = -1;

  get aberto(): boolean { return !$('diag').hidden; }
  limpar(): void { this.registrados = -1; }

  quadro(m: Mundo, q: Quadros, palco: Palco): void {
    if (!this.aberto || performance.now() - this.ultimo < INTERVALO) return;
    this.ultimo = performance.now();
    const conta = (f: (p: Mundo['pessoas'][0]) => boolean) => m.pessoas.filter(f).length, c = m.contagem, tela = palco.render.domElement;
    const lider = m.pessoas.reduce<Mundo['pessoas'][0] | null>((a, p) => (pontos(p) > (a ? pontos(a) : 0) ? p : a), null);
    this.lista('numeros', [
      ['Tempo', relogio(m.t)],
      ['Envolvidos na rodada', `${m.registro.length} de ${m.pessoas.length}`],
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
    if (m.registro.length !== this.registrados) this.registro(m);
  }

  private lista(id: string, dados: [string, string | number][]): void {
    $(id).replaceChildren(...dados.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', String(b))]));
  }
  private registro(m: Mundo): void {
    this.registrados = m.registro.length;
    const ol = $('registro');
    ol.replaceChildren(...m.registro.map((e) => { const l = el('li'); l.append(el('time', '', relogio(e.t)), entrada(e, m.pessoas)); return l; }));
    if (!m.registro.length) ol.append(el('li', '', 'Ninguém ainda.'));
    ol.scrollTop = ol.scrollHeight;
  }
}
