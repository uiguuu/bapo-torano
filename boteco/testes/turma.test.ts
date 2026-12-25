import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { LETRAS, lerNomes, MAX_PESSOAS, Turma } from '../src/jogo/turma.ts';
import { simplificar } from '../src/ui/busca.ts';

const gaveta = () => {
  const g = new Map<string, string>();
  return { g, getItem: (k: string) => g.get(k) ?? null, setItem: (k: string, v: string) => void g.set(k, v) };
};

test('nomes colados viram uma lista limpa, curta e sem repetição', () => {
  assert.deepEqual(lerNomes('  Ana   Maria \r\n\n\tJOÃO\njoao\nJoão\n'), ['Ana Maria', 'JOÃO', 'joao 2', 'João 3']);
  assert.deepEqual(lerNomes('\u202Eevil\u0000\u200B\n\u0007'), ['evil']);
  assert.deepEqual(lerNomes('<img src=x onerror=alert(1)>'), ['<img src=x onerror=alert']);
  assert.equal([...lerNomes('😀'.repeat(60))[0]].length, LETRAS);
  assert.equal(lerNomes(Array.from({ length: 2500 }, (_, i) => `P${i}`).join('\n')).length, MAX_PESSOAS);
});

test('nomes numa linha só, com vírgula, também servem; com uma linha para cada, a vírgula faz parte do nome', () => {
  assert.deepEqual(lerNomes('Ana, Bia ,Caio;Duda,\n'), ['Ana', 'Bia', 'Caio', 'Duda']);
  assert.deepEqual(lerNomes('Silva, Ana\nBia'), ['Silva, Ana', 'Bia']);
});

test('com mais nomes que moradores, cada rodada sorteia quem entra, e a mesma rodada repete o sorteio', () => {
  const t = new Turma(gaveta());
  t.usar(Array.from({ length: 400 }, (_, i) => `P${i}`).join('\n'));
  const nomes = (s: number) => {
      const m = criarMundo(rodadaPadrao('ladeira', s));
      t.nomear(m);
      return m.pessoas.map((p) => p.nome);
    },
    a = nomes(3);
  assert.equal(new Set(a).size, a.length);
  assert.ok(a.every((n) => /^P\d+$/.test(n)));
  assert.deepEqual(nomes(3), a);
  assert.ok(nomes(4).some((n) => !a.includes(n)));
});

test('participantes entram na rodada sem mudar nada dela, e a mesma rodada repete quem é quem', () => {
  const g = gaveta(),
    t = new Turma(g),
    r = rodadaPadrao('ladeira', 7),
    puro = criarMundo(r);
  const comum = puro.pessoas[60].nome;
  t.usar(['Zé da Live', 'Bia', comum].join('\n'));
  const a = criarMundo(r),
    b = criarMundo(r);
  t.nomear(a);
  new Turma(g).nomear(b);
  assert.deepEqual(
    a.pessoas.map((p) => p.nome),
    b.pessoas.map((p) => p.nome)
  );
  assert.equal(new Set(a.pessoas.map((p) => simplificar(p.nome))).size, 120);
  for (const n of ['Zé da Live', 'Bia', comum]) assert.equal(a.pessoas.filter((p) => p.nome === n).length, 1);
  for (let i = 0; i < 3600; i++) {
    a.passo();
    a.drenar();
    puro.passo();
    puro.drenar();
  }
  assert.equal(a.assinatura(), puro.assinatura());
});

test('a soma conta cada rodada uma vez, sobrevive a reabrir e só zera quando pedem', () => {
  const g = gaveta(),
    t = new Turma(g),
    fim = (s: number) => {
      const r = rodadaPadrao('ladeira', s),
        m = criarMundo(r);
      t.nomear(m);
      assert.equal(t.registrar(r, m), false, 'rodada no meio não conta');
      while (m.fase !== 'fim') {
        m.passo();
        m.drenar();
      }
      return { r, m };
    };
  const x = fim(8),
    y = fim(1);
  assert.equal(t.registrar(x.r, x.m), true);
  assert.equal(t.registrar(x.r, x.m), false);
  assert.equal(t.registrar(y.r, y.m), true);
  const u = new Turma(g),
    p = u.placar();
  assert.equal(u.rodadas, 2);
  assert.equal(
    p.reduce((s, l) => s + l.vitorias, 0),
    2
  );
  assert.ok(p.every((l) => l.rodadas <= 2 && l.eliminado <= l.rodadas) && p.some((l) => l.rodadas === 2));
  assert.equal(u.registrar(x.r, x.m), false);
  assert.ok(
    p.every((l) => l.nivel >= 2 && l.nivel <= 5 && l.derrubou > 0),
    'quem derrubou alguém chegou ao menos ao nível 2'
  );
  const melhor = Math.max(...x.m.pessoas.map((q) => q.nivel), ...y.m.pessoas.map((q) => q.nivel));
  assert.equal(Math.max(...p.map((l) => l.nivel)), melhor);
  u.zerar();
  assert.equal(new Turma(g).rodadas, 0);
  assert.deepEqual(new Turma(g).placar(), []);
  for (const lixo of ['x', '{"linhas":5,"contadas":[1]}', '{"linhas":[{"nome":"a","derrubou":"1e9","nivel":"9"}]}', 'null']) {
    g.g.set('bapo.placar-niveis', lixo);
    g.g.set('bapo.nomes', lixo);
    new Turma(g).placar();
  }
});

test('o placar antigo, de pontos, fica de fora: a soma recomeça', () => {
  const g = gaveta();
  g.g.set('bapo.placar', '{"linhas":[{"nome":"Ana","rodadas":3,"vitorias":2,"pontos":90,"eliminado":0}],"contadas":["a","b","c"]}');
  const t = new Turma(g);
  assert.equal(t.rodadas, 0);
  assert.deepEqual(t.placar(), []);
});
