import { ArquivoRecusado, escreverMapa, lerTexto } from '../modelo/arquivo.ts';
import { mapaVazio } from '../modelo/acoes.ts';
import { mapaDeExemplo } from '../modelo/exemplo.ts';
import { ladeiraDeExemplo } from '../modelo/exemploLadeira.ts';
import { LIMITES } from '../modelo/limites.ts';
import { extensoes, paraV1 } from '../modelo/versoes.ts';
import { juntarModulos } from '../modelo/modulos.ts';
import type { Mapa, Terreno } from '../modelo/tipos.ts';
import { janelaMapas, janelaNovo, janelaRecusado, janelaV1 } from '../ui/dialogos.ts';
import { recado } from '../ui/avisador.ts';
import type { Editor } from './editor.ts';
import { RESERVA, type Gavetas, type Guardado } from './guardar.ts';
import type { Loja } from './loja.ts';

/** Entrada e saída de mapas: arquivos, mapas guardados no navegador e rascunho. */
export class Arquivos {
  /** Mapa guardado que está aberto. Guardar de novo escreve por cima dele. */
  atual: string | null = null;
  aoTrocar: () => void = () => {};
  private loja: Loja; private editor: Editor; private gavetas: Gavetas; private seletor = document.createElement('input');

  constructor(loja: Loja, editor: Editor, gavetas: Gavetas) {
    this.loja = loja; this.editor = editor; this.gavetas = gavetas; this.seletor.type = 'file'; this.seletor.id = 'seletor-de-arquivo'; this.seletor.accept = '.json,application/json'; this.seletor.hidden = true; this.seletor.multiple = true; document.body.append(this.seletor);
    this.seletor.addEventListener('change', () => { const a = [...(this.seletor.files ?? [])]; this.seletor.value = ''; void this.receber(a); });
  }
  escolher(): void { this.seletor.click(); }

  /** Aceita mapa e biblioteca pelo mesmo caminho; o próprio arquivo diz o que é. Bibliotecas entram antes, para um mapa solto junto não apagar a chegada delas. */
  async receber(arquivos: readonly File[]): Promise<void> {
    for (const f of arquivos) {
      try {
        if (f.size > LIMITES.arquivo) throw new ArquivoRecusado(`O arquivo passa do limite de ${Math.round(LIMITES.arquivo / 1e6)} MB.`);
        const c = lerTexto(await f.text());
        if (c.tipo === 'mapa') { this.abrir(c.mapa, null, 'Abrir mapa'); recado(`${c.mapa.nome || 'Mapa'} aberto, com ${c.mapa.itens.length} ${c.mapa.itens.length === 1 ? 'peça' : 'peças'}.`); if (c.deFora.length) janelaRecusado(f.name, 'O mapa abriu, mas tem campos que este editor não conhece. Eles não vão para o arquivo quando você exportar:', c.deFora, 'Parte do arquivo ficou de fora'); } else this.trazerModulos(f.name, c.modulos, c.recusados);
      } catch (e) { janelaRecusado(f.name, e instanceof ArquivoRecusado ? e.message : 'O arquivo não pôde ser lido.', e instanceof ArquivoRecusado ? e.problemas : []); }
    }
  }
  private trazerModulos(arquivo: string, modulos: Parameters<typeof juntarModulos>[1], recusados: readonly string[]): void {
    const { loja } = this, r = juntarModulos(loja.mapa.modulos, modulos);
    if (r.modulos.length > LIMITES.modulos || r.modulos.reduce((n, m) => n + m.pecas.length, 0) > LIMITES.pecasNoTotal) { janelaRecusado(arquivo, 'Somando os módulos que já estão no mapa, passaria do limite. Tire os que o mapa não usa e tente de novo.', [], 'Módulos não importados'); return; }
    if (r.novos || r.trocados.length) loja.gravar('Importar módulos', { ...loja.mapa, modulos: r.modulos });
    const usados = loja.mapa.itens.filter((i) => i.tipo === 'modulo' && r.trocados.includes(i.modulo)).length, iguais = modulos.length - r.novos - r.trocados.length;
    const partes = [r.novos && `${r.novos} ${r.novos === 1 ? 'módulo novo' : 'módulos novos'}`, r.trocados.length && `${r.trocados.length} ${r.trocados.length === 1 ? 'atualizado' : 'atualizados'}${usados ? `, o que mudou ${usados} ${usados === 1 ? 'peça' : 'peças'} do mapa` : ''}`, iguais && `${iguais} ${iguais === 1 ? 'já estava aqui' : 'já estavam aqui'}`].filter(Boolean);
    if (recusados.length) janelaRecusado(arquivo, `${partes.length ? `Entraram: ${partes.join('; ')}. ` : ''}${recusados.length} ${recusados.length === 1 ? 'módulo ficou de fora:' : 'módulos ficaram de fora:'}`, recusados, 'Módulos com defeito'); else recado(partes.length ? `${partes.join('; ')}.` : 'A biblioteca não tem nenhum módulo.');
  }

  /** Troca o mapa aberto. O anterior fica na reserva, e o desfazer também volta a ele. Módulos já carregados continuam à mão. */
  private abrir(mapa: Mapa, id: string | null, nome: string): void {
    const antes = this.loja.mapa; if (antes.itens.length) this.gavetas.guardar(antes, RESERVA);
    const { modulos } = juntarModulos(antes.modulos, mapa.modulos); this.atual = id;
    this.editor.trocarMapa(nome, modulos.length <= LIMITES.modulos && modulos.reduce((n, m) => n + m.pecas.length, 0) <= LIMITES.pecasNoTotal ? { ...mapa, modulos } : mapa); this.aoTrocar();
  }
  novo(): void { janelaNovo((nome, terreno: Terreno) => { this.abrir({ ...mapaVazio(nome), terreno }, null, 'Novo mapa'); recado('Mapa vazio pronto. Comece por uma rua.'); }, (qual) => { this.abrir(qual === 'ladeira' ? ladeiraDeExemplo() : mapaDeExemplo(), null, 'Abrir exemplo'); recado('Mapa de exemplo aberto.'); }); }
  exportar(): void {
    const { mapa } = this.loja, nome = `${nomeDeArquivo(mapa.nome)}.mapa.json`, texto = escreverMapa(mapa); baixar(nome, texto);
    // Ninguém descobre depois que o arquivo não volta: confere agora, com o mapa ainda aberto.
    try { lerTexto(texto); } catch (e) { janelaRecusado(nome, 'O arquivo saiu, mas não abriria de volta. Conserte estes pontos e exporte de novo:', e instanceof ArquivoRecusado ? e.problemas : [], 'Confira o mapa'); return; }
    recado(`Mapa exportado em ${nome}.${extensoes(mapa).length ? ' Está no formato 2, que a V1 não abre.' : ''}`);
  }
  /** Cópia no formato antigo. Antes de baixar, mostra tudo o que fica para trás. */
  exportarV1(): void { const { mapa, perdas } = paraV1(this.loja.mapa), nome = `${nomeDeArquivo(mapa.nome)}-v1.mapa.json`; janelaV1(perdas, () => { baixar(nome, escreverMapa(mapa)); recado(`Cópia para a V1 exportada em ${nome}.`); }); }
  guardar(): void { const id = this.atual ?? `m${Date.now().toString(36)}`; if (this.gavetas.guardar(this.loja.mapa, id)) { this.atual = id; this.aoTrocar(); recado('Mapa guardado neste navegador.'); } else recado('Não deu para guardar: o navegador está sem espaço ou bloqueou. Exporte o arquivo para não perder.', 'aviso', { nome: 'Exportar', faz: () => this.exportar() }); }
  mapas(): void {
    janelaMapas(this.gavetas, this.atual, (x: Guardado) => { const m = this.gavetas.abrir(x.id); if (!m) { recado('Este mapa guardado não pôde ser lido.', 'aviso'); return; } this.abrir(m, x.id === RESERVA ? null : x.id, 'Abrir mapa guardado'); recado(`${x.nome || 'Mapa'} aberto.`); }, () => { this.atual = null; this.guardar(); }, (id) => { if (id === this.atual) { this.atual = null; this.aoTrocar(); } });
  }
}
function baixar(nome: string, texto: string): void { const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000); }
export const nomeDeArquivo = (nome: string): string => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'mapa';
