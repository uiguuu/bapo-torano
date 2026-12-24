import { acrescentar, apagar, comConteudo, comTrajetos, deslocar, duplicar, girarItens, novosIds, pecaNova, porNaParede, portaOcupa, trocar } from '../modelo/acoes.ts';
import { nomeDoItem } from '../modelo/geometria.ts';
import { LIMITES } from '../modelo/limites.ts';
import type { Edificio, Giro, Item, Mapa, Ponto, Porta, Ret } from '../modelo/tipos.ts';
import { somarGiro } from '../modelo/geometria.ts';
import type { Loja } from './loja.ts';

/** O que os botões, os atalhos e a planta fazem com o mapa. Um caminho só para cada ação. */
export class Editor {
  loja: Loja;
  /** Giro da próxima peça a entrar. */
  giroNovo: Giro = 0;
  falar: (texto: string, tom?: 'aviso' | 'desfazer') => void = () => {};
  constructor(loja: Loja) { this.loja = loja; }

  private get itensEscolhidos(): Item[] { return this.loja.mapa.itens.filter((i) => this.loja.selecao.has(i.id)); }
  /** Seleção mais o que vai junto, se a opção estiver ligada. */
  levados(ids: ReadonlySet<string> = this.loja.selecao): ReadonlySet<string> { return this.loja.ajustes.levarDentro ? comConteudo(this.loja.mapa, ids) : ids; }
  private cabe(n: number): boolean { if (this.loja.mapa.itens.length + n <= LIMITES.itens) return true; this.falar(`O mapa chegou ao limite de ${LIMITES.itens} peças.`, 'aviso'); return false; }

  por(item: Item, escolher = false): string | null {
    if (!this.cabe(1)) return null;
    const { mapa } = this.loja, [id] = novosIds(mapa, 1), novo = { ...item, id }, m = acrescentar(mapa, [novo]);
    this.loja.gravar(`Pôr ${nomeDoItem(novo, mapa)}`, m, escolher ? new Set([id]) : undefined); return id;
  }
  porArea(tipo: 'rua' | 'calcada' | 'edificio', r: Ret): string | null { return this.por(pecaNova(tipo, r), true); }
  porPorta(e: Edificio, p: Porta): void { if (e.portas.length >= LIMITES.portasPorEdificio) { this.falar(`Cada edifício pode ter até ${LIMITES.portasPorEdificio} entradas.`, 'aviso'); return; } this.loja.gravar('Pôr entrada', trocar(this.loja.mapa, e.id, (i) => ({ ...(i as Edificio), portas: [...e.portas, p] }))); this.loja.escolher([e.id], { item: e.id, indice: e.portas.length }); }
  porTrajeto(de: Ponto, para: Ponto): string | null {
    const { mapa } = this.loja; if (mapa.trajetos.length >= LIMITES.trajetos) { this.falar(`O mapa guarda até ${LIMITES.trajetos} trajetos. Apague algum para testar outro.`, 'aviso'); return null; }
    const [id] = novosIds(mapa, 1, 't'); this.loja.gravar('Pôr trajeto', comTrajetos(mapa, [...mapa.trajetos, { id, de, para }]), new Set([id])); return id;
  }

  apagar(): void {
    const { loja } = this;
    if (loja.porta) {
      const p = loja.porta; loja.gravar('Apagar entrada', trocar(loja.mapa, p.item, (i) => (i.tipo === 'edificio' ? { ...i, portas: i.portas.filter((_, k) => k !== p.indice) } : i)), new Set([p.item])); this.falar('Entrada apagada.', 'desfazer'); return;
    }
    const n = loja.selecao.size; if (!n) return;
    loja.gravar(n > 1 ? `Apagar ${n} peças` : 'Apagar', apagar(loja.mapa, loja.selecao), new Set()); this.falar(n > 1 ? `${n} peças apagadas.` : 'Peça apagada.', 'desfazer');
  }
  duplicar(): void {
    const { loja } = this, itens = this.itensEscolhidos; if (!itens.length) return;
    if (loja.porta) { this.duplicarPorta(); return; }
    const ids = this.levados(new Set(itens.map((i) => i.id))); if (!this.cabe(ids.size)) return;
    const { mapa, novos } = duplicar(loja.mapa, ids, Math.max(loja.ajustes.encaixe, 0.25));
    loja.gravar(ids.size > 1 ? `Duplicar ${ids.size} peças` : 'Duplicar', mapa, new Set(itens.map((i) => novos.get(i.id)!)));
  }
  /** Outra entrada igual, no primeiro vão livre da mesma parede. */
  private duplicarPorta(): void {
    const p = this.loja.porta!, e = this.loja.mapa.itens.find((i) => i.id === p.item); if (e?.tipo !== 'edificio') return;
    const o = e.portas[p.indice];
    for (let d = o.largura + 0.5; d < 60; d += 0.25) for (const s of [1, -1]) { const q = porNaParede(e, o.lado, o.posicao + s * d, o.largura); if (q && !portaOcupa(e, q)) { this.porPorta(e, q); return; } }
    this.falar('Não sobra lugar nesta parede para outra entrada.', 'aviso');
  }
  /** voltas: quartos de volta. -1 gira no sentido do relógio, visto de cima. */
  girar(voltas: number): void {
    const { loja } = this, itens = this.itensEscolhidos; if (!itens.length || loja.porta) return;
    const eixo = new Set(itens.map((i) => i.id)); loja.gravar('Girar', girarItens(loja.mapa, this.levados(eixo), voltas, eixo));
  }
  girarNova(voltas: number): void { this.giroNovo = somarGiro(this.giroNovo, voltas); this.loja.avisar('ferramenta'); }
  empurrar(dx: number, dz: number): void { this.loja.previa(deslocar(this.loja.mapa, this.levados(new Set(this.itensEscolhidos.map((i) => i.id))), dx, dz)); }
  mudar(nome: string, muda: (i: Item) => Item, id: string): void { this.loja.gravar(nome, trocar(this.loja.mapa, id, muda)); }
  desfazer(): void { const n = this.loja.desfazer(); if (n) this.falar(`Desfeito: ${n}.`); }
  refazer(): void { const n = this.loja.refazer(); if (n) this.falar(`Refeito: ${n}.`); }
  trocarMapa(nome: string, m: Mapa): void { this.loja.usar({ tipo: 'selecionar' }); this.loja.gravar(nome, m, new Set()); }
  escolherTudo(): void { this.loja.escolher(this.loja.mapa.itens.map((i) => i.id)); }
}
