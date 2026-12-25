// Confere, passo a passo, tudo que nunca pode acontecer numa rodada. Vale para o boteco, o pátio e o quarteirão.
import assert from 'node:assert/strict';
import { consciente, emMarcha, hostil, noAr, vivo } from '../../src/sim/estados.ts';
import type { Mundo } from '../../src/sim/mundo.ts';
import { nivelDe, VALE } from '../../src/sim/porrada/nivel.ts';
import { classificar } from '../../src/sim/placar.ts';
import type { Estado, Evento } from '../../src/sim/tipos.ts';
import { hyp } from '../../src/sim/util.ts';

const AGIR = new Set(['golpe', 'arremesso', 'pegou', 'errou', 'agarrou', 'jogou']), FORA = new Set<Estado>(['desmaiado', 'morto', 'caido', 'acordando', 'carregado', 'voando', 'embarcado']);
/** Segundos andando sem sair do lugar para contar como travado. */
export const TRAVADO = 8;

export class Fiscal {
  readonly mortos = new Set<number>();
  /** Objeto que quicou e voltou em quem jogou: acerta, mas não vale para ninguém. */
  emSi = 0;
  /** Quem tentou andar e ficou parado no mesmo canto. Não derruba o teste sozinho: quem chama decide quanto tolera. */
  travados: { t: number; quem: number; estado: Estado; x: number; z: number }[] = [];
  /** A experiência refeita por fora, só com os créditos de derrubar alguém. */
  private experiencia = new Map<number, number>();
  private m: Mundo;
  private fuga: Float32Array; private caca: Float32Array;
  private ancora: { x: number; z: number; t: number }[];
  private antes: Estado[] = [];

  constructor(m: Mundo) { this.m = m; this.fuga = new Float32Array(m.pessoas.length); this.caca = new Float32Array(m.pessoas.length); this.ancora = m.pessoas.map((p) => ({ x: p.x, z: p.z, t: 0 })); }
  /** Os bombeiros entram no meio da rodada. */
  private chegaram(): void {
    const { m } = this, n = this.ancora.length; if (m.pessoas.length === n) return;
    const maior = (a: Float32Array) => { const b = new Float32Array(m.pessoas.length); b.set(a); return b; };
    this.fuga = maior(this.fuga); this.caca = maior(this.caca);
    for (const p of m.pessoas.slice(n)) { assert.equal(p.papel, 'bombeiro', `apareceu gente do nada (${this.ctx()})`); this.antes.push(p.estado); this.ancora.push({ x: p.x, z: p.z, t: m.t }); }
  }
  private ctx(): string { return `${this.m.planta.nome}, semente ${this.m.semente}, t=${this.m.t.toFixed(2)}`; }

  /** Anda um passo e confere. Devolve os acontecimentos. */
  passo(): Evento[] {
    const { m } = this;
    this.antes = m.pessoas.map((p) => p.estado);
    m.passo();
    const ev = m.drenar();
    this.chegaram();
    for (const e of ev) this.acontecimento(e);
    for (const id of this.mortos) this.morto(id);
    for (const p of m.pessoas) this.pessoa(p.id);
    this.carros();
    const l = m.planta.limite;
    for (const o of m.objetos) assert.ok(Number.isFinite(o.x + o.y + o.z) && o.x > l.x0 - 1 && o.x < l.x1 + 1 && o.z > l.z0 - 1 && o.z < l.z1 + 1 && o.y > m.chao(o.x, o.z) - 0.2 && o.y < m.chao(o.x, o.z) + 9, `objeto ${o.tipo} perdido em ${o.x.toFixed(1)}, ${o.y.toFixed(1)}, ${o.z.toFixed(1)} (${this.ctx()})`);
    if (m.planta.bairro) for (const o of m.objetos) if (o.tipo === 'garrafa' && o.estado === 'pe' && o.mesa >= 0 && m.objetos[o.mesa].estado === 'pe') { const t = m.objetos[o.mesa]; assert.ok(Math.hypot(o.x - t.x, o.z - t.z) < t.raio + 0.1, `garrafa em pé fora da mesa (${this.ctx()})`); }
    return ev;
  }

  private acontecimento(e: Evento): void {
    const { m, antes } = this, ctx = () => this.ctx();
    if (AGIR.has(e.tipo)) assert.ok(!FORA.has(antes[e.a]), `${m.pessoas[e.a].nome} agiu fora de combate (${ctx()})`);
    if (['golpe', 'impacto', 'ferido', 'desmaiou'].includes(e.tipo)) assert.notEqual(antes[e.tipo === 'golpe' || e.tipo === 'impacto' ? e.b : e.a], 'morto', `${e.tipo} em quem já morreu (${ctx()})`);
    if (e.tipo === 'morreu') { assert.ok(!this.mortos.has(e.a), `morreu duas vezes (${ctx()})`); this.mortos.add(e.a); }
    if (e.tipo === 'golpe') { const a = m.pessoas[e.a], b = m.pessoas[e.b]; assert.notEqual(antes[e.b], 'desmaiado', `golpe em quem estava apagado (${ctx()})`); assert.ok(m.alcanca(a.px, a.pz, b.px, b.pz), `golpe através da parede (${ctx()})`); }
    if (e.tipo === 'agarrou') { const a = m.pessoas[e.a], b = m.pessoas[e.b]; assert.ok(m.planta.enxerga(a.px, a.pz, b.px, b.pz), `agarrão através da parede (${ctx()})`); }
    if (e.tipo === 'impacto' && e.a === e.b) this.emSi++;
    if (e.feito === 'nocaute' || e.feito === 'eliminacao') {
      const x = this.experiencia; x.set(e.a, (x.get(e.a) ?? 0) + VALE[nivelDe(x.get(e.b) ?? 0) - 1]);
    }
    if (e.credito !== undefined && e.credito >= 0) assert.ok(m.pessoas[e.credito], `crédito para ninguém (${ctx()})`);
  }

  /** Bancos e pessoas concordam, ninguém está em dois lugares, e carro sem ninguém ao volante não anda sozinho. */
  private carros(): void {
    const { m } = this, vistos = new Set<number>(), ctx = () => this.ctx();
    for (const p of m.pessoas) {
      assert.equal(p.estado === 'embarcado', p.carona.em >= 0, `${p.nome}: ${p.estado} com carona ${p.carona.em} (${ctx()})`);
      if (p.carona.em >= 0) { assert.equal(m.carros[p.carona.em].lugares[p.carona.lugar], p.id, `${p.nome} num banco que não é seu (${ctx()})`); assert.ok(p.carona.fase !== 'fora'); assert.ok(p.item < 0 && p.sentadoEm < 0 && p.carregando < 0 && p.alvo < 0, `${p.nome} embarcou segurando algo (${ctx()})`); }
    }
    for (const c of m.carros) {
      for (const id of c.lugares) if (id >= 0) { assert.ok(!vistos.has(id), `${m.pessoas[id].nome} em dois bancos (${ctx()})`); vistos.add(id); assert.ok(vivo(m.pessoas[id]), `morto com banco guardado (${ctx()})`); }
      if (c.tipo === 'comum' && c.estado === 'andando') assert.ok(c.lugares[0] >= 0, `carro andando sem motorista (${ctx()})`);
    }
  }

  private morto(id: number): void {
    const p = this.m.pessoas[id];
    assert.equal(p.estado, 'morto', `${p.nome} ressuscitou (${this.ctx()})`);
    assert.ok(p.item < 0 && p.quer < 0 && p.carregando < 0 && p.carregadoPor < 0 && p.sentadoEm < 0 && p.alvo < 0 && p.vida === 0, `${p.nome} morreu segurando algo (${this.ctx()})`);
    assert.ok(!this.m.objetos.some((o) => o.ocupante === id || o.reserva === id), `objeto preso com quem morreu (${this.ctx()})`);
  }

  private pessoa(i: number): void {
    const { m } = this, p = m.pessoas[i], l = m.planta.limite, ctx = () => this.ctx();
    if (hostil(p)) assert.ok(vivo(m.pessoas[p.alvo]), `${p.nome} ataca quem já morreu (${ctx()})`);
    assert.ok(Number.isFinite(p.x + p.y + p.z + p.vida + p.dir), `número inválido (${ctx()})`);
    assert.ok(p.x >= l.x0 && p.x <= l.x1 && p.z >= l.z0 && p.z <= l.z1, `${p.nome} saiu do mapa (${ctx()})`);
    assert.ok(noAr(p) || !m.planta.fixosPerto(p.x, p.z).some((r) => p.y <= r.h && p.x > r.x0 + 0.05 && p.x < r.x1 - 0.05 && p.z > r.z0 + 0.05 && p.z < r.z1 - 0.05), `${p.nome} entrou num móvel fixo, ${p.estado} em ${p.x.toFixed(2)}, ${p.z.toFixed(2)} (${ctx()})`);
    if (p.estado !== 'carregado' && p.estado !== 'embarcado') assert.ok(m.passa(p.px, p.pz, p.x, p.z), `${p.nome} atravessou a parede (${ctx()})`);
    const piso = m.chao(p.x, p.z);
    assert.ok(p.y >= piso - 0.25 && p.y < piso + 8 && (Math.abs(p.y - piso) < 0.05 || noAr(p) || !consciente(p) || (p.sentadoEm >= 0 && Math.abs(p.y - piso) < 0.4)), `${p.nome} ficou pendurado no ar, ${p.estado} em ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} sobre ${piso.toFixed(2)} (${ctx()})`);
    if (p.estado === 'carregado') assert.equal(m.pessoas[p.carregadoPor]?.carregando, p.id, `${p.nome} carregado por ninguém (${ctx()})`);
    if (p.carregando >= 0) assert.equal(m.pessoas[p.carregando].estado, 'carregado', `${p.nome} carrega quem não está carregado (${ctx()})`);
    if (p.estado === 'mirando') assert.ok(p.item >= 0, `${p.nome} mira de mãos vazias (${ctx()})`);
    if (p.estado === 'virando-mesa') assert.ok(p.quer >= 0, `${p.nome} vira mesa nenhuma (${ctx()})`);
    if (p.item >= 0) assert.equal(m.objetos[p.item].reserva, p.id, `${p.nome} segura objeto de outro (${ctx()})`);
    this.fuga[i] = p.estado === 'fugindo' ? this.fuga[i] + 1 / 60 : 0; this.caca[i] = p.estado === 'perseguindo' ? this.caca[i] + 1 / 60 : 0;
    assert.ok(p.tFuga < 14.5 && this.fuga[i] < 40, `${p.nome} foge há tempo demais (${ctx()})`); assert.ok(this.caca[i] < 12, `${p.nome} persegue há tempo demais (${ctx()})`);
    if (p.estado === 'voando') assert.ok(p.tEstado < 14, `${p.nome} não para de voar (${ctx()})`);
    const a = this.ancora[i];
    if (!emMarcha(p) || p.estado === 'assistindo' || p.estado === 'perseguindo' || p.estado === 'arrumando' || hyp(p.x - a.x, p.z - a.z) > 0.4) Object.assign(a, { x: p.x, z: p.z, t: m.t });
    else if (m.t - a.t > TRAVADO) { this.travados.push({ t: m.t, quem: i, estado: p.estado, x: p.x, z: p.z }); a.t = m.t; }
  }

  /** Depois do fim: contas do placar, ninguém apagado e níveis congelados. */
  final(limite: number): void {
    const { m, mortos } = this, ctx = () => this.ctx();
    assert.equal(m.fase, 'fim', `a rodada não terminou em ${limite} s (${ctx()})`);
    assert.ok(m.pessoas.every((p) => p.estado !== 'desmaiado'), `alguém ficou apagado no fim (${ctx()})`);
    assert.equal(m.mortes.length, mortos.size); assert.equal(m.contagem.mortes, mortos.size);
    const c = classificar(m.pessoas, m.mortes);
    assert.equal(c.ranking.length + c.semDerrubar.length + c.eliminados.length, m.pessoas.length); assert.equal(c.eliminados.length, mortos.size);
    assert.ok([...c.ranking, ...c.vencedores].every((x) => vivo(x.pessoa) && x.derrubou > 0), `eliminado ou zerado no ranking (${ctx()})`);
    // O que as pessoas receberam de crédito confere com o que aconteceu.
    const soma = (f: 'vidro' | 'nocaute' | 'eliminacao' | 'mesa' | 'garrafa' | 'objeto') => m.pessoas.reduce((s, p) => s + p.bagunca.feitos[f], 0);
    assert.ok(m.pessoas.every((p) => p.carona.em < 0 || m.carros[p.carona.em].estado !== 'fora' || m.carros[p.carona.em].tProximo < m.t + 5), `alguém ficou fora do mapa (${ctx()})`);
    assert.ok(soma('vidro') <= m.contagem.vidros, `vidro contado duas vezes (${ctx()})`); assert.ok(!m.perigoAtivo, `acabou com perigo ativo (${ctx()})`);
    assert.ok(soma('nocaute') <= m.contagem.apagoes && soma('mesa') <= m.contagem.mesas && soma('garrafa') <= m.contagem.garrafas);
    assert.equal(soma('objeto'), m.contagem.acertos - this.emSi, `arremesso sem crédito (${ctx()})`); assert.equal(soma('eliminacao'), m.mortes.filter((x) => x.autor >= 0).length);
    for (const p of m.pessoas) {
      assert.equal(p.experiencia, this.experiencia.get(p.id) ?? 0, `experiência de ${p.nome} não bate com os créditos (${ctx()})`);
      assert.equal(p.nivel, nivelDe(p.experiencia), `nível de ${p.nome} não bate com a experiência (${ctx()})`);
    }
    const placar = () => JSON.stringify(m.pessoas.map((p) => [p.bagunca.dano, p.bagunca.feitos, p.experiencia, p.estado === 'morto'])), antes = placar();
    for (let i = 0; i < 60 * 8; i++) { m.passo(); m.drenar(); }
    assert.equal(placar(), antes, `o placar mudou depois do fim (${ctx()})`);
  }
}
