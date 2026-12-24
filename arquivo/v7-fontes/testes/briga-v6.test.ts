// Versão 6: a briga nova liga e desliga, repete com a semente, e os padrões da ladeira não apagam nada do que veio antes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pesar } from '../src/cena/quarteirao/assento.ts';
import { eloDe, jogadas } from '../src/jogo/cadeia.ts';
import { digital, escreverCodigo, lerCodigo } from '../src/jogo/codigo.ts';
import { lerEndereco } from '../src/jogo/endereco.ts';
import { Lados } from '../src/jogo/lados.ts';
import { criarMundo, Partida, type Rodada, rodadaPadrao } from '../src/jogo/partida.ts';
import { guardarVisual, lerVisual } from '../src/jogo/preferencias.ts';
import { Queda, vaiCair } from '../src/jogo/queda.ts';
import { AJUSTES_PADRAO } from '../src/sim/parametros.ts';
import { comAvulsos, doPerfil, LADEIRA_V5, LADEIRA_V6, LADEIRA_V7, perfilDe } from '../src/sim/perfis.ts';
import type { Evento } from '../src/sim/tipos.ts';

const armario = (v: Record<string, string> = {}) => ({ v, getItem(k: string) { return this.v[k] ?? null; }, setItem(k: string, x: string) { this.v[k] = x; } });
const v6 = (semente: number, ajustes = LADEIRA_V6): Rodada => ({ ...rodadaPadrao('ladeira', semente), ajustes: { ...ajustes } });
function rodar(r: Rodada, ate: number): { eventos: Evento[]; m: ReturnType<typeof criarMundo> } { const m = criarMundo(r), eventos: Evento[] = []; while (m.t < ate && m.fase !== 'fim') { m.passo(); eventos.push(...m.drenar()); } return { eventos, m }; }

test('a ladeira abre no caos intenso com tiros, briga nova e motoristas; os outros mapas, como antes', () => {
  const a = rodadaPadrao('ladeira', 1).ajustes; assert.deepEqual(a, { ...doPerfil('intenso'), tiroteio: 1, briga: 1, espalha: 1, motoristas: 1 }); assert.equal(perfilDe(a)?.id, 'intenso');
  assert.deepEqual(rodadaPadrao('quarteirao', 1).ajustes, doPerfil('rapido')); assert.deepEqual(rodadaPadrao('boteco', 1).ajustes, AJUSTES_PADRAO);
  assert.deepEqual(lerEndereco('').rodada.ajustes, a, 'sem endereço, o padrão novo'); assert.deepEqual(lerEndereco('#mapa=ladeira').rodada.ajustes, a);
});

test('endereço e código escritos antes da versão 6 continuam com a briga antiga e sem tiros', () => {
  const c = lerCodigo('BAPO-5.0#mapa=ladeira&rodada=22&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&t=22&conf=60a4c360')!, r = c.pedido.rodada as Rodada;
  assert.deepEqual(r.ajustes, doPerfil('intenso')); assert.equal(digital(rodar(r, 22 - 1e-6).m), c.conf, 'o código da versão 5 chega ao mesmo estado');
});

test('trocar de perfil não mexe em tiros, briga e espalhamento', () => { const a = comAvulsos(doPerfil('medio'), LADEIRA_V6); assert.equal(perfilDe(a)?.id, 'medio'); assert.ok(a.tiroteio && a.briga && a.espalha); assert.ok(!comAvulsos(doPerfil('medio'), LADEIRA_V5).briga); });

test('primeira abertura em pixel art mesmo com preferência antiga; nada antigo é reescrito e a escolha nova fica', () => {
  assert.equal(lerVisual(null).estilo, 'medio'); assert.equal(lerVisual(armario()).estilo, 'medio');
  const velho = JSON.stringify({ sangue: false, facetado: true, poucos: true, estilo: 'original' }), g = armario({ 'boteco.visual': velho }), v = lerVisual(g);
  assert.equal(v.estilo, 'medio'); assert.equal(v.sangue, false, 'o resto da preferência antiga vale'); assert.equal(v.poucos, true);
  guardarVisual(g, { ...v, estilo: 'original' }); assert.equal(g.v['boteco.visual'], velho); assert.equal(lerVisual(g).estilo, 'original', 'quem volta para o Original fica nele');
  assert.equal(lerVisual(armario({ 'boteco.visual': '{ruim', 'bapo.visual-6': '[]' })).estilo, 'medio');
});

test('os lados A e B saem de fábrica com a mesma rodada e só o trânsito diferente, e os antigos voltam com um clique', () => {
  const velho = JSON.stringify({ a: { nome: 'Meu', ajustes: { contagio: 2 } } }), g = armario({ 'bapo.lados': velho }), l = new Lados(g);
  assert.deepEqual(l.lados.a.ajustes, LADEIRA_V7); assert.deepEqual(l.lados.b.ajustes, LADEIRA_V6); assert.equal(l.valendo(LADEIRA_V6), 'b');
  const { motoristas: _m, ...a } = l.lados.a.ajustes, { motoristas: _n, ...b } = l.lados.b.ajustes; assert.deepEqual(a, b, 'só o trânsito muda'); const seis = armario({ 'bapo.lados': velho, 'bapo.lados-6': velho.replace('Meu', 'Da 6') }); assert.equal(new Lados(seis).antigos?.a?.nome, 'Da 6', 'vale a versão mais recente');
  assert.equal(l.antigos?.a?.nome, 'Meu'); l.trazerAntigos(); assert.equal(l.lados.a.nome, 'Meu'); assert.equal(l.lados.a.ajustes.contagio, 2); assert.equal(g.v['bapo.lados'], velho); assert.equal(new Lados(g).lados.a.nome, 'Meu');
});

test('ligar briga e espalhamento só muda a ladeira', () => {
  for (const mapa of ['quarteirao', 'boteco'] as const) { const r = rodadaPadrao(mapa, 8), a = rodar(r, 45).m, b = rodar({ ...r, ajustes: { ...r.ajustes, briga: 1, espalha: 1 } }, 45).m; assert.equal(a.assinatura(), b.assinatura(), mapa); }
  assert.notEqual(rodar(v6(7), 40).m.assinatura(), rodar(v6(7, LADEIRA_V5), 40).m.assinatura());
});

test('a rodada nova repete, tem um incidente só e volta no tempo para o mesmo estado', () => {
  const a = rodar(v6(7), 60), b = rodar(v6(7), 60); assert.equal(a.m.assinatura(), b.m.assinatura()); assert.equal(a.eventos.filter((e) => e.tipo === 'incidente').length, 1);
  const p = new Partida({ acontecer: () => {}, chegar: () => {} }); p.comecar(v6(7), true); for (let i = 0; i < 2400; i++) p.passo(); const antes = p.mundo.assinatura(); for (let i = 0; i < 900; i++) p.passo(); const depois = p.mundo.assinatura();
  p.irPara(2400); p.procurar(); assert.equal(p.mundo.assinatura(), antes); p.irPara(3300); p.procurar(); assert.equal(p.mundo.assinatura(), depois);
  const c = lerCodigo(escreverCodigo(p.rodada, p.mundo))!; assert.deepEqual(c.pedido.rodada, p.rodada); assert.equal(c.conf, digital(p.mundo));
});

test('na briga nova há golpes de vários tipos, revide e esquiva, e ninguém repete soco no vazio', () => {
  const todos = [3, 7, 12].flatMap((s) => rodar(v6(s), 90).eventos), golpes = todos.filter((e) => e.tipo === 'golpe'), tipos = new Map<string, number>(); for (const e of golpes) { const k = e.causa === 'empurrao' ? 'empurrão' : e.golpe ?? 'soco'; tipos.set(k, (tipos.get(k) ?? 0) + 1); }
  assert.ok(golpes.length > 150, `${golpes.length} golpes`); assert.ok(tipos.size >= 5, [...tipos.keys()].join()); assert.ok(Math.max(...tipos.values()) / golpes.length < 0.5, JSON.stringify([...tipos]));
  assert.ok(todos.some((e) => e.tipo === 'esquivou')); assert.ok(todos.filter((e) => e.tipo === 'errou').length < golpes.length * 0.25);
});

test('a lista de jogadas liga cada passo a um anterior e a origem só cita o que foi registrado antes', () => {
  let vistas = 0;
  for (const s of [7, 12, 22]) { const { eventos } = rodar(v6(s), 120); for (const j of jogadas(eventos)) { vistas++; assert.equal(eloDe(j, 0), null); for (let i = 1; i < j.passos.length; i++) { const elo = eloDe(j, i)!; assert.ok(elo && elo.dt >= 0); if (elo.como === 'pessoa') assert.ok(elo.quem >= 0); }
    for (const e of j.antes) { assert.ok(eventos.includes(e)); assert.ok(e.t <= j.inicio); } if (j.autor < 0) assert.equal(j.antes.length, 0, 'acidente sem dono não ganha autor'); } }
  assert.ok(vistas > 5);
});

test('a câmera pega quem sai de um andar para outro antes de cruzar a janela e fica até um respiro no chão', () => {
  let achou = 0;
  for (const s of [61, 88, 22]) { const m = criarMundo(v6(s)), q = new Queda(); let quem = -1, voou = 0, chao = 0;
    while (m.t < 90 && m.fase !== 'fim') { m.passo(); m.drenar(); const p = q.olhar(m); if (p) { if (p.id !== quem) { assert.ok(vaiCair(m, p)); quem = p.id; voou = chao = 0; } if (p.estado === 'voando') voou++; else chao++; } else if (quem >= 0) { if (voou > 5) { achou++; assert.ok(chao >= 60, `respiro de ${chao} passos`); } quem = -1; } } }
  assert.ok(achou > 0);
});

test('o capotamento pesa: demora a passar da quina, cai rápido e assenta em cada lado junto com a simulação', () => {
  const Q = Math.PI / 2; for (const n of [-2, -1, 0, 1, 2, 3]) assert.ok(Math.abs(pesar(n * Q) - n * Q) < 1e-9);
  let antes = pesar(-3); for (let t = -3; t <= 5; t += 0.01) { const v = pesar(t); assert.ok(v >= antes - 1e-9); antes = v; }
  const vel = (x: number) => pesar(x + 0.02) - pesar(x - 0.02); assert.ok(vel(Q * 0.5) < vel(Q * 0.2), 'mais lento na quina');
});
