// Fotografa instantes de uma rodada. Uso: node testes/foto.mjs semente t1 t2 ... [--diag] [--ajudas] [--painel] [--zoom=x,z,fator] [--quem=id] [--nome=prefixo] [--pasta=capturas]
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';
const args = process.argv.slice(2), tem = (n) => args.includes(`--${n}`), valor = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const [sem, ...ts] = args.filter((a) => !a.startsWith('--')).map(Number), zoom = valor('zoom')?.split(',').map(Number), quem = valor('quem'), nome = valor('nome') ?? `r${sem}`;
const pasta = fileURLToPath(new URL(`../${valor('pasta') ?? 'resultados'}/`, import.meta.url));
const { b, pagina, erros } = await abrirBoteco(), p = await pagina(1600, 900, `#rodada=${sem}`);
if (!ts.length) { await p.waitForTimeout(900); await p.screenshot({ path: `${pasta}abertura.png` }); }
await p.click('#iniciar');
if (tem('diag')) await p.click('#diagnostico');
if (tem('ajudas')) await p.keyboard.press('v');
if (tem('painel')) await p.click('#ajustes');
for (const t of ts) {
  await p.evaluate(([t, z, q]) => {
    const g = window.boteco, c = g.palco.camera; g.partida.pausada = false;
    while (g.mundo.t < t - 0.02) g.avancar(1 / 60);
    g.partida.pausada = true;
    const alvo = q != null ? g.mundo.pessoas[q] : z && { x: z[0], z: z[1] };
    if (alvo) { c.enquadrar(); c.seguir(alvo.x, alvo.z); c.aproximar((z?.[2] ?? 4) / 2); }
  }, [t, zoom, quem]);
  await p.waitForTimeout(700); await p.screenshot({ path: `${pasta}${nome}-${t}.png` });
}
await b.close(); if (erros.length) console.log(erros);
