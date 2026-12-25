import type { Turma } from '../jogo/turma.ts';
import { $, el, plural } from './dom.ts';

/** ESPREMIDA: a partir de quantas letras a lista usa a letra miúda, para o nome não sair da lousa. */
const NO_PLACAR = 12,
  ESPREMIDA = 14;
/** A lista de nomes do chat e o placar geral. Nomes entram sempre como texto. */
export class PainelTurma {
  private turma: Turma;
  private certeza = false;
  /** Guarda o que está escrito na lista. Ela também vale assim que a pessoa sai do campo, e nunca recomeça a rodada. */
  usar: () => void;
  /** Refaz o recado de quantos nomes cabem. O jogo chama quando troca de mapa. */
  avisar: () => void;
  /** cabem: quantos nomes entram numa rodada do mapa de agora. */
  constructor(turma: Turma, cabem: () => number) {
    this.turma = turma;
    const lista = $<HTMLTextAreaElement>('nomes');
    if (!lista.value) lista.value = turma.nomes.join('\n'); // o que já foi escrito enquanto o jogo carregava fica
    const aviso = (n: number) => {
      $('nomes-aviso').textContent =
        n > cabem()
          ? `${n.toLocaleString('pt-BR')} nomes, ${cabem()} por rodada.`
          : n
            ? `${plural(n, 'nome', 'nomes')}.`
            : 'Sem lista, os nomes são inventados.';
      let maior = 0;
      for (const l of lista.value.split('\n')) maior = Math.max(maior, [...l].length);
      lista.classList.toggle('miuda', maior > ESPREMIDA);
    };
    this.avisar = () => aviso(turma.contar(lista.value));
    this.avisar();
    this.usar = () => {
      const n = turma.usar(lista.value),
        limpa = turma.nomes.join('\n');
      if (lista.value !== limpa) lista.value = limpa;
      aviso(n);
    };
    lista.onchange = this.usar;
    let vai = 0;
    lista.oninput = () => {
      cancelAnimationFrame(vai);
      vai = requestAnimationFrame(() => aviso(turma.contar(lista.value)));
    };
    // Lista grande colada do jeito do navegador trava a página por uns segundos; assim entra na hora. No campo vazio ela já fica arrumada, um nome por linha.
    lista.onpaste = (e) => {
      const t = e.clipboardData?.getData('text/plain') ?? '',
        vazia = !lista.value.trim();
      if (!t || (!vazia && t.length < 2000)) return;
      e.preventDefault();
      lista.setRangeText(t.slice(0, lista.maxLength), lista.selectionStart, lista.selectionEnd, 'end');
      this.usar();
      if (vazia) lista.scrollTop = 0;
    };
    $('zerar').onclick = () => {
      if (this.certeza) turma.zerar();
      this.certeza = !this.certeza;
      this.mostrar();
    };
    $('soma').addEventListener('toggle', () => {
      this.certeza = false;
      this.mostrar();
    });
    this.mostrar();
  }
  mostrar(): void {
    const { turma } = this,
      l = turma.placar(),
      z = $('zerar');
    $('soma-t').textContent = turma.rodadas
      ? `${plural(turma.rodadas, 'rodada somada', 'rodadas somadas')}. Repetir a mesma não conta de novo.`
      : 'As rodadas que chegarem ao fim vão somando aqui.';
    $('soma-lista').replaceChildren(
      ...l.slice(0, NO_PLACAR).map((x) => {
        const li = el('li', 'soma'),
          vezes = `${plural(x.vitorias, 'vitória', 'vitórias')}, chegou ao nível ${x.nivel}, derrubou ${x.derrubou}`;
        li.append(el('b', '', x.nome), el('span', '', `${vezes}, eliminado em ${x.eliminado} de ${x.rodadas}`));
        return li;
      })
    );
    z.hidden = !turma.rodadas;
    z.textContent = this.certeza ? 'Apagar a soma mesmo?' : 'Zerar';
  }
}
