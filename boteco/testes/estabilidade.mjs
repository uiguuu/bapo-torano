// Troca de rodada, de lugar, de estilo e de janela muitas vezes no HTML final e confere se nada acumula na placa, no JavaScript nem na página.
// Uso: node testes/estabilidade.mjs [voltas] [páginas ao mesmo tempo]. A prova longa é 30 3.
//
// Sobre os programas da placa: o three compila cada variação de material na primeira vez que ela aparece na tela, e algumas são raras (casca de carro queimado,
// copa que fica transparente, peça que só cai em certas rodadas, cada uma também no estilo original, que só os testes usam). Por isso a conta sobe um pouco em voltas tardias.
// Isso não é vazamento: a lista de variações é finita. Vazamento seria o mesmo programa nascer duas vezes, ou a conta passar do TETO, e é isso que o teste cobra.
import assert from 'node:assert/strict';
import { abrirBoteco } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';
import { umaVolta } from './navegador/volta.mjs';

/** Em 20 voltas pela ladeira e pela vila a conta para em 54 e passa por 57. A versão de antes da limpeza dá os mesmos 54 nesta volta. A folga é para uma ou outra variação rara. */
const TETO = 60, AQUECER = 2;
/** Canvas na página com os cinco do cartaz pintados. Rodada com menos gente pontuando tem menos. */
const TELAS = 16;
const voltas = Number(process.argv[2] ?? 8), paginas = Number(process.argv[3] ?? 2), { b, pagina, erros, rede } = await abrirBoteco();
async function maratona(k) {
  const p = await pagina(1280, 720, ladeira(1)); await p.click('#iniciar'); const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable'); const conhecidos = new Set(), historia = [];
  const medir = async () => {
    await p.waitForTimeout(150); await cdp.send('HeapProfiler.collectGarbage'); const { usedSize } = await cdp.send('Runtime.getHeapUsage'), { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
    const g = await p.evaluate(() => { const i = window.boteco.palco.render.info; return { geometrias: i.memory.geometries, texturas: i.memory.textures, chaves: i.programs.map((x) => x.cacheKey), telas: document.querySelectorAll('canvas').length }; });
    const repetidos = g.chaves.length - new Set(g.chaves).size; g.chaves.forEach((c) => conhecidos.add(c)); historia.push(g.chaves.length); assert.equal(repetidos, 0, `página ${k}: o mesmo programa vive duas vezes`); assert.ok(g.chaves.length <= TETO, `página ${k}: ${g.chaves.length} programas, mais que ${TETO}`);
    return { geometrias: g.geometrias, texturas: g.texturas, programas: g.chaves.length, telas: g.telas, nos: nodes, ouvintes: jsEventListeners, mb: +(usedSize / 2 ** 20).toFixed(1) };
  };
  const n0 = 1 + k * 1000; for (let i = 0; i < AQUECER; i++) await umaVolta(p, n0 + i); const antes = await medir(); let depois = antes; for (let i = 0; i < voltas; i++) { await umaVolta(p, n0 + AQUECER + i); depois = await medir(); }
  console.log(`página ${k}, depois de aquecer:`, JSON.stringify(antes)); console.log(`página ${k}, ${voltas} voltas depois:`, JSON.stringify(depois)); console.log(`página ${k}, programas a cada volta: ${historia.join(' ')} (${conhecidos.size} diferentes)`);
  assert.ok(depois.geometrias <= antes.geometrias + 2 && depois.texturas <= antes.texturas + 1, 'a placa acumulou recursos'); assert.ok(depois.telas <= TELAS, `sobrou canvas na página: ${depois.telas}`); assert.ok(depois.nos < antes.nos + 1500 && depois.ouvintes < antes.ouvintes + 400, 'a página acumulou elementos'); assert.ok(depois.mb < antes.mb + 12, `memória cresceu ${(depois.mb - antes.mb).toFixed(1)} MB`);
  await p.close();
}
await Promise.all(Array.from({ length: paginas }, (_, k) => maratona(k)));
assert.deepEqual(erros, []); assert.deepEqual(rede, []); console.log('ok   nada acumulou'); await b.close();
