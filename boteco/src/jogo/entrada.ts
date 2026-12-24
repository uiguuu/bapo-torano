import type { Foto } from '../cena/retrato.ts';
import { $ } from '../ui/dom.ts';
import { pintarAbertura } from '../ui/telas/abertura.ts';
import { type Grade, medirGrade, vestirGrade } from '../ui/telas/grade.ts';

/** Milissegundos de trabalho seguido antes de passar a vez. */
const FOLEGO = 8;
type Fotografo = (f: Foto) => HTMLCanvasElement;

/**
 * O começo do programa: a tela inicial aparece antes de o bairro existir, e ele é montado aos poucos por trás dela.
 * Quem aperta Começar antes da hora tem o pedido guardado, e ele é atendido assim que tudo fica pronto.
 * Este arquivo não pode puxar a simulação nem a cena: elas só carregam depois que a tela apareceu.
 */
export class Entrada {
  grade!: Grade;
  /** A janela mudou de tamanho. Vem antes de a abertura ser repintada. */
  aoArrumar: (g: Grade) => void = () => {};
  private pedida = false;
  private botao = $('iniciar');
  /** Desde quando a página está ocupada, sem passar a vez. */
  private desde = -Infinity;
  private foto: Fotografo | null = null;
  private retratar: (foto: Fotografo) => void = () => {};

  constructor() {
    this.botao.onclick = () => { this.pedida = true; this.botao.classList.add('apertado'); };
    addEventListener('resize', () => this.arrumar()); this.arrumar();
  }

  /** Refaz as pinturas para a janela de agora. */
  private arrumar(): void {
    const g = (this.grade = medirGrade(innerWidth, innerHeight)); vestirGrade(g); this.aoArrumar(g);
    if ($('abertura').hidden) return;
    this.retratar = pintarAbertura(g); if (this.foto) this.retratar(this.foto);
  }
  /** O Bapinho da abertura depende da cena 3D: entra quando já há com o que fotografar. */
  porBapinho(foto: Fotografo): void { this.foto = foto; this.retratar(foto); }

  /**
   * Deixa o navegador mostrar o que já foi pintado e atender cliques. Se a página mal trabalhou desde a última folga, segue direto.
   * Com o pedido feito, só passa a vez, sem esperar a tela. Numa aba escondida, que não desenha, segue assim mesmo.
   */
  folga = async (): Promise<void> => {
    if (performance.now() - this.desde < FOLEGO) return;
    await new Promise<void>((ok) => {
      const espera = setTimeout(ok, this.pedida ? 0 : 100);
      if (!this.pedida) requestAnimationFrame(() => setTimeout(() => { clearTimeout(espera); ok(); }));
    });
    this.desde = performance.now();
  };

  /** Está tudo pronto: daqui em diante o botão começa na hora, e um pedido guardado é atendido. */
  liberar(comecar: () => void): void {
    this.botao.classList.remove('apertado'); this.botao.onclick = comecar;
    if (this.pedida) comecar();
  }
}
