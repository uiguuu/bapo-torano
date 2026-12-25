// A cadeia janela → carro → capotamento, escada, rodas, incêndio e água, em cenários montados e repetíveis. Rodadas normais ficam na auditoria.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jogadas } from './apoio/cadeia.ts';
import { lerEndereco } from '../src/jogo/endereco.ts';
import { Cronica } from '../src/jogo/cronica.ts';
import { ATE, CONFERE, demonstracao } from './apoio/demonstracoes.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import type { Ensaio } from '../src/sim/ensaio.ts';
import { acender, FOGO } from '../src/sim/fogo/chama.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import { doPerfil } from './apoio/perfis.ts';
import type { Evento, TipoEvento } from '../src/sim/tipos.ts';
import { Fiscal } from './apoio/fiscal.ts';

/** Anda conferindo todas as regras a cada passo. */
function rodar(m: Mundo, ate: number): Evento[] { const f = new Fiscal(m), ev: Evento[] = []; while (m.t < ate && m.fase !== 'fim') ev.push(...f.passo()); return ev; }

const assistir = (e: Ensaio) => { const m = criarMundo(demonstracao(e)), ev = rodar(m, ATE[e]); CONFERE[e](m, ev); };
test('janela, teto do carro, capotamento, explosão, incêndio e bombeiros saem de um agarrão só, todos do mesmo autor', () => assistir('janela'));
test('escada: quem é jogado do alto cai, rola e termina no chão de baixo', () => assistir('escada'));
test('cadeira de rodas: o empurrão desce, atinge terceiros e o crédito é de quem empurrou', () => assistir('cadeira'));
test('incêndio: tem limite, é apagado por água, os bombeiros não dão nem ganham crédito e a rodada acaba', () => assistir('incendio'));

test('a mesma demonstração repete tudo, e voltar no meio da cadeia continua igual', () => {
  for (const e of ['janela', 'incendio', 'cadeira'] as Ensaio[]) {
    const a = criarMundo(demonstracao(e)), b = criarMundo(demonstracao(e)), meio = { janela: 15, incendio: 40, cadeira: 6.4, escada: 7.5 }[e], fim = meio + 12;
    while (a.t < meio) { a.passo(); a.drenar(); } const foto = fotografar(a); while (a.t < fim) { a.passo(); a.drenar(); } while (b.t < fim) { b.passo(); b.drenar(); }
    const estado = (m: Mundo) => JSON.stringify([m.assinatura(), m.carros, m.rodados, m.chamas, m.brigada, m.pocas, m.contagem]); assert.equal(estado(a), estado(b), e);
    revelar(a, foto); while (a.t < fim) { a.passo(); a.drenar(); } assert.equal(estado(a), estado(b), `${e} depois de voltar`);
  }
});

test('fogo sem socorro também acaba', () => {
  const m = criarMundo({ ...rodadaPadrao('ladeira', 3), ajustes: { ...doPerfil('rapido'), transito: 0 } }, false); while (m.t < 3) m.passo(); assert.ok(acender(m, 1, 17, -1)); let maior = 0;
  while (m.t < 160) { m.passo(); m.drenar(); maior = Math.max(maior, m.chamas.length); } assert.equal(m.chamas.length, 0); assert.ok(maior <= FOGO.limite);
});

test('demonstração só existe na ladeira', () => {
  assert.equal(lerEndereco('#mapa=ladeira&rodada=4&demonstracao=janela').rodada.ensaio, 'janela'); assert.equal(lerEndereco('#mapa=vila&rodada=4&demonstracao=janela').rodada.ensaio, null);
});

/** Rodadas comuns, como o jogo abre, achadas com apoio/procurar-demonstracoes.ts. Se uma regra mudar e os testes daqui falharem, rode-o de novo e troque. */
const BATE_DEPOIS_DO_FIM = 173, CADEIA = { semente: 88, tipos: ['agarrou', 'jogou', 'vidro', 'queda-alta', 'colidiu', 'capotou', 'explodiu', 'incendio', 'bombeiros'] as TipoEvento[] };

/** Achado numa auditoria: um carro batia num carro quebrado depois do resultado, e o placar mudava. */
test('depois do fim nada reabre a rodada nem mexe no placar', () => {
  const m = criarMundo(rodadaPadrao('ladeira', BATE_DEPOIS_DO_FIM)); while (m.fase !== 'fim') { m.passo(); m.drenar(); } assert.equal(m.perigoAtivo, false);
  const placar = () => JSON.stringify(m.pessoas.map((p) => [p.bagunca.dano, p.bagunca.feitos, p.vida])).replace(/,[\d.]+\]/g, ''), antes = placar(), mortes = m.mortes.length; let bateu = 0;
  for (let i = 0; i < 600; i++) { m.passo(); bateu += m.drenar().filter((e) => e.tipo === 'colidiu').length; assert.equal(m.fase, 'fim'); }
  assert.ok(bateu > 0, 'esta rodada precisa ter batida depois do fim'); assert.equal(placar(), antes); assert.equal(m.mortes.length, mortes);
});

test('a cadeia inteira já aconteceu sozinha numa rodada comum', () => {
  const m = criarMundo(rodadaPadrao('ladeira', CADEIA.semente)), c = new Cronica(); assert.equal(m.ensaio, null); while (m.fase !== 'fim') { m.passo(); c.anotar(m.tick, m.drenar()); }
  const j = jogadas(c.eventos)[0], tipos = j.passos.map((e) => e.tipo); for (const t of CADEIA.tipos) assert.ok(tipos.includes(t), t); assert.ok(j.autor >= 0 && j.creditos > 0);
});
