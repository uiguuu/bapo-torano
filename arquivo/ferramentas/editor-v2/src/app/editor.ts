import { acrescentar, apagar, comConteudo, comTrajetos, deslocar, duplicar, girarItens, novosIds, pecaNova, porNaParede, trocar, trocarVaos, vaoOcupado, vaos, type Que } from '../modelo/acoes.ts';
import { alturasDe, reassentar } from '../modelo/alturas.ts';
import { nomeDoItem, pegada } from '../modelo/geometria.ts';
import { LIMITES } from '../modelo/limites.ts';
import { aplainar, comAlturas } from '../modelo/relevo.ts';
import type { Edificio, Giro, Item, Mapa, PontoNoAndar, Ret, Terreno, Vao } from '../modelo/tipos.ts';
import { somarGiro } from '../modelo/geometria.ts';
import type { Loja } from './loja.ts';

const VAOS = {
  portas: { nome: 'entrada', varias: 'entradas', apagado: 'Entrada apagada.', max: LIMITES.portasPorEdificio, min: LIMITES.porta[0] },
  janelas: { nome: 'janela', varias: 'janelas', apagado: 'Janela apagada.', max: LIMITES.janelasPorEdificio, min: LIMITES.janela[0] },
  quebras: { nome: 'marca de destrutível', varias: 'marcas', apagado: 'Marca apagada.', max: LIMITES.janelasPorEdificio, min: LIMITES.quebra[0] },
} as const satisfies Record<Que, object>;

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
  porPorta(e: Edificio, p: Vao): void { this.porVao(e, 'portas', p); }
  /** Entrada, janela ou marca de destrutível numa parede. A primeira janela posta à mão transforma as automáticas em janelas de verdade. */
  porVao(e: Edificio, que: Que, p: Vao): void {
    const lista = vaos(e, que), { nome, varias, max } = VAOS[que]; let fica = lista;
    if (que === 'janelas' && !e.janelas) { fica = lista.filter((j) => j.lado !== p.lado || (j.andar ?? 0) !== (p.andar ?? 0) || Math.abs(j.posicao - p.posicao) >= (j.largura + p.largura) / 2 - 0.001); this.falar('As janelas automáticas deste edifício viraram peças. Dá para mexer em cada uma.', 'desfazer'); }
    if (fica.length >= max) { this.falar(`Cada edifício pode ter até ${max} ${varias}.`, 'aviso'); return; }
    this.loja.gravar(`Pôr ${nome}`, trocar(this.loja.mapa, e.id, () => trocarVaos(e, que, [...fica, p]))); this.loja.escolher([e.id], { item: e.id, indice: fica.length, ...(que !== 'portas' && { que }) });
  }
  porTrajeto(de: PontoNoAndar, para: PontoNoAndar): string | null {
    const { mapa } = this.loja; if (mapa.trajetos.length >= LIMITES.trajetos) { this.falar(`O mapa guarda até ${LIMITES.trajetos} trajetos. Apague algum para testar outro.`, 'aviso'); return null; }
    const [id] = novosIds(mapa, 1, 't'); this.loja.gravar('Pôr trajeto', comTrajetos(mapa, [...mapa.trajetos, { id, de, para }]), new Set([id])); return id;
  }

  apagar(): void {
    const { loja } = this;
    if (loja.porta) {
      const p = loja.porta, que = p.que ?? 'portas'; loja.gravar(`Apagar ${VAOS[que].nome}`, trocar(loja.mapa, p.item, (i) => (i.tipo === 'edificio' ? trocarVaos(i, que, vaos(i, que).filter((_, k) => k !== p.indice)) : i)), new Set([p.item])); this.falar(VAOS[que].apagado, 'desfazer'); return;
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
    const que = p.que ?? 'portas', o = vaos(e, que)[p.indice];
    for (let d = o.largura + 0.5; d < 60; d += 0.25) for (const s of [1, -1]) { const q = porNaParede(e, o.lado, o.posicao + s * d, o.largura, o.andar, VAOS[que].min); if (q && !vaoOcupado(e, que, q)) { this.porVao(e, que, { ...o, ...q }); return; } }
    this.falar('Não sobra lugar nesta parede para outra igual.', 'aviso');
  }
  /** voltas: quartos de volta. -1 gira no sentido do relógio, visto de cima. */
  girar(voltas: number): void {
    const { loja } = this, itens = this.itensEscolhidos; if (!itens.length || loja.porta) return;
    const eixo = new Set(itens.map((i) => i.id)); loja.gravar('Girar', girarItens(loja.mapa, this.levados(eixo), voltas, eixo));
  }
  girarNova(voltas: number): void { this.giroNovo = somarGiro(this.giroNovo, voltas); this.loja.avisar('ferramenta'); }
  empurrar(dx: number, dz: number): void { const { mapa } = this.loja, ids = this.levados(new Set(this.itensEscolhidos.map((i) => i.id))); this.loja.previa(reassentar(deslocar(mapa, ids, dx, dz), ids)); }
  mudarTerreno(nome: string, terreno: Terreno): void { this.loja.gravar(nome, { ...this.loja.mapa, terreno }); }
  /** Aterra e corta o terreno em volta de uma construção, na altura do térreo dela. */
  assentar(id: string): void { const { mapa } = this.loja, i = mapa.itens.find((q) => q.id === id); if (i) this.mudarTerreno('Assentar o terreno', aplainar(mapa.terreno, pegada(i, mapa), alturasDe(mapa).de(i), 1)); }
  zerarRelevo(): void { this.mudarTerreno('Zerar relevo', comAlturas(this.loja.mapa.terreno, () => 0)); }
  /** Mudança que pode tirar um piso debaixo do que está dentro: a mobília desce em vez de ficar no ar. */
  mudarPisos(nome: string, muda: (i: Item) => Item, id: string): void { const { mapa } = this.loja; this.loja.gravar(nome, reassentar(trocar(mapa, id, muda), comConteudo(mapa, new Set([id])), mapa)); }
  mudar(nome: string, muda: (i: Item) => Item, id: string): void { this.loja.gravar(nome, trocar(this.loja.mapa, id, muda)); }
  desfazer(): void { const n = this.loja.desfazer(); if (n) this.falar(`Desfeito: ${n}.`); }
  refazer(): void { const n = this.loja.refazer(); if (n) this.falar(`Refeito: ${n}.`); }
  trocarMapa(nome: string, m: Mapa): void { this.loja.usar({ tipo: 'selecionar' }); this.loja.gravar(nome, m, new Set()); }
  escolherTudo(): void { this.loja.escolher(this.loja.mapa.itens.map((i) => i.id)); }
}
