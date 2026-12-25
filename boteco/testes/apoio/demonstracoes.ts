import assert from 'node:assert/strict';
import { criarMundo, type Rodada, rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import { FOGO } from '../../src/sim/fogo/chama.ts';
import type { Mundo } from '../../src/sim/mundo.ts';
import type { Evento, TipoEvento } from '../../src/sim/tipos.ts';
import { jogadas } from './cadeia.ts';
import { doPerfil, type Perfil } from './perfis.ts';

/** Com que semente cada demonstração abre. Nelas a cena se completa; com outra pode dar em nada. Se uma regra mudar, ache outras com apoio/procurar-demonstracoes.ts. */
export const DEMONSTRACOES: Record<Ensaio, { semente: number; perfil: Perfil }> = {
  janela: { semente: 197, perfil: 'intenso' }, escada: { semente: 10, perfil: 'intenso' }, cadeira: { semente: 32, perfil: 'rapido' }, incendio: { semente: 11, perfil: 'medio' },
};
/** Até quando cada cena é assistida, em segundos. */
export const ATE: Record<Ensaio, number> = { janela: 40, escada: 14, cadeira: 14, incendio: 400 };
export const demonstracao = (e: Ensaio, semente = DEMONSTRACOES[e].semente, perfil = DEMONSTRACOES[e].perfil): Rodada => (
  { ...rodadaPadrao('ladeira', semente), ajustes: doPerfil(perfil), ensaio: e }
);

/** Os acontecimentos pedidos, nesta ordem, com qualquer coisa no meio. */
export function emOrdem(ev: readonly Evento[], tipos: TipoEvento[]): Evento[] {
  let i = 0; const r: Evento[] = [];
  for (const t of tipos) { while (i < ev.length && ev[i].tipo !== t) i++; assert.ok(i < ev.length, `faltou ${t} depois de ${r.at(-1)?.tipo ?? 'nada'}`); r.push(ev[i++]); }
  return r;
}

/** O que cada demonstração precisa mostrar. Recebe a rodada já andada e tudo o que aconteceu. */
export const CONFERE: Record<Ensaio, (m: Mundo, ev: readonly Evento[]) => void> = {
  janela(m, ev) {
    const CADEIA: TipoEvento[] = ['jogou', 'vidro', 'caiu-no-carro', 'capotou', 'explodiu', 'incendio'];
    const [jogou, vidro, teto, capotou, explodiu, fogo] = emOrdem(ev, CADEIA), autor = jogou.a;
    for (const e of [vidro, teto, capotou, explodiu, fogo]) assert.equal(e.credito, autor, e.tipo);
    assert.equal(teto.a, jogou.b); assert.ok(explodiu.carro); assert.ok(vidro.y > 3 && teto.y < vidro.y); emOrdem(ev, ['incendio', 'bombeiros']);
    const j = jogadas([...ev])[0]; assert.equal(j.autor, autor);
    for (const t of [...CADEIA, 'bombeiros']) assert.ok(j.passos.some((p) => p.tipo === t), t);
    // Um feito por vítima: ninguém é eliminado ou apagado duas vezes, e o vidro conta uma vez por vidraça.
    const creditos = ev.filter((e) => e.tipo === 'creditou'), fora = creditos.filter((e) => e.feito === 'eliminacao').map((e) => e.b);
    assert.equal(new Set(fora).size, fora.length); assert.ok(creditos.filter((e) => e.feito === 'vidro').length <= m.contagem.vidros); assert.ok(creditos.every((e) => e.a !== e.b));
  },
  escada(_m, ev) {
    const [jogou, queda, rolou] = emOrdem(ev, ['jogou', 'queda-alta', 'rolou']);
    assert.equal(queda.a, jogou.b); assert.equal(rolou.a, jogou.b); assert.equal(rolou.credito, jogou.a);
  },
  cadeira(m, ev) {
    const solta = ev.find((e) => e.tipo === 'rodas-empurrou'); assert.ok(solta, 'ninguém empurrou');
    const dona = criarMundo({ ...rodadaPadrao('ladeira', m.semente), ajustes: { ...m.ajustes }, ensaio: 'cadeira' }).rodados[0].ocupante;
    const pegos = ev.filter((e) => e.tipo === 'rodas-atropelou' && e.credito === solta.a);
    assert.ok(pegos.length >= 2, `${pegos.length} atingidos`); assert.ok(pegos.every((e) => e.a !== dona && e.a !== solta.a)); assert.ok(m.pessoas[dona]);
  },
  incendio(m, ev) {
    assert.equal(m.fase, 'fim'); assert.equal(m.chamas.length, 0); assert.ok(m.contagem.chamas <= FOGO.porRodada);
    emOrdem(ev, ['explodiu', 'incendio', 'sirene', 'bombeiros', 'molhou', 'apagou']);
    const agua = ev.filter((e) => e.tipo === 'molhou'), turma = m.pessoas.filter((p) => p.papel === 'bombeiro').map((p) => p.id);
    assert.equal(turma.length, 2); assert.ok(agua.every((e) => !turma.includes(e.credito ?? -1))); assert.ok(m.pocas.filter((q) => q.agua).length <= 46);
  },
};
