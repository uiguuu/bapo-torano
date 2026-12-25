// A sombra guardada dá exatamente a mesma imagem que a refeita a cada quadro, com a câmera, os carros e a briga andando, e os níveis para computador fraco vão e voltam sem deixar rastro. Uso: node testes/navegador-sombra.mjs
import assert from 'node:assert/strict';
import { abrirBoteco, chegou, LENTO } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';

const { b, pagina, erros, rede } = await abrirBoteco(), ok = (t) => console.log('ok  ', t), QUADROS = 30;
for (const [nome, endereco, outra] of [['ladeira', ladeira(124, 66), ladeira(3, 40, '&demonstracao=incendio')], ['vila', '#mapa=vila&rodada=1&t=20', '#mapa=vila&rodada=3&t=6']]) {
  const p = await pagina(960, 540, endereco); p.setDefaultTimeout(120000 * LENTO); await p.waitForFunction(() => document.getElementById('iniciar').getClientRects().length); await p.click('#iniciar'); await chegou(p);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; const g = window.boteco, P = g.palco, a = document.getElementById('camera-auto'), o = document.createElement('canvas'), k = o.getContext('2d', { willReadFrequently: true }); o.width = 960; o.height = 540;
    if (a.getAttribute('aria-pressed') === 'true') a.click(); P.poucosQuadros = false;
    window.foto = () => { P.desenhar(0); k.drawImage(P.render.domElement, 0, 0); return k.getImageData(0, 0, 960, 540).data; };
    window.comparar = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };
    /** A mesma cena com a sombra toda refeita. */
    window.semGuardar = () => { P.sombra.guardar = false; const f = foto(); P.sombra.guardar = true; return f; };
    window.olhar = (x, z, m) => { P.camera.enquadrar(); if (m) P.camera.focar(x, z, m); P.camera.quadro(30, { x: 0, y: 0 }); };
  });
  const passeio = () => p.evaluate((n) => {
    const g = window.boteco, P = g.palco, erradas = [];
    for (let q = 0; q < n; q++) {
      const t = q / n; olhar(-15 + 30 * t, 5 + 10 * t, q % 10 === 9 ? 0 : 7 + 26 * Math.abs(Math.sin(t * 5))); for (let i = 0; i < 6; i++) { g.partida.passo(); P.atualizar(g.mundo, 1, 1 / 60); }
      foto(); const guardada = foto(), refeita = semGuardar(), d = comparar(guardada, refeita); if (d) erradas.push([q, d]); // a segunda foto já vem da sombra guardada
    }
    return erradas;
  }, QUADROS);
  assert.deepEqual(await passeio(), []); ok(`${nome}: guardada e refeita iguais em ${QUADROS} quadros, com a câmera passeando`);

  // Quem acabou de parar só conta como parado depois de 45 quadros quieto (SOSSEGO, em sombra.ts), e nessa hora a sombra é refeita uma vez.
  const parada = await p.evaluate(() => { const g = window.boteco, P = g.palco; olhar(0, 6, 14); for (let i = 0; i < 46; i++) foto(); const antes = P.sombra.refeitas; for (let i = 0; i < 20; i++) foto(); return P.sombra.refeitas - antes; });
  assert.equal(parada, 0); ok(`${nome}: com tudo parado, a sombra do cenário não é refeita`);

  const niveis = await p.evaluate(() => {
    const P = window.boteco.palco, g = window.boteco; olhar(0, 6, 14); P.atualizar(g.mundo, 1, 0); foto(); const cheio = foto(), r = [];
    for (const n of [1, 2, 3]) { P.aliviar(n); P.atualizar(g.mundo, 1, 0); foto(); foto(); const f = foto(); r.push(comparar(f, semGuardar()), +(comparar(f, cheio) / f.length).toFixed(3)); foto(); }
    P.aliviar(0); P.atualizar(g.mundo, 1, 0); foto(); r.push(comparar(foto(), cheio), P.render.getContext().getError()); return r;
  });
  assert.deepEqual([niveis[0], niveis[1], niveis[2], niveis[4]], [0, 0, 0, 0], `${niveis}`); assert.deepEqual(niveis.slice(6), [0, 0]); assert.ok(niveis[3] > 0, 'a folha menor muda a borda da sombra'); ok(`${nome}: os níveis de alívio vão e voltam, e o visual completo volta idêntico (${niveis})`);

  await p.evaluate((e) => { const g = window.boteco; g.abrir(e); while (g.partida.procurando) g.partida.procurar(); const a = document.getElementById('camera-auto'); if (a.getAttribute('aria-pressed') === 'true') a.click(); }, outra);
  assert.deepEqual(await passeio(), []); ok(`${nome}: rodada nova não herda sombra da anterior`); await p.close();
}
assert.deepEqual(erros, []); assert.deepEqual(rede, []); ok('sem rede e sem erro no console'); await b.close();
