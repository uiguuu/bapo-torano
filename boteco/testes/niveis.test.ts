// Níveis: quanto se ganha, até onde vai e o que muda para quem sobe.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { fotografar, revelar } from '../src/sim/foto.ts';
import { DEGRAUS, nivelDe, NIVEIS, NIVEL_MAXIMO, VALE } from '../src/sim/porrada/nivel.ts';
import { creditar, creditarDano } from '../src/sim/regras/bagunca.ts';
import { machucar } from '../src/sim/regras/ferimentos.ts';
import type { Mundo } from '../src/sim/mundo.ts';
import type { CausaDano } from '../src/sim/tipos.ts';
import { vitorias } from './apoio/duelo.ts';
import { semHabilidades } from './apoio/niveis.ts';
import { calmo } from './apoio/rodar.ts';

const novo = () => calmo(5);
const porNo = (m: Mundo, id: number, nivel: number) => {
  const p = m.pessoas[id];
  p.nivel = nivel;
  p.experiencia = DEGRAUS[nivel - 1];
  return p;
};

test('derrubar vale conforme o nível de quem caiu, e morte e desmaio valem o mesmo', () => {
  assert.ok(VALE.every((v, i) => !i || v >= VALE[i - 1]) && VALE[NIVEL_MAXIMO - 1] > VALE[0], 'vítima de nível alto vale mais');
  for (let n = 1; n <= NIVEL_MAXIMO; n++)
    for (const morre of [false, true]) {
      const m = novo(),
        p = m.pessoas[1],
        v = porNo(m, 2, n);
      if (morre) v.trauma = 999;
      machucar(m, v, 120, 'golpe', 1);
      assert.equal(v.estado, morre ? 'morto' : 'desmaiado');
      assert.equal(p.experiencia, VALE[n - 1]);
      assert.equal(p.nivel, nivelDe(VALE[n - 1]));
    }
});

test('todo mundo começa no 1; bagunça, dano, acidente e estrago em si mesmo não dão nível', () => {
  const m = novo(),
    p = m.pessoas[1];
  assert.ok(m.pessoas.every((q) => q.nivel === 1 && q.experiencia === 0));
  for (const f of ['objeto', 'queda', 'jogado', 'cadeia', 'armadilha', 'mesa', 'garrafa', 'vidro'] as const) creditar(m, 1, f, 4);
  creditarDano(m, 1, 2, 500);
  machucar(m, m.pessoas[3], 120, 'tropeco', -1);
  machucar(m, p, 120, 'parede', 1);
  assert.ok(m.pessoas.every((q) => q.nivel === 1 && q.experiencia === 0));
});

test('o nível para no 5, e nada muda depois do fim da rodada', () => {
  assert.equal(NIVEL_MAXIMO, 5);
  assert.equal(NIVEIS.length, DEGRAUS.length);
  assert.equal(NIVEIS.length, VALE.length);
  const m = novo(),
    p = m.pessoas[1];
  for (let id = 2; id < 40; id++) {
    machucar(m, m.pessoas[id], 120, 'golpe', 1);
    assert.ok(p.nivel <= 5);
  }
  assert.equal(p.nivel, 5);
  const n = novo();
  machucar(n, n.pessoas[2], 120, 'golpe', 1);
  const antes = n.pessoas[1].experiencia;
  n.fase = 'fim';
  creditar(n, 1, 'nocaute', 4);
  machucar(n, n.pessoas[5], 120, 'golpe', 1);
  assert.equal(n.pessoas[1].experiencia, antes);
});

test('voltar no tempo devolve o nível', () => {
  const m = novo(),
    p = () => m.pessoas[1];
  machucar(m, m.pessoas[2], 120, 'golpe', 1);
  const f = fotografar(m),
    nivel = p().nivel;
  for (let id = 3; id < 9; id++) machucar(m, m.pessoas[id], 120, 'golpe', 1);
  assert.equal(p().nivel, 5);
  revelar(m, f);
  assert.deepEqual([p().nivel, p().experiencia], [nivel, 1]);
});

/** Uma pancada que mata qualquer um: vida zerada e trauma muito acima do limite. */
const fatal = (nivel: number, causa: CausaDano, autor: number) => {
  const m = novo(),
    v = porNo(m, 2, nivel);
  v.trauma = 999;
  machucar(m, v, 200, causa, autor);
  return v.estado;
};

test('no nível 5, acidente bobo sozinho só desmaia; no 4 e abaixo, mata', () => {
  for (const causa of ['tropeco', 'escorregao', 'escada'] as const) {
    for (const autor of [-1, 2]) assert.equal(fatal(5, causa, autor), 'desmaiado', `${causa} sem culpado ou por culpa própria`);
    assert.equal(fatal(5, causa, 1), 'morto', `${causa} provocado por outra pessoa`);
    for (const nivel of [1, 2, 3, 4]) assert.equal(fatal(nivel, causa, -1), 'morto', `${causa} no nível ${nivel}`);
  }
});

test('carro, fogo, explosão e pancada continuam matando o nível 5', () => {
  for (const causa of ['atropelado', 'fogo', 'explosao', 'tiro', 'golpe', 'parede'] as const) assert.equal(fatal(5, causa, -1), 'morto', causa);
});

test('depois de escapar do tropeção, a próxima pancada de verdade ainda mata', () => {
  const m = novo(),
    v = porNo(m, 2, 5);
  v.trauma = 999;
  machucar(m, v, 200, 'tropeco', -1);
  assert.equal(v.estado, 'desmaiado');
  v.vida = 20;
  v.estado = 'parado';
  machucar(m, v, 40, 'golpe', 1);
  assert.equal(v.estado, 'morto');
});

test('o nível muda a habilidade, nunca a força, e cada nível é melhor que o anterior', () => {
  const [um] = NIVEIS;
  assert.deepEqual(um, { desvia: 1, folga: 1, atento: false, emenda: 1, aguenta: 1, pesado: 0, contra: 1, cansa: 1, firme: false });
  for (let i = 1; i < NIVEIS.length; i++) {
    const a = NIVEIS[i - 1],
      b = NIVEIS[i];
    for (const k of ['desvia', 'emenda', 'aguenta', 'pesado', 'contra'] as const) assert.ok(b[k] > a[k], `${k} no nível ${i + 1}`);
    for (const k of ['folga', 'cansa'] as const) assert.ok(b[k] < a[k], `${k} no nível ${i + 1}`);
  }
});

test('até a primeira pessoa subir, a rodada é a mesma que seria sem níveis', () => {
  const correr = (s: number, passos = Infinity) => {
    const m = criarMundo(rodadaPadrao('ladeira', s));
    let n = 0;
    while (m.fase !== 'fim' && n < passos && !m.pessoas.some((p) => p.nivel > 1)) {
      m.passo();
      m.drenar();
      n++;
    }
    return { n, marca: `${m.assinatura()} ${m.rng.estado}` };
  };
  const tabela = structuredClone(NIVEIS),
    com = [1, 2, 3].map((s) => correr(s));
  try {
    semHabilidades();
    com.forEach((c, i) => {
      assert.ok(c.n > 600);
      assert.equal(correr(i + 1, c.n).marca, c.marca);
    });
  } finally {
    NIVEIS.forEach((h, i) => Object.assign(h, tabela[i]));
  }
});

test('nível 5 ganha de um comum quase sempre, sofre contra dois e perde de três ou quatro', async () => {
  const [um, dois, tres, quatro] = (await vitorias(5, [1, 2, 3, 4], 60)).map((v) => v.ganhou),
    [igual] = await vitorias(1, [1], 60);
  const contas = `${[um, dois, tres, quatro].map((v) => `${Math.round(v * 100)}%`).join(', ')}; comum contra comum ${Math.round(igual.ganhou * 100)}%`;
  assert.ok(um >= 0.9, contas);
  assert.ok(dois >= 0.15 && dois <= 0.6, contas);
  assert.ok(tres <= 0.2 && quatro <= 0.2, contas);
  assert.ok(igual.ganhou > 0.3 && igual.ganhou < 0.7, contas);
});
