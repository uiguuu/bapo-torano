// A cadeia janela → carro → capotamento, escada, rodas, incêndio e água, em cenários montados e repetíveis. Rodadas normais ficam na auditoria.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jogadas } from '../src/jogo/cadeia.ts';
import { Cronica } from '../src/jogo/cronica.ts';
import { DEMONSTRACOES } from '../src/jogo/demonstracoes.ts';
import { criarMundo, rodadaPadrao, type Rodada } from '../src/jogo/partida.ts';
import type { Ensaio } from '../src/sim/ensaio.ts';
import { acender, FOGO } from '../src/sim/fogo/chama.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import type { Evento, TipoEvento } from '../src/sim/tipos.ts';
import { Fiscal } from './apoio/fiscal.ts';

const demonstracao = (e: Ensaio): Rodada => ({ ...rodadaPadrao('ladeira', DEMONSTRACOES[e].semente), ajustes: doPerfil(DEMONSTRACOES[e].perfil), ensaio: e });
/** Anda conferindo todas as regras a cada passo. */
function rodar(m: Mundo, ate: number): Evento[] { const f = new Fiscal(m), ev: Evento[] = []; while (m.t < ate && m.fase !== 'fim') ev.push(...f.passo()); return ev; }
function emOrdem(ev: readonly Evento[], tipos: TipoEvento[]): Evento[] { let i = 0; const r: Evento[] = []; for (const t of tipos) { while (i < ev.length && ev[i].tipo !== t) i++; assert.ok(i < ev.length, `faltou ${t} depois de ${r.at(-1)?.tipo ?? 'nada'}`); r.push(ev[i++]); } return r; }

test('janela, teto do carro, capotamento, explosão, incêndio e bombeiros saem de um agarrão só, todos do mesmo autor', () => {
  const m = criarMundo(demonstracao('janela')), ev = rodar(m, 40);
  const [jogou, vidro, teto, capotou, explodiu, fogo] = emOrdem(ev, ['jogou', 'vidro', 'caiu-no-carro', 'capotou', 'explodiu', 'incendio']), autor = jogou.a;
  for (const e of [vidro, teto, capotou, explodiu, fogo]) assert.equal(e.credito, autor, e.tipo);
  assert.equal(teto.a, jogou.b); assert.ok(explodiu.carro); assert.ok(vidro.y > 3 && teto.y < vidro.y); emOrdem(ev, ['incendio', 'bombeiros']);
  const j = jogadas(ev)[0]; assert.equal(j.autor, autor); for (const t of ['jogou', 'vidro', 'caiu-no-carro', 'capotou', 'explodiu', 'incendio', 'bombeiros'] as TipoEvento[]) assert.ok(j.passos.some((p) => p.tipo === t), t);
  // Um feito por vítima: ninguém é eliminado ou apagado duas vezes, e o ponto do vidro é um por vidraça.
  const pontos = ev.filter((e) => e.tipo === 'pontuou'), fora = pontos.filter((e) => e.feito === 'eliminacao').map((e) => e.b); assert.equal(new Set(fora).size, fora.length); assert.ok(pontos.filter((e) => e.feito === 'vidro').length <= m.contagem.vidros);
  assert.ok(pontos.every((e) => e.a !== e.b));
});

test('a mesma demonstração repete tudo, e voltar no meio da cadeia continua igual', () => {
  for (const e of ['janela', 'incendio', 'cadeira'] as Ensaio[]) {
    const a = criarMundo(demonstracao(e)), b = criarMundo(demonstracao(e)), meio = { janela: 15, incendio: 40, cadeira: 6.4, escada: 7.5 }[e], fim = meio + 12;
    while (a.t < meio) { a.passo(); a.drenar(); } const foto = fotografar(a); while (a.t < fim) { a.passo(); a.drenar(); } while (b.t < fim) { b.passo(); b.drenar(); }
    const estado = (m: Mundo) => JSON.stringify([m.assinatura(), m.carros, m.rodados, m.chamas, m.brigada, m.pocas, m.contagem]); assert.equal(estado(a), estado(b), e);
    revelar(a, foto); while (a.t < fim) { a.passo(); a.drenar(); } assert.equal(estado(a), estado(b), `${e} depois de voltar`);
  }
});

test('escada: quem é jogado do alto cai, rola e termina no chão de baixo', () => {
  const ev = rodar(criarMundo(demonstracao('escada')), 14), [jogou, queda, rolou] = emOrdem(ev, ['jogou', 'queda-alta', 'rolou']); assert.equal(queda.a, jogou.b); assert.equal(rolou.a, jogou.b); assert.equal(rolou.credito, jogou.a);
});

test('cadeira de rodas: o empurrão desce, atinge terceiros e o crédito é de quem empurrou', () => {
  const m = criarMundo(demonstracao('cadeira')), dona = m.rodados[0].ocupante, ev = rodar(m, 14), solta = ev.find((e) => e.tipo === 'rodas-empurrou')!, pegos = ev.filter((e) => e.tipo === 'rodas-atropelou' && e.credito === solta.a);
  assert.ok(pegos.length >= 2); assert.ok(pegos.every((e) => e.a !== dona && e.a !== solta.a)); assert.ok(m.pessoas[dona]);
});

test('incêndio: tem limite, é apagado por água, os bombeiros não dão nem ganham crédito e a rodada acaba', () => {
  const m = criarMundo(demonstracao('incendio')), ev = rodar(m, 400); assert.equal(m.fase, 'fim'); assert.equal(m.chamas.length, 0); assert.ok(m.contagem.chamas <= FOGO.porRodada); emOrdem(ev, ['explodiu', 'incendio', 'sirene', 'bombeiros', 'molhou', 'apagou']);
  const agua = ev.filter((e) => e.tipo === 'molhou'), turma = m.pessoas.filter((p) => p.papel === 'bombeiro').map((p) => p.id); assert.equal(turma.length, 2); assert.ok(agua.every((e) => !turma.includes(e.credito ?? -1)));
  assert.ok(m.pocas.filter((q) => q.agua).length <= 46);
});

test('fogo sem socorro também acaba, e só pega na ladeira', () => {
  const m = criarMundo({ ...rodadaPadrao('ladeira', 3), ajustes: { ...doPerfil('rapido'), transito: 0 } }, false); while (m.t < 3) m.passo(); assert.ok(acender(m, 1, 17, -1)); let maior = 0;
  while (m.t < 160) { m.passo(); m.drenar(); maior = Math.max(maior, m.chamas.length); } assert.equal(m.chamas.length, 0); assert.ok(maior <= FOGO.limite);
  const q = criarMundo(rodadaPadrao('quarteirao', 3)); assert.equal(acender(q, 0, 0, -1), false); assert.equal(q.chamas.length, 0);
});

test('demonstração não existe fora da ladeira nem muda uma rodada de verdade', () => {
  const a = criarMundo({ ...rodadaPadrao('quarteirao', 4), ensaio: 'janela' }), b = criarMundo(rodadaPadrao('quarteirao', 4)); assert.equal(a.ensaio, null); for (let i = 0; i < 1200; i++) { a.passo(); b.passo(); } assert.equal(a.assinatura(), b.assinatura());
});

/** Achado na auditoria: na 46, um carro bate num carro quebrado depois do resultado; na 27, uma cadeira de rodas acelera no passo em que a rodada fecha. */
test('depois do fim nada reabre a rodada nem mexe no placar', () => {
  for (const [s, perfil] of [[46, 'intenso'], [27, 'medio']] as const) {
    const m = criarMundo({ ...rodadaPadrao('ladeira', s), ajustes: doPerfil(perfil) }); while (m.fase !== 'fim') { m.passo(); m.drenar(); } assert.equal(m.perigoAtivo, false);
    const placar = () => JSON.stringify(m.pessoas.map((p) => [p.bagunca.dano, p.bagunca.feitos, p.vida])), antes = placar(), mortes = m.mortes.length; let bateu = 0;
    for (let i = 0; i < 600; i++) { m.passo(); bateu += m.drenar().filter((e) => e.tipo === 'colidiu').length; assert.equal(m.fase, 'fim'); }
    if (s === 46) assert.ok(bateu > 0, 'esta rodada precisa ter batida depois do fim'); assert.equal(placar().replace(/,[\d.]+\]/g, ''), antes.replace(/,[\d.]+\]/g, '')); assert.equal(m.mortes.length, mortes);
  }
});

/** Sem demonstração: rodada comum, no modo que abre. Se uma regra mudar e isto falhar, procure outra com testes/apoio/achados.ts. */
test('a cadeia inteira já aconteceu sozinha numa rodada comum', () => {
  const m = criarMundo({ ...rodadaPadrao('ladeira', 194), ajustes: doPerfil('rapido') }), c = new Cronica(); assert.equal(m.ensaio, null); while (m.t < 62) { m.passo(); c.anotar(m.tick, m.drenar()); }
  const j = jogadas(c.eventos)[0], tipos = j.passos.map((e) => e.tipo); for (const t of ['jogou', 'queda-alta', 'atropelou', 'colidiu', 'capotou', 'explodiu', 'incendio'] as const) assert.ok(tipos.includes(t), t); assert.ok(j.autor >= 0 && j.pontos > 0);
});
