// Fotografa o fim da rodada nos casos difíceis: nomes compridos, figurinha, empate, ninguém vivo, ninguém brigou, pouca gente. Uso: node testes/fotos-extremos.mjs [1280x720 390x844]
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';
import { lerNomes } from '../src/jogo/turma.ts';
import { BAGUNCA } from '../src/sim/parametros.ts';
import { ladeira } from './navegador/endereco.mjs';
const pasta = process.env.PASTA ?? fileURLToPath(new URL('../resultados/v10/extremos/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco();
/** Monta o fim à mão, em cima de uma rodada de verdade: quem vive, quantos pontos e com que nome. */
const CASOS = {
  compridos: { nomes: ['O_Destruidor_De_Mesas_2008_Oficial', 'MARIA APARECIDA DOS SANTOS DE OLIVEIRA', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', 'joãozinho_do_pastel_de_vento99', 'Pneumoultramicroscopicossilicovulcanoconiose'], pontos: [120, 99, 88, 77, 66] },
  figurinha: { nomes: ['🔥Capivara🔥', 'luna 🌙', '👨‍👩‍👧 família', 'さくら桜', 'ok'], pontos: [41, 38, 35, 31, 30] },
  curtos: { nomes: ['Zé', 'B', 'x_1', 'ana', 'KK'], pontos: [7, 5, 3, 2, 1] },
  'empate-2': { nomes: ['tia_do_gás', 'Pão de Queijo', 'Capivara'], pontos: [30, 30, 12] },
  'empate-3': { nomes: ['xX_Matador_Xx', 'Pão de Queijo', 'Capivara', 'tico'], pontos: [30, 30, 30, 12] },
  'so-um': { nomes: ['Capivara'], pontos: [1] }, 'sem-briga': { nomes: [], pontos: [] }, ninguem: { nomes: [], pontos: [], mortos: true },
};
const lado = async (medida) => {
  const [l, a] = medida.split('x').map(Number), p = await pagina(l, a, ladeira(136)); await p.click('#iniciar'); await p.evaluate(() => { window.boteco.partida.pausada = true; });
  for (const [caso, c] of Object.entries(CASOS)) {
    await p.evaluate(({ nomes, pontos, mortos, porPonto }) => { const { mundo: m } = window.boteco; m.mortes.length = 0;
      m.pessoas.forEach((q, i) => { if (nomes[i]) q.nome = nomes[i]; const { feitos } = q.bagunca; for (const k in feitos) feitos[k] = 0; q.bagunca.vitimas.clear(); q.vida = 100; q.bagunca.dano = (pontos[i] ?? 0) * porPonto; if (mortos) { q.estado = 'morto'; m.mortes.push({ t: i, quem: i, causa: 'golpe', autor: -1, quemMaisFeriu: -1 }); } });
      m.direcao.a = nomes.length ? 0 : -1; m.direcao.b = nomes.length ? 1 : -1; if (nomes.length && !m.direcao.tipo) m.direcao.tipo = 'sinuca';
      if (!document.getElementById('resumo').hidden) document.getElementById('placar').click(); document.getElementById('placar').hidden = false; document.getElementById('placar').click(); }, { ...c, nomes: c.nomes.length ? lerNomes(c.nomes.join('\n')) : [], porPonto: BAGUNCA.danoPorPonto });
    await p.waitForTimeout(300); await p.screenshot({ path: `${pasta}/${caso}-${medida}.png` });
  }
  await p.close();
};
await Promise.all((process.argv.length > 2 ? process.argv.slice(2) : ['1280x720', '390x844']).map((m) => lado(m).catch((e) => { console.log('FALHA', m, e.message.slice(0, 500)); process.exitCode = 1; })));
if (erros.length) console.log([...new Set(erros)]); await b.close();
