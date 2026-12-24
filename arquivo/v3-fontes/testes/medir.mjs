// Bateria de desempenho em etapas. Nunca rode duas ao mesmo tempo: uma atrapalha a outra.
// Uso: node testes/medir.mjs [navegador | node | relatorio]. Sem etapa, faz as três em sequência.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { PLANO } from '../src/medicao/plano.ts';
import { escreverRelatorio } from '../src/medicao/relatorio.ts';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../medicoes/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const gravar = (nome, dados) => writeFileSync(`${pasta}${nome}.json`, JSON.stringify(dados, null, 2)), ler = (nome) => JSON.parse(readFileSync(`${pasta}${nome}.json`, 'utf8'));

const etapas = {
  async navegador() {
    const { b, pagina, erros } = await abrirBoteco(), p = await pagina(1280, 720, '#rodada=8'), t0 = Date.now();
    await p.exposeFunction('avisarNode', (t) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${t}`));
    await p.evaluate(() => new MutationObserver(() => { const t = document.querySelector('#medidas .andamento')?.textContent; if (t && t !== window.ultimo) { window.ultimo = t; window.avisarNode(t); } }).observe(document.getElementById('medidas'), { childList: true, subtree: true, characterData: true }));
    gravar('navegador', await p.evaluate((plano) => window.boteco.medir(plano), PLANO));
    await b.close(); assert.deepEqual(erros, []);
  },
  node() {
    const medir = fileURLToPath(new URL('./medir-sim.ts', import.meta.url));
    gravar('node', { maquina: { processador: os.cpus()[0].model.trim(), memoriaGB: Math.round(os.totalmem() / 2 ** 30), sistema: `${os.version()} (${os.release()})`, node: process.version }, linhas: [PLANO.semente, 3, 21].flatMap((s) => JSON.parse(execFileSync(process.execPath, ['--expose-gc', medir, String(s)], { encoding: 'utf8' }))) });
  },
  relatorio() {
    const navegador = ler('navegador'), { maquina, linhas } = ler('node');
    for (const [i, l] of navegador.linhas.entries()) assert.equal(l.simulacao.assinatura, linhas[i].medida.assinatura, 'navegador e Node simularam rodadas diferentes');
    const texto = escreverRelatorio(navegador, linhas, maquina); writeFileSync(`${pasta}RESULTADOS.md`, texto);
    console.log('Navegador e Node chegaram às mesmas rodadas.\n', texto.split('## Como foi medido')[0]);
  },
};
for (const e of process.argv[2] ? [process.argv[2]] : Object.keys(etapas)) { await etapas[e](); console.log(`etapa ${e} pronta`); }
