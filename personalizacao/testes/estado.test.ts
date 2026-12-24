import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Estado } from '../src/estado.ts';
import { CONJUNTOS } from '../src/visual/conjuntos.ts';
import { iguais, LIMITES, original } from '../src/visual/formato.ts';
import { dado, sortear } from '../src/visual/sorteio.ts';

const guardado = new Map<string, string>(); let cheio = false;
Object.assign(globalThis, { localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { if (cheio) throw new Error('sem espaço'); guardado.set(k, v); }, removeItem: (k: string) => guardado.delete(k) } });
const { Favoritos, lembrar, ultimo } = await import('../src/visual/guarda.ts');

test('começa no Bapinho original, sem nenhuma peça', () => assert.deepEqual(new Estado().visual, { nome: '', pecas: {} }));
test('vestir, tirar, desfazer, refazer e restaurar', () => {
  const e = new Estado(); let avisos = 0; e.ouvir(() => avisos++); e.vestir('chapeu.bone'); e.vestir('roupa.regata'); e.tirar('chapeu'); assert.deepEqual(Object.keys(e.visual.pecas), ['roupa']); assert.equal(avisos, 3);
  e.desfazer(); assert.ok(e.visual.pecas.chapeu); e.refazer(); assert.ok(!e.visual.pecas.chapeu); e.batizar('Zé'); e.restaurar(); assert.deepEqual(e.visual, original()); e.desfazer(); assert.equal(e.visual.nome, 'Zé'); assert.ok(e.visual.pecas.roupa);
  e.vestir('extra.boia'); assert.equal(e.podeRefazer, false); while (e.podeDesfazer) e.desfazer(); assert.deepEqual(e.visual, original());
});
test('roupa inteira e calça se tiram uma à outra', () => { const e = new Estado(); e.vestir('calca.jeans'); e.vestir('roupa.vestido'); assert.ok(!e.visual.pecas.calca); e.vestir('calca.jeans'); assert.ok(!e.visual.pecas.roupa); });
test('arrastar no seletor de cor vira um passo só no desfazer', () => { const e = new Estado(); e.vestir('chapeu.bone'); const antes = e.visual.pecas.chapeu!.cores[0]; for (const c of ['#111111', '#222222', '#333333']) e.colorir('chapeu', 0, c); e.desfazer(); assert.equal(e.visual.pecas.chapeu!.cores[0], antes); e.refazer(); assert.equal(e.visual.pecas.chapeu!.cores[0], '#333333'); e.coresDeFabrica('chapeu'); assert.equal(e.visual.pecas.chapeu!.cores[0], antes); });
test('mexer no estado nunca muda os conjuntos prontos', () => { const antes = JSON.stringify(CONJUNTOS), e = new Estado(CONJUNTOS[0]); e.trocar(CONJUNTOS[1]); e.colorir('roupa', 0, '#123456'); e.tirar('sapato'); e.batizar('outro'); assert.equal(JSON.stringify(CONJUNTOS), antes); });
test('favoritos ficam guardados, não repetem e respeitam o limite', () => {
  const f = new Favoritos(), r = dado(2); f.guardar(CONJUNTOS[0]); f.guardar({ ...CONJUNTOS[0], nome: 'De novo' }); assert.equal(f.lista.length, 1); assert.equal(new Favoritos().lista[0].nome, 'De novo');
  while (!f.cheio) f.guardar(sortear(r)); f.guardar(sortear(r)); assert.equal(f.lista.length, LIMITES.colecao); assert.equal(new Favoritos().lista.length, LIMITES.colecao);
  const antes = [...f.lista]; f.tirar(f.lista[3]); assert.equal(new Favoritos().lista.length, LIMITES.colecao - 1); f.repor(antes); assert.equal(new Favoritos().lista.length, LIMITES.colecao);
});
test('guardado estragado ou navegador sem espaço não derruba nada', () => {
  guardado.set('bapo.guarda-roupa.favoritos', '{"lixo":'); guardado.set('bapo.guarda-roupa.ultimo', '[]'); assert.deepEqual(new Favoritos().lista, []); assert.equal(ultimo(), undefined);
  cheio = true; const f = new Favoritos(); f.guardar(CONJUNTOS[2]); assert.equal(f.gravou, false); assert.equal(f.lista.length, 1); lembrar(CONJUNTOS[2]); cheio = false; lembrar(CONJUNTOS[2]); assert.ok(iguais(ultimo()!, CONJUNTOS[2]));
});
