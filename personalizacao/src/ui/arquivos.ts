import type { Estado } from '../estado.ts';
import { ErroDeVisual, exportar, exportarColecao, importar, LIMITES } from '../visual/formato.ts';
import type { Favoritos } from '../visual/guarda.ts';
import type { Avisos } from './avisos.ts';
import { cria } from './dom.ts';

const nomeDeArquivo = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'meu-bapinho';

/** Salvar e abrir arquivos JSON, pelo botão ou arrastando para a janela. */
export class Arquivos {
  private estado: Estado; private favoritos: Favoritos; private avisos: Avisos; aoGuardar: () => void = () => {};
  readonly entrada = cria('input', { tipo: 'file', attrs: { accept: '.json,application/json', hidden: '' } });
  constructor(estado: Estado, favoritos: Favoritos, avisos: Avisos) {
    this.estado = estado; this.favoritos = favoritos; this.avisos = avisos;
    this.entrada.addEventListener('change', () => { const f = this.entrada.files?.[0]; this.entrada.value = ''; if (f) void this.ler(f); });
    addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); document.body.classList.add('soltando'); } });
    addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('soltando'); });
    addEventListener('drop', (e) => { document.body.classList.remove('soltando'); const f = e.dataTransfer?.files[0]; if (f) { e.preventDefault(); void this.ler(f); } });
  }
  escolher(): void { this.entrada.click(); }
  salvar(): void { const v = this.estado.visual; this.baixar(`${nomeDeArquivo(v.nome)}.bapinho.json`, exportar(v)); }
  salvarFavoritos(): void { this.baixar('favoritos.bapinhos.json', exportarColecao(this.favoritos.lista)); }
  private baixar(nome: string, texto: string): void {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' })), a = cria('a', { attrs: { href: url, download: nome } }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000); this.avisos.dizer(`Arquivo ${nome} salvo nos downloads.`);
  }
  async ler(f: File): Promise<void> {
    try {
      if (f.size > LIMITES.bytes) throw new ErroDeVisual('O arquivo é grande demais para ser um visual.');
      const { visuais, avisos, colecao } = importar(await f.text());
      if (!colecao) { this.estado.trocar(visuais[0]); this.avisos.dizer(avisos.length ? 'Visual aberto, com ajustes:' : 'Visual aberto.', { detalhes: avisos }); return; }
      const antes = this.favoritos.lista.length, cabem = LIMITES.colecao - antes, novos = visuais.filter((v) => !this.favoritos.tem(v)); for (const v of novos.slice(0, cabem).reverse()) this.favoritos.guardar(v);
      const n = this.favoritos.lista.length - antes, sobra = novos.length > cabem ? [`Os favoritos vão até ${LIMITES.colecao}. O resto ficou de fora.`] : []; this.aoGuardar();
      this.avisos.dizer(n === 0 ? 'Todos os visuais desse arquivo já estavam nos favoritos.' : n === 1 ? 'Um visual entrou nos favoritos.' : `${n} visuais entraram nos favoritos.`, { detalhes: [...sobra, ...avisos] });
    } catch (e) { this.avisos.dizer(e instanceof ErroDeVisual ? e.message : 'Não deu para ler este arquivo.', { erro: true, detalhes: ['Seu Bapinho continua como estava.'] }); }
  }
}
