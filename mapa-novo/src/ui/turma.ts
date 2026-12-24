import type { Turma } from '../jogo/turma.ts';
import { MAXIMO } from '../sim/bairro/povoar.ts';
import { $, el, plural } from './dom.ts';

const NO_PLACAR = 12;
/** A lista de nomes do chat e o placar geral. Nomes entram sempre como texto. */
export class PainelTurma {
  private turma: Turma;
  private certeza = false;
  /** Guarda o que está escrito na lista. Ela também vale assim que a pessoa sai do campo, e nunca recomeça a rodada. */
  usar: () => void;
  constructor(turma: Turma) {
    this.turma = turma;
    const lista = $<HTMLTextAreaElement>('nomes'); lista.value = turma.nomes.join('\n');
    const aviso = (n: number) => { $('nomes-aviso').textContent = n > MAXIMO ? `${n} nomes. Cabem ${MAXIMO} por rodada, então cada uma sorteia quem entra.` : n ? `${plural(n, 'nome', 'nomes')} na lista.` : 'Cole a lista aqui. Sem ela, o bairro usa moradores inventados.'; };
    aviso(turma.nomes.length);
    this.usar = () => { aviso(turma.usar(lista.value)); lista.value = turma.nomes.join('\n'); };
    lista.onchange = this.usar;
    $('zerar').onclick = () => { if (this.certeza) turma.zerar(); this.certeza = !this.certeza; this.mostrar(); };
    $('soma').addEventListener('toggle', () => { this.certeza = false; this.mostrar(); }); this.mostrar();
  }
  mostrar(): void {
    const { turma } = this, l = turma.placar(), z = $('zerar');
    $('soma-t').textContent = turma.rodadas ? `${plural(turma.rodadas, 'rodada somada', 'rodadas somadas')}. Rever a mesma rodada não conta de novo.` : 'As rodadas que chegarem ao fim vão somando aqui.';
    $('soma-lista').replaceChildren(...l.slice(0, NO_PLACAR).map((x) => { const li = el('li', 'soma'); li.append(el('b', '', x.nome), el('span', '', `${plural(x.vitorias, 'vitória', 'vitórias')}, ${plural(x.pontos, 'ponto', 'pontos')}, eliminado em ${x.eliminado} de ${x.rodadas}`)); return li; }));
    z.hidden = !turma.rodadas; z.textContent = this.certeza ? 'Apagar a soma mesmo?' : 'Zerar';
  }
}
