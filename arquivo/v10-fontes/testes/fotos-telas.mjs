// Fotografa cada tela do jogo de verdade em resultados/v10. Uso: node testes/fotos-telas.mjs [1920x1080 1280x720 390x844 844x390 ...]
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';
import { ladeira } from './navegador/endereco.mjs';
const pasta = process.env.PASTA ?? fileURLToPath(new URL('../resultados/v10/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco();
/** Uma lista de chat como as de verdade, para ver as letras com número, sublinhado e figurinha. Só existe aqui, nas fotos. */
export const CHAT = ['Pão de Queijo', 'tia_do_gás', 'Capivara', 'zé bolado', 'xX_Matador_Xx', 'ana.clara99', 'joão_2008', 'bolinha🔥', 'o_brabo', 'MariaFumaça', 'KKKKKKKK', 'gustavinho7', 'luna 🌙', 'pastel_de_vento', 'Seu Barriga', 'tico', 'teco'];
const ateOFim = (p) => p.evaluate(async () => { const g = window.boteco; while (g.mundo.fase !== 'fim') { for (let i = 0; i < 20; i++) g.avancar(1 / 60); await new Promise(requestAnimationFrame); } });
const lado = async (medida) => {
  const [l, a] = medida.split('x').map(Number), p = await pagina(l, a, ladeira(136)), foto = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: `${pasta}/${n}-${medida}.png` }); };
  const mexer = async () => { await p.mouse.move(l / 2, a / 3); await p.mouse.move(l / 2 + 9, a / 3 + 5); };
  await foto('1-inicio'); await p.fill('#nomes', CHAT.join('\n')); await p.evaluate(() => { document.activeElement.blur(); document.getElementById('nomes').scrollTop = 0; }); await foto('2-inicio-com-nomes');
  await p.click('#iniciar'); await p.evaluate(() => window.boteco.avancar(38)); await mexer(); await foto('3-rodada');
  await p.click('#pausar'); await p.click('#procurar'); await p.fill('#nome', 'a'); await foto('4-achar'); await p.locator('#achados button').first().click(); await foto('5-morador');
  await p.click('#ver-opcoes'); await foto('6-opcoes'); await p.keyboard.press('Escape'); await p.click('#camera-auto'); await p.click('#pausar'); await ateOFim(p); await foto('7-resultado');
  if (await p.evaluate(() => { const m = document.getElementById('mural'); return m.scrollHeight > m.clientHeight + 2; })) { await p.evaluate(() => { document.getElementById('mural').scrollTop = 9999; }); await foto('7-resultado-embaixo'); }
  await p.click('#abrir-completo'); await foto('8-resultado-completo'); await p.click('#abrir-completo'); await p.click('#ver-bairro'); await mexer(); await foto('9-bairro-depois'); await p.close();
};
const medidas = process.argv.slice(2); await Promise.all((medidas.length ? medidas : ['1920x1080', '1280x720', '390x844', '844x390']).map((m) => lado(m).catch((e) => { console.log('FALHA', m, e.message.slice(0, 500)); process.exitCode = 1; })));
if (erros.length) console.log([...new Set(erros)]); await b.close();
