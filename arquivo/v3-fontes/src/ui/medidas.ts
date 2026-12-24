import type { Medicao } from '../medicao/navegador.ts';
import { $, botao, el, numero } from './dom.ts';

/** Janela da medição: andamento e, no fim, a tabela. */
export function mostrarAndamento(texto: string): void {
  const j = $('medidas'); j.hidden = false;
  if (!j.querySelector('.andamento')) j.replaceChildren(titulo('Medindo desempenho'), el('p', 'andamento'), el('p', '', 'O jogo fica parado para não atrapalhar. Leva cerca de um minuto; deixe esta janela visível.'));
  j.querySelector('.andamento')!.textContent = texto;
}
function titulo(t: string): HTMLElement { const h = el('h2', '', t); h.id = 'medidas-t'; return h; }

export function mostrarMedidas(r: Medicao): void {
  const j = $('medidas'), tabela = el('table'), cab = el('tr'), corpo = el('tbody'), n = (v: number) => numero(v, 2);
  for (const t of ['Moradores', 'Simulação', 'Desenho (processador)', 'Desenho (placa)', 'Tudo, até a placa terminar']) cab.append(el('th', '', t));
  const linha = (nome: string, ...v: string[]) => { const tr = el('tr'); tr.append(el('th', '', nome), ...v.map((x) => el('td', '', x))); corpo.append(tr); };
  for (const l of r.linhas) linha(l.cenario === 'boteco' ? '26 no boteco' : `${l.simulados} no pátio`, n(l.simulacao.msPorPasso.mediana), n(l.desenho.cpu.mediana), l.desenho.gpu ? n(l.desenho.gpu.mediana) : 'indisponível', n(l.combinado.completo.mediana));
  for (const s of r.sinteticos) linha(`${s.bonecos} só desenhados`, 'não se aplica', n(s.desenho.cpu.mediana), s.desenho.gpu ? n(s.desenho.gpu.mediana) : 'indisponível', n(s.desenho.completo.mediana));
  const cabeca = el('thead'); cabeca.append(cab); tabela.append(cabeca, corpo);
  const salvar = botao('Salvar resultado', () => {
    const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = `medicao-boteco-${r.data.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const acoes = el('div', 'acoes'); acoes.append(botao('Voltar ao jogo', () => { j.hidden = true; }, 'forte'), salvar);
  const rolagem = el('div', 'rolagem'); rolagem.append(tabela);
  j.replaceChildren(titulo('Custo por quadro, em milissegundos'), rolagem, el('p', '', `Mediana de várias amostras em ${r.plano.largura}×${r.plano.altura}, sem esperar o monitor. Não é a quantidade de quadros que a tela vai mostrar.`), acoes);
}
