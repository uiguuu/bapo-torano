// Roda um bloco de partidas conferindo as regras a cada passo. Executado em threads por simulacao.test.ts.
import assert from 'node:assert/strict';
import { parentPort, workerData } from 'node:worker_threads';
import { hostil, noAr, vivo } from '../src/sim/estados.ts';
import { Mundo } from '../src/sim/mundo.ts';
import { BOTECO } from '../src/sim/planta.ts';
import { classificar } from '../src/sim/placar.ts';
import type { Evento } from '../src/sim/tipos.ts';
import { hyp } from '../src/sim/util.ts';

const MAX = 300;
const { limite: LIMITE, fixos: FIXOS } = BOTECO;
export function conferir(de: number, ate: number) {
  const duplas = new Set<string>(), origens = new Set<string>(), finais = new Set<string>();
  const total = { arremessos: 0, acertos: 0, terceiros: 0, mesas: 0, motivoMesa: 0, apagoes: 0, acordaram: 0, mortes: 0, comMorte: 0, escaparam: 0, semGolpe: 0, emCadeia: 0, tropecos: 0, pancadas: 0, jogados: 0, bloqueios: 0 };
  for (let s = de; s <= ate; s++) {
    const m = new Mundo(s), fuga = new Float32Array(m.pessoas.length), caca = new Float32Array(m.pessoas.length), mortos = new Set<number>();
    let emSi = 0; // objeto que quicou e voltou em quem jogou
    const ctx = () => `semente ${s}, t=${m.t.toFixed(1)}`;
    while (m.fase !== 'fim' && m.t < MAX) {
      const antes = m.pessoas.map((p) => p.estado);
      m.passo();
      const ev: Evento[] = m.drenar();
      for (const e of ev) {
        if (['golpe', 'arremesso', 'pegou', 'errou', 'agarrou', 'jogou'].includes(e.tipo)) assert.ok(!['desmaiado', 'morto', 'caido', 'acordando', 'carregado', 'voando'].includes(antes[e.a]), `${m.pessoas[e.a].nome} agiu fora de combate (${ctx()})`);
        if (['golpe', 'impacto', 'ferido', 'desmaiou'].includes(e.tipo)) assert.notEqual(antes[e.tipo === 'golpe' || e.tipo === 'impacto' ? e.b : e.a], 'morto', `${e.tipo} em quem já morreu (${ctx()})`);
        if (e.tipo === 'morreu') { assert.ok(!mortos.has(e.a), `morreu duas vezes (${ctx()})`); mortos.add(e.a); }
        if (e.tipo === 'golpe') assert.notEqual(antes[e.b], 'desmaiado', `golpe em quem estava apagado (${ctx()})`);
        if (e.tipo === 'impacto' && e.a === e.b) emSi++;
        if (e.tipo === 'motivo' && e.causa === 'mesa') total.motivoMesa++;
        if (e.tipo === 'acordou') total.acordaram++;
      }
      for (const id of mortos) {
        const p = m.pessoas[id];
        assert.equal(p.estado, 'morto', `${p.nome} ressuscitou (${ctx()})`);
        assert.ok(p.item < 0 && p.quer < 0 && p.carregando < 0 && p.carregadoPor < 0 && p.sentadoEm < 0 && p.alvo < 0 && p.vida === 0, `${p.nome} morreu segurando algo (${ctx()})`);
        assert.ok(!m.objetos.some((o) => o.ocupante === id || o.reserva === id), `objeto preso com quem morreu (${ctx()})`);
      }
      for (const p of m.pessoas) {
        if (hostil(p)) assert.ok(vivo(m.pessoas[p.alvo]), `${p.nome} ataca quem já morreu (${ctx()})`);
        assert.ok(Number.isFinite(p.x + p.y + p.z + p.vida + p.dir), `número inválido (${ctx()})`);
        assert.ok(p.x >= LIMITE.x0 && p.x <= LIMITE.x1 && p.z >= LIMITE.z0 && p.z <= LIMITE.z1, `${p.nome} saiu do mapa (${ctx()})`);
        assert.ok(noAr(p) || !FIXOS.some((r) => p.x > r.x0 + 0.05 && p.x < r.x1 - 0.05 && p.z > r.z0 + 0.05 && p.z < r.z1 - 0.05), `${p.nome} entrou num móvel fixo (${ctx()})`);
        assert.ok(p.y >= 0 && p.y < 5 && (p.y === 0 || noAr(p)), `${p.nome} ficou pendurado no ar (${ctx()})`);
        if (p.estado === 'carregado') assert.equal(m.pessoas[p.carregadoPor]?.carregando, p.id, `${p.nome} carregado por ninguém (${ctx()})`);
        if (p.carregando >= 0) assert.equal(m.pessoas[p.carregando].estado, 'carregado', `${p.nome} carrega quem não está carregado (${ctx()})`);
        if (p.estado === 'mirando') assert.ok(p.item >= 0, `${p.nome} mira de mãos vazias (${ctx()})`);
        if (p.estado === 'virando-mesa') assert.ok(p.quer >= 0, `${p.nome} vira mesa nenhuma (${ctx()})`);
        if (p.item >= 0) assert.equal(m.objetos[p.item].reserva, p.id, `${p.nome} segura objeto de outro (${ctx()})`);
        fuga[p.id] = p.estado === 'fugindo' ? fuga[p.id] + 1 / 60 : 0;
        caca[p.id] = p.estado === 'perseguindo' ? caca[p.id] + 1 / 60 : 0;
        assert.ok(fuga[p.id] < 20, `${p.nome} foge há tempo demais (${ctx()})`);
        assert.ok(caca[p.id] < 12, `${p.nome} persegue há tempo demais (${ctx()})`);
      }
      for (const o of m.objetos) assert.ok(Number.isFinite(o.x + o.y + o.z) && hyp(o.x, o.z) < 13 && o.y > -0.01 && o.y < 6, `objeto perdido (${ctx()})`);
    }
    assert.equal(m.fase, 'fim', `a rodada ${s} não terminou em ${MAX} s`);
    assert.ok(m.pessoas.every((p) => p.estado !== 'desmaiado'), `alguém ficou apagado no fim da rodada ${s}`);
    assert.equal(m.mortes.length, mortos.size); assert.equal(m.contagem.mortes, mortos.size);
    const c = classificar(m.pessoas, m.mortes);
    assert.equal(c.ranking.length + c.semBagunca.length + c.eliminados.length, m.pessoas.length); assert.equal(c.eliminados.length, mortos.size);
    assert.ok([...c.ranking, ...c.vencedores].every((x) => vivo(x.pessoa) && x.pontos > 0), `eliminado ou zerado no ranking (${ctx()})`);
    // O que as pessoas receberam de crédito confere com o que aconteceu.
    const soma = (f: 'nocaute' | 'eliminacao' | 'mesa' | 'garrafa' | 'objeto') => m.pessoas.reduce((s, p) => s + p.bagunca.feitos[f], 0);
    assert.ok(soma('nocaute') <= m.contagem.apagoes && soma('mesa') <= m.contagem.mesas && soma('garrafa') <= m.contagem.garrafas);
    assert.equal(soma('objeto'), m.contagem.acertos - emSi, `arremesso sem crédito (${ctx()})`); assert.equal(soma('eliminacao'), m.mortes.filter((x) => x.autor >= 0).length);
    const total1 = JSON.stringify(m.pessoas.map((p) => [p.bagunca.dano, p.bagunca.feitos, p.estado === 'morto']));
    for (let i = 0; i < 60 * 8; i++) { m.passo(); m.drenar(); }
    assert.equal(JSON.stringify(m.pessoas.map((p) => [p.bagunca.dano, p.bagunca.feitos, p.estado === 'morto'])), total1, `o placar mudou depois do fim (semente ${s})`);
    total.mortes += mortos.size; if (mortos.size) total.comMorte++;
    duplas.add(`${m.direcao.a}-${m.direcao.b}`); origens.add(m.direcao.tipo); finais.add(m.assinatura());
    for (const k of ['arremessos', 'acertos', 'terceiros', 'mesas', 'apagoes', 'escaparam', 'emCadeia', 'tropecos', 'pancadas', 'jogados', 'bloqueios'] as const) total[k] += m.contagem[k];
    if (!m.registro.length) total.semGolpe++;
  }
  return { total, duplas: [...duplas], origens: [...origens], finais: [...finais] };
}
if (parentPort) parentPort.postMessage(conferir(workerData.de, workerData.ate));
