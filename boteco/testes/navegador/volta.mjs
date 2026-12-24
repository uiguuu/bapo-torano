/** Onde o teste de estabilidade começa. */
export const QUARTEIRAO = '#mapa=quarteirao&rodada=1&moradores=120&preparo=0.25&perigos=1&transito=1';
/** Uma volta: quarteirão com briga e revisão, ladeira com demonstração, boteco até o cartaz do resultado, ficha, lousas, pátio, troca de modelo, de estilo e de tamanho da janela. */
export const umaVolta = async (p, n) => { await p.setViewportSize(n % 2 ? { width: 1280, height: 720 } : { width: 1024, height: 700 }); await p.evaluate(async (n) => {
  const clicar = (id) => document.getElementById(id).click();
  const g = window.boteco, quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), abrir = async (h, s) => { g.abrir(h); g.avancar(s); await quadro(); };
  await abrir(`#mapa=quarteirao&rodada=${n}&moradores=120&letalidade=1.5&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=1.8&perigos=1&transito=1`, 50); g.irPara(20); while (g.partida.procurando) await quadro();
  await abrir(`#mapa=ladeira&rodada=${n}&moradores=120&letalidade=1.2&preparo=0.25&contagio=1.6&teimosia=1.6&fragilidade=1.3&perigos=1&transito=1&tiroteio=1&briga=1&espalha=1&demonstracao=${['incendio', 'janela', 'cadeira', 'escada'][n % 4]}`, 40); g.irPara(30); while (g.partida.procurando) await quadro();
  await abrir(`#mapa=boteco&rodada=${n}`, 30); clicar('procurar'); clicar('ver-opcoes'); await quadro(); clicar('ver-opcoes');
  while (g.mundo.fase !== 'fim') g.partida.passo(); g.partida.passo(); await quadro(); if (document.getElementById('resumo').hidden) throw new Error('o resultado não abriu');
  clicar('abrir-completo'); await quadro(); clicar('abrir-completo'); document.querySelector('#podio button').click(); await quadro(); clicar('placar'); await quadro(); clicar('mais-uma'); await quadro();
  await abrir(`#mapa=patio&rodada=${n}&moradores=100`, 5); g.palco.trocarModelo('macio', g.mundo); await quadro(); g.palco.trocarModelo('facetado', g.mundo); for (const e of ['medio', 'fino', null, 'grosso', null]) { g.palco.grossura = e; await quadro(); } await abrir(`#mapa=quarteirao&rodada=1&moradores=120`, 1);
}, n); };
