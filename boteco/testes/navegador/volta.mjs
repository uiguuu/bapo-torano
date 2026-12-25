import { ladeira } from './endereco.mjs';

/** Uma volta: ladeira com briga e revisão, demonstração, vila, rodada até o cartaz do resultado, ficha, lousas, troca de modelo, de estilo e de tamanho da janela. */
export const umaVolta = async (p, n) => {
  await p.setViewportSize(n % 2 ? { width: 1280, height: 720 } : { width: 1024, height: 700 });
  await p.evaluate(async ([n, comum, ensaio, curta]) => {
    const clicar = (id) => document.getElementById(id).click();
    const g = window.boteco, quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), abrir = async (h, s) => { g.abrir(h); g.avancar(s); await quadro(); };
    await abrir(comum, 50); g.irPara(20); while (g.partida.procurando) await quadro();
    await abrir(ensaio, 40); g.irPara(30); while (g.partida.procurando) await quadro();
    await abrir(`#mapa=vila&rodada=${n}&moradores=300`, 6);
    await abrir(curta, 30); clicar('procurar'); clicar('ver-opcoes'); await quadro(); clicar('ver-opcoes');
    while (g.mundo.fase !== 'fim') g.partida.passo(); g.partida.passo(); await quadro(); if (document.getElementById('resumo').hidden) throw new Error('o resultado não abriu');
    clicar('abrir-completo'); await quadro(); clicar('abrir-completo'); document.querySelector('#podio button').click(); await quadro(); clicar('placar'); await quadro(); clicar('mais-uma'); await quadro();
    g.palco.trocarModelo('macio', g.mundo); await quadro(); g.palco.trocarModelo('facetado', g.mundo);
    for (const e of ['medio', 'fino', null, 'grosso', null]) { g.palco.grossura = e; await quadro(); }
    await abrir(comum, 1);
  }, [n, ladeira(n), ladeira(n, 0, `&demonstracao=${['incendio', 'janela', 'cadeira', 'escada'][n % 4]}`), `#mapa=ladeira&rodada=${n}&moradores=40&preparo=0.25`]);
};
