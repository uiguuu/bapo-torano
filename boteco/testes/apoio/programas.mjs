// Diz quais programas da placa nascem em cada volta do teste de estabilidade, e de que material. Uso: node testes/apoio/programas.mjs [voltas] [primeira]
import { abrirBoteco } from '../navegador/abrir.mjs';
import { ladeira } from '../navegador/endereco.mjs';
import { umaVolta } from '../navegador/volta.mjs';
const voltas = Number(process.argv[2] ?? 6), primeira = Number(process.argv[3] ?? 1), { b, pagina } = await abrirBoteco(), p = await pagina(1280, 720, ladeira(1)); await p.click('#iniciar');
const lista = () => p.evaluate(() => window.boteco.palco.render.info.programs.map((x) => [x.id, x.name, x.usedTimes, x.cacheKey]));
let antes = new Map();
for (let i = 0; i < voltas; i++) {
  await umaVolta(p, primeira + i); const l = await lista(), agora = new Map(l.map((x) => [x[3], x]));
  const novos = [...agora].filter(([k]) => !antes.has(k)), sairam = [...antes].filter(([k]) => !agora.has(k));
  console.log(`volta ${primeira + i}: ${l.length} programas`, i ? `+${novos.map(([k, x]) => `${x[1]}#${x[0]}(${x[2]}x) ${k.slice(-160)}`).join(' | ')} -${sairam.map(([, x]) => `${x[1]}#${x[0]}`).join(' ')}` : ''); antes = agora;
}
await b.close();
