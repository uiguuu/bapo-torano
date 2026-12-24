// Mede quanto a câmera se mexe, em pixels por quadro, no meio de uma briga lotada em velocidade normal. Compara a v6 com a v7 e com o balanço no zero.
// O valor é o deslocamento, entre dois quadros seguidos, de um ponto fixo do chão, menos a tendência suave de quem acompanha a cena. Grava medicoes/v7/camera.json. Uso: node testes/medir-camera.mjs [semente] [t] [segundos]
import { writeFileSync } from 'node:fs';
import { ladeira } from './navegador/endereco.mjs';
import { chromium } from 'playwright-core';
import { NAVEGADOR } from './navegador/abrir.mjs';
const [semente = '7', t = '45', dura = '12'] = process.argv.slice(2), b = await chromium.launch(NAVEGADOR), url = (v) => new URL(`../../arquivo/versoes-antigas/Ladeira-${v}.html`, import.meta.url).href;
async function medir([nome, versao, modo, metros, estilo, impulso]) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); await p.goto(url(versao) + ladeira(semente, t)); await p.waitForFunction(() => window.boteco); await p.click('#iniciar'); await p.waitForFunction(() => !window.boteco.partida.procurando && window.boteco.mundo.t > 1, null, { timeout: 90000 });
  const r = await p.evaluate(async ([modo, metros, estilo, impulso, dura]) => {
    const g = window.boteco, cam = g.palco.camera, s = document.getElementById('estilo'); s.value = estilo; s.dispatchEvent(new Event('change'));
    if (impulso !== null) { const i = document.getElementById('visual-impulso'); i.value = impulso; i.dispatchEvent(new Event('input')); }
    const brigando = () => g.mundo.pessoas.filter((p) => ['golpeando', 'preparando', 'perseguindo', 'rondando'].includes(p.estado)), q = brigando(); let melhor = q[0], n = 0; for (const a of q) { const k = q.filter((o) => Math.hypot(o.x - a.x, o.z - a.z) < 4).length; if (k > n) { n = k; melhor = a; } }
    if (modo === 'auto') document.getElementById('camera-auto').click(); else cam.focar(melhor.x, melhor.z, metros);
    await new Promise((ok) => setTimeout(ok, 1500));
    const v = cam.cam.position.clone(), xs = [], ys = [], fim = g.mundo.t + dura; let golpes = g.mundo.contagem.golpes;
    await new Promise((ok) => { const f = () => { v.set(0, 0, 8).project(cam.cam); xs.push(v.x * 640); ys.push(v.y * 360); if (g.mundo.t < fim && g.mundo.fase !== 'fim') requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    // Trepidação é a mudança de velocidade de um quadro para o outro: quem desliza suave dá perto de zero.
    const passos = [], treme = []; for (let i = 2; i < xs.length; i++) { passos.push(Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1])); treme.push(Math.hypot(xs[i] - 2 * xs[i - 1] + xs[i - 2], ys[i] - 2 * ys[i - 1] + ys[i - 2])); }
    const o = [...treme].sort((a, b) => a - b), arred = (x) => Math.round(x * 100) / 100;
    return { quadros: xs.length, gente: n, golpes: g.mundo.contagem.golpes - golpes, trepidacaoMedia: arred(treme.reduce((a, b) => a + b, 0) / treme.length), trepidacaoP95: arred(o[Math.floor(o.length * 0.95)]), maiorSalto: arred(Math.max(...treme)), quadrosTremendo: `${Math.round((100 * treme.filter((x) => x > 0.5).length) / treme.length)}%` };
  }, [modo, metros, estilo, impulso, +dura]);
  await c.close(); return { nome, ...r };
}
const CASOS = [['v6 parada, perto', 'v6', 'livre', 6, 'medio', null], ['v7 parada, perto', 'v7', 'livre', 6, 'medio', null], ['v6 parada, bem perto', 'v6', 'livre', 3.5, 'original', null], ['v7 parada, bem perto', 'v7', 'livre', 3.5, 'original', null], ['v6 automática', 'v6', 'auto', 0, 'medio', null], ['v7 automática', 'v7', 'auto', 0, 'medio', null], ['v7 automática, balanço 0', 'v7', 'auto', 0, 'original', '0'], ['v7 parada, balanço 0', 'v7', 'livre', 6, 'original', '0']];
const l = []; for (let i = 0; i < CASOS.length; i += 2) l.push(...await Promise.all(CASOS.slice(i, i + 2).map(medir)));
console.table(l); writeFileSync(new URL('../medicoes/v7/camera.json', import.meta.url), JSON.stringify({ semente, t, dura, casos: l }, null, 1)); await b.close();
