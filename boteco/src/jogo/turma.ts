import { vivo } from '../sim/estados.ts';
import type { Mundo } from '../sim/mundo.ts';
import { NIVEL_MAXIMO } from '../sim/porrada/nivel.ts';
import { classificar } from '../sim/placar.ts';
import { derrubadas } from '../sim/regras/bagunca.ts';
import { Rng } from '../sim/rng.ts';
import { simplificar } from '../ui/busca.ts';
import { escreverEndereco } from './endereco.ts';
import type { Gaveta } from './gaveta.ts';
import type { Rodada } from './partida.ts';

/** Nomes digitados por quem assiste e a soma de várias rodadas. Fica tudo neste navegador; nada disso entra no endereço da rodada. */
export const MAX_PESSOAS = 2000, LETRAS = 24;
const NOMES = 'bapo.nomes', PLACAR = 'bapo.placar-niveis', MAX_RODADAS = 500;

/** Um nome por linha, ou separados por vírgula se vier tudo numa linha só. Tira o que não é texto, corta o que é comprido e numera os repetidos. */
export function lerNomes(texto: string): string[] {
  const usados = new Set<string>(), r: string[] = [];
  for (const linha of texto.split(/[\r\n]/.test(texto.trim()) ? /[\r\n]+/ : /[,;]+/)) {
    const base = [...linha.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LETRAS).join('').trim(); if (!base) continue;
    let nome = base; for (let n = 2; usados.has(simplificar(nome) || nome); n++) nome = `${base} ${n}`;
    usados.add(simplificar(nome) || nome); r.push(nome); if (r.length === MAX_PESSOAS) break;
  }
  return r;
}

/** O que se guarda de cada nome: vitórias, o maior nível a que já chegou e quantos derrubou somando todas as rodadas. */
export interface Linha { nome: string; rodadas: number; vitorias: number; nivel: number; derrubou: number; eliminado: number }
const inteiro = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export class Turma {
  nomes: string[] = [];
  private soma = new Map<string, Linha>();
  private contadas: string[] = [];
  private gaveta: Gaveta | null;
  constructor(gaveta: Gaveta | null) {
    this.gaveta = gaveta;
    try {
      const v: unknown = JSON.parse(gaveta?.getItem(NOMES) ?? '[]');
      if (Array.isArray(v)) this.nomes = lerNomes(v.filter((x) => typeof x === 'string').join('\n'));
    } catch { /* estragado: sem nomes */ }
    try {
      const v = JSON.parse(gaveta?.getItem(PLACAR) ?? '{}') as { linhas?: unknown; contadas?: unknown };
      if (Array.isArray(v?.contadas)) this.contadas = v.contadas.filter((x) => typeof x === 'string').slice(0, MAX_RODADAS);
      if (Array.isArray(v?.linhas)) for (const x of v.linhas as Partial<Linha>[]) if (typeof x?.nome === 'string') this.soma.set(x.nome, {
        nome: x.nome.slice(0, 60), rodadas: inteiro(x.rodadas), vitorias: inteiro(x.vitorias),
        nivel: Math.min(NIVEL_MAXIMO, inteiro(x.nivel)), derrubou: inteiro(x.derrubou), eliminado: inteiro(x.eliminado)
      });
    } catch { /* estragado: placar vazio */ }
  }
  private por(chave: string, v: unknown): void { try { this.gaveta?.setItem(chave, JSON.stringify(v)); } catch { /* vale até fechar */ } }

  contar(texto: string): number { return lerNomes(texto).length; }
  usar(texto: string): number { this.nomes = lerNomes(texto); this.por(NOMES, this.nomes); return this.nomes.length; }

  /**
   * Dá os nomes da lista a moradores sorteados pela própria rodada. Se há mais nomes que moradores, cada rodada sorteia quem entra:
   * a mesma rodada com a mesma lista repete quem é quem. As regras não olham nomes.
   */
  nomear(m: Mundo): void {
    if (!this.nomes.length) return;
    const r = new Rng(m.semente * 7919 + 17), ids = m.pessoas.map((p) => p.id), nomes = [...this.nomes];
    const misturar = (l: unknown[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r.entre(0, i + 1)); [l[i], l[j]] = [l[j], l[i]]; } };
    misturar(ids); if (nomes.length > ids.length) misturar(nomes);
    const meus = new Set(this.nomes.map(simplificar)), escolhidos = ids.slice(0, nomes.length);
    escolhidos.forEach((id, k) => { m.pessoas[id].nome = nomes[k]; });
    for (const id of ids.slice(this.nomes.length)) if (meus.has(simplificar(m.pessoas[id].nome))) m.pessoas[id].nome += ' (morador)';
  }

  /** Soma a rodada que terminou. Rever ou repetir a mesma rodada não conta de novo. */
  registrar(rodada: Rodada, m: Mundo): boolean {
    const chave = escreverEndereco(rodada);
    if (m.fase !== 'fim' || rodada.ensaio || this.contadas.includes(chave) || this.contadas.length >= MAX_RODADAS) return false;
    const p = classificar(m.pessoas, m.mortes), venceu = new Set(p.vencedores.map((c) => c.pessoa.id));
    for (const q of m.pessoas) {
      if (q.papel === 'bombeiro') continue; // não estavam na rodada desde o começo
      const l = this.soma.get(q.nome) ?? { nome: q.nome, rodadas: 0, vitorias: 0, nivel: 0, derrubou: 0, eliminado: 0 };
      l.rodadas++; l.nivel = Math.max(l.nivel, q.nivel); l.derrubou += derrubadas(q);
      if (venceu.has(q.id)) l.vitorias++; if (!vivo(q)) l.eliminado++; this.soma.set(q.nome, l);
    }
    this.contadas.push(chave); this.por(PLACAR, { linhas: [...this.soma.values()], contadas: this.contadas }); return true;
  }
  get rodadas(): number { return this.contadas.length; }
  /** Quem já derrubou alguém: por vitórias, depois maior nível, depois quantos derrubou. */
  placar(): Linha[] {
    const ordem = (a: Linha, b: Linha) => b.vitorias - a.vitorias || b.nivel - a.nivel || b.derrubou - a.derrubou || (a.nome < b.nome ? -1 : 1);
    return [...this.soma.values()].filter((l) => l.derrubou > 0).sort(ordem);
  }
  zerar(): void { this.soma.clear(); this.contadas = []; this.por(PLACAR, {}); }
}
