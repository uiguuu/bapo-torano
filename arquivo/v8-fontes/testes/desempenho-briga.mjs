// Quadros de verdade no auge de uma briga, em 1920x1080, com a câmera automática. Rode sozinho. Uso: [HTML=arquivo/versoes-antigas/Ladeira.html] node testes/desempenho-briga.mjs [semente] [início s] [duração s] [briga 0|1] [motoristas 0|1]
import assert from 'node:assert/strict';
import { abrirBoteco } from './navegador/abrir.mjs';
const [s = '124', ini = '66', dur = '15', briga = '1', motoristas = '1'] = process.argv.slice(2), { b, pagina, erros } = await abrirBoteco();
const p = await pagina(1920, 1080, `#mapa=ladeira&rodada=${s}&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1${briga === '1' ? '&briga=1&espalha=1' : ''}${motoristas === '1' ? '&motoristas=1' : ''}&t=${ini}`);
await p.click('#iniciar'); await p.waitForFunction(() => !window.boteco.partida.procurando, null, { timeout: 90000 }); await p.keyboard.press('c'); await p.keyboard.press('h');
for (const estilo of ['medio', 'original']) {
  const r = await p.evaluate(async ({ estilo, dur }) => {
    const g = window.boteco, sel = document.getElementById('estilo'); sel.value = estilo; sel.dispatchEvent(new Event('change')); const t0 = g.mundo.t, v = []; let antes = 0;
    await new Promise((ok) => { const q = (t) => { if (antes) v.push(t - antes); antes = t; if (g.mundo.t - t0 >= dur || v.length > dur * 200) ok(); else requestAnimationFrame(q); }; requestAnimationFrame(q); });
    v.splice(0, 20); const o = [...v].sort((a, b) => a - b), n = (k) => +o[Math.min(o.length - 1, Math.floor(o.length * k))].toFixed(1); return { quadros: v.length, fps: +(1000 / (v.reduce((a, b) => a + b, 0) / v.length)).toFixed(1), mediana: n(0.5), p95: n(0.95), p99: n(0.99), pior: n(1), acimaDe25ms: v.filter((x) => x > 25).length, de: +t0.toFixed(0), ate: +g.mundo.t.toFixed(0) };
  }, { estilo, dur: +dur }); console.log(process.env.HTML ?? 'Ladeira-v8.html', briga === '1' ? 'briga v6' : 'briga v5', motoristas === '1' ? 'com motoristas' : 'sem motoristas', estilo, JSON.stringify(r));
}
assert.deepEqual(erros, []); await b.close();
