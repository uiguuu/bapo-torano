// Prova o Catalogo-v2.html final no Edge: como arquivo local e dentro do subdiretório de um site estático. Uso: npm run navegador
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { abrir, quadro } from './abrir.mjs';
const ler = async (n) => JSON.parse(await readFile(new URL(`../${n}.json`, import.meta.url), 'utf8')), MODULOS = await ler('Modulos'), ELEMENTOS = await ler('Elementos');
const pintura = (p) => p.evaluate(() => { const { visor } = window.catalogo, t = document.getElementById('tela'), c = document.createElement('canvas'); c.width = 160; c.height = 90; visor.desenhar(); const x = c.getContext('2d'); x.drawImage(t, 0, 0, 160, 90); const d = x.getImageData(0, 0, 160, 90).data; let soma = 0; const cores = new Set(); for (let i = 0; i < d.length; i += 4) { soma = (soma * 31 + d[i] * 7 + d[i + 1] * 3 + d[i + 2]) >>> 0; cores.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); } return { soma, cores: cores.size }; });
const baixado = async (p, botao) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(botao)]); return { nome: d.suggestedFilename(), dados: JSON.parse(await readFile(await d.path(), 'utf8')) }; };
const limpo = (erros, rede) => { assert.deepEqual(erros, []); assert.deepEqual(rede, []); };

const provas = {
  async 'duplo clique: todos os lugares e peças desenham, sem erro e sem rede'() {
    const { b, p, erros, rede } = await abrir(); try {
      const vistos = new Set();
      for (const [aba, arq] of [['#aba-lugares', MODULOS], ['#aba-pecas', ELEMENTOS]]) { await p.click(aba); assert.equal(await p.locator('#cartoes button').count(), arq.modulos.length); for (const m of arq.modulos) { await p.click(`#cartoes [data-id="${m.id}"]`); assert.equal(await p.textContent('#nome'), m.nome); const f = await pintura(p); assert.ok(f.cores > 8, `${m.id}: tela vazia (${f.cores} cores)`); vistos.add(f.soma); } }
      assert.equal(vistos.size, MODULOS.modulos.length + ELEMENTOS.modulos.length, 'dois módulos com a mesma imagem'); limpo(erros, rede);
    } finally { await b.close(); }
  },
  async 'filtro e exportação por categoria'() {
    const { b, p, erros, rede } = await abrir({ endereco: '#padaria' }); try {
      for (const [aba, arq, base] of [['#aba-lugares', MODULOS, 'Modulos'], ['#aba-pecas', ELEMENTOS, 'Elementos']]) {
        await p.click(aba); const cats = [...new Set(arq.modulos.map((m) => m.categoria))]; assert.equal(await p.locator('#categoria option').count(), cats.length + 1); const juntos = [];
        for (const q of cats) {
          const alvo = arq.modulos.filter((m) => m.categoria === q); await p.selectOption('#categoria', q); assert.deepEqual(await p.locator('#cartoes button').evaluateAll((l) => l.map((x) => x.dataset.id)), alvo.map((m) => m.id)); assert.ok(alvo.some((m) => m.id === juntos.at(-1)?.id) === false);
          const { nome, dados } = await baixado(p, '#exportar-categoria'); assert.match(nome, new RegExp(`^${base}-[a-z0-9-]+\\.json$`)); assert.deepEqual(dados, { formato: 'bapo-modulos-1', modulos: alvo }); juntos.push(...alvo);
          const um = await baixado(p, '#exportar-um'); assert.equal(um.dados.modulos.length, 1); assert.equal(um.dados.modulos[0].categoria, q);
        }
        assert.equal(juntos.length, arq.modulos.length); const tudo = await baixado(p, '#exportar-todos'); assert.deepEqual(tudo.dados, arq, 'o filtro não pode encolher a exportação completa'); await p.selectOption('#categoria', ''); assert.equal(await p.locator('#cartoes button').count(), arq.modulos.length);
      }
      await p.click('#aba-lugares'); await p.selectOption('#categoria', 'Lazer'); await p.evaluate(() => { location.hash = '#hospital'; }); await p.waitForFunction(() => document.getElementById('nome').textContent === 'Hospital'); assert.equal(await p.inputValue('#categoria'), ''); limpo(erros, rede);
    } finally { await b.close(); }
  },
  async 'câmera, camadas e clique'() {
    const { b, p, erros, rede } = await abrir({ endereco: '#bar-sinuca' }); try {
      assert.equal(await p.textContent('#nome'), 'Bar com sinuca'); let antes = await pintura(p);
      const mudou = async (oque, faz, espera = 0) => { await faz(); if (espera) await p.waitForTimeout(espera); await quadro(p); const d = await pintura(p); assert.notEqual(d.soma, antes.soma, `${oque}: a imagem não mudou`); antes = d; };
      for (const c of ['pontos', 'colisores', 'livre', 'grade', 'opaco']) { await mudou(`ligar ${c}`, () => p.check(`#camada-${c}`)); await mudou(`desligar ${c}`, () => p.uncheck(`#camada-${c}`)); }
      await mudou('moradores', () => p.uncheck('#camada-moradores'));
      for (const id of ['girar-d', 'girar-d', 'girar-e', 'jogo', 'cima', 'jogo']) await p.click(`#${id}`).then(() => p.waitForTimeout(900)); antes = await pintura(p);
      await mudou('girar', () => p.click('#girar-d'), 900); await mudou('aproximar', () => p.click('#mais')); await mudou('afastar', () => p.click('#menos'), 100);
      await mudou('arrastar', async () => { await p.mouse.move(780, 450); await p.mouse.down(); await p.mouse.move(900, 480, { steps: 5 }); await p.mouse.up(); }); await mudou('roda', async () => { await p.mouse.wheel(0, -400); await p.waitForTimeout(150); });
      await p.click('#jogo'); await p.waitForTimeout(900); await p.mouse.click(1000, 445); assert.match(await p.textContent('#dica'), /× .* m \(largura/);
      await p.click('#cartoes [data-id="padaria"]'); await p.click('#usos button'); assert.ok(await p.isChecked('#camada-pontos')); limpo(erros, rede);
    } finally { await b.close(); }
  },
  async 'exportar um, todos e só o obrigatório'() {
    const { b, p, erros, rede } = await abrir({ endereco: '#posto' }); try {
      const um = await baixado(p, '#exportar-um'), todos = await baixado(p, '#exportar-todos'); assert.equal(um.nome, 'posto.json'); assert.deepEqual(um.dados, { formato: 'bapo-modulos-1', modulos: [MODULOS.modulos.find((m) => m.id === 'posto')] }); assert.equal(todos.nome, 'Modulos.json'); assert.deepEqual(todos.dados, MODULOS);
      await p.check('#minimo'); const seco = await baixado(p, '#exportar-todos'); assert.equal(seco.dados.modulos.length, MODULOS.modulos.length);
      for (const m of seco.dados.modulos) { assert.deepEqual(Object.keys(m), ['id', 'nome', 'largura', 'profundidade', 'pecas', 'portas', 'pontos']); assert.deepEqual(Object.keys(m.pecas[0]), ['tipo', 'x', 'y', 'z', 'largura', 'altura', 'profundidade', 'cor', 'solido']); assert.deepEqual(Object.keys(m.portas[0]), ['x', 'z', 'largura']); assert.deepEqual(Object.keys(m.pontos[0]), ['x', 'z', 'uso']); }
      await p.uncheck('#minimo'); await p.click('#aba-pecas'); const pecas = await baixado(p, '#exportar-todos'); assert.equal(pecas.nome, 'Elementos.json'); assert.deepEqual(pecas.dados, ELEMENTOS); limpo(erros, rede);
    } finally { await b.close(); }
  },
  async 'celular de 390 px: nada vaza e o painel abre'() {
    const { b, p, erros, rede } = await abrir({ largura: 390, altura: 844, toque: true }); try {
      const sobra = () => p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...['lista', 'painel', 'barra'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return Math.max(-r.left, r.right - innerWidth, r.bottom - innerHeight, 0); })]);
      assert.ok((await sobra()).every((v) => v <= 1), `vaza ${await sobra()}`); const vao = await p.evaluate(() => document.getElementById('lista').getBoundingClientRect().top - document.getElementById('barra').getBoundingClientRect().bottom); assert.ok(vao >= 0 && vao < 30, `barra e lista: ${vao} px`); await p.tap('#aba-pecas'); await p.selectOption('#categoria', 'Bichos'); assert.equal(await p.textContent('#nome'), 'Cachorro'); await p.tap('#aba-lugares'); await p.tap('#recolher'); assert.ok(await p.isVisible('#camada-pontos')); assert.ok((await sobra()).every((v) => v <= 1), `aberto, vaza ${await sobra()}`); assert.ok((await pintura(p)).cores > 8); limpo(erros, rede);
    } finally { await b.close(); }
  },
  async 'subdiretório de site estático: um arquivo só'() {
    const pedidos = [], s = createServer(async (q, r) => { pedidos.push(q.url); if (q.url !== '/jogos/bapo/biblioteca/Catalogo-v2.html') { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile(new URL('../Catalogo-v2.html', import.meta.url))); }); await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
    const { b, p, erros } = await abrir({ arquivo: `http://127.0.0.1:${s.address().port}/jogos/bapo/biblioteca/Catalogo-v2.html`, endereco: '#oficina' }); try { assert.equal(await p.textContent('#nome'), 'Oficina mecânica'); await p.click('#aba-pecas'); assert.ok((await pintura(p)).cores > 8); assert.deepEqual(pedidos, ['/jogos/bapo/biblioteca/Catalogo-v2.html']); assert.deepEqual(erros, []); } finally { await b.close(); s.close(); }
  },
};
const saida = await Promise.all(Object.entries(provas).map(async ([nome, f]) => { try { await f(); console.log(`✔ ${nome}`); return true; } catch (e) { console.log(`✖ ${nome}\n  ${String(e.message).slice(0, 700)}`); return false; } }));
process.exit(saida.every(Boolean) ? 0 : 1);
