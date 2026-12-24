import type { Turma } from '../jogo/turma.ts';
import { $, botao, el, plural } from './dom.ts';

const NO_PLACAR = 12;
/** Lista de participantes e soma das rodadas, dentro do painel. Nomes entram sempre como texto. */
export class PainelTurma {
  private turma: Turma;
  private certeza = false;
  constructor(turma: Turma, repetir: () => void) {
    this.turma = turma;
    const lista = $<HTMLTextAreaElement>('nomes'); lista.value = turma.nomes.join('\n');
    const aviso = (n: number) => { $('nomes-aviso').textContent = n ? `${plural(n, 'participante', 'participantes')}. O resto continua com os nomes do elenco.` : 'Sem participantes: todos usam os nomes do elenco.'; };
    aviso(turma.nomes.length);
    $('usar-nomes').onclick = () => { aviso(turma.usar(lista.value)); lista.value = turma.nomes.join('\n'); repetir(); };
    $('soma').append(el('p', 'nota'), el('ol', 'fichas'), botao('Zerar', () => { if (this.certeza) turma.zerar(); this.certeza = !this.certeza; this.mostrar(); }));
    $('soma').querySelector('button')!.id = 'zerar'; $('soma').addEventListener('toggle', () => { this.certeza = false; this.mostrar(); }); this.mostrar();
  }
  mostrar(): void {
    const { turma } = this, d = $('soma'), l = turma.placar(), z = d.querySelector('button')!;
    d.querySelector('p')!.textContent = turma.rodadas ? `${plural(turma.rodadas, 'rodada somada', 'rodadas somadas')}. Rever a mesma rodada não conta de novo.` : 'As rodadas que chegarem ao fim vão somando aqui.';
    d.querySelector('ol')!.replaceChildren(...l.slice(0, NO_PLACAR).map((x) => { const li = el('li', 'soma'); li.append(el('b', '', x.nome), el('span', '', `${plural(x.vitorias, 'vitória', 'vitórias')}, ${plural(x.pontos, 'ponto', 'pontos')}, eliminado em ${x.eliminado} de ${x.rodadas}`)); return li; }));
    z.hidden = !turma.rodadas; z.textContent = this.certeza ? 'Apagar a soma mesmo?' : 'Zerar';
  }
}
