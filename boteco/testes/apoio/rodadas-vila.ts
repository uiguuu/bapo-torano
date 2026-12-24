import { type Ajustes } from '../../src/sim/parametros.ts';
import { rodadaPadrao } from '../../src/jogo/partida.ts';
import { focos as acharFocos } from '../../src/sim/focos.ts';
import { Mundo } from '../../src/sim/mundo.ts';
import { PEDACOS } from '../../src/sim/vila/regioes.ts';
import { vilaDe } from '../../src/sim/vila/vila.ts';

/** Rodadas da vila até o fim, uma linha por semente. node testes/apoio/rodadas-vila.ts 1-10 [contagio=1.4 teimosia=2 ...] [ate=600] */
const [faixa = '1-4', ...resto] = process.argv.slice(2), [de, ate = de] = faixa.split('-').map(Number), pares = resto.map((r) => r.split('=')), limite = Number(pares.find(([k]) => k === 'ate')?.[1] ?? 720);
const ajustes: Ajustes = { ...rodadaPadrao('vila', 1).ajustes }; for (const [k, v] of pares) if (k in ajustes) ajustes[k as keyof Ajustes] = Number(v);
const lugares = PEDACOS.length, soma: number[][] = [];
for (let s = de; s <= ate; s++) {
  const m = new Mundo(s, { planta: vilaDe(s), habitantes: 1000, ajustes }), focos: number[] = [], curva: number[] = []; let golpe = -1, parado = 0, maior = 0; const t0 = performance.now();
  while (m.fase !== 'fim' && m.t < limite) { m.passo(); for (const e of m.drenar()) if (e.tipo === 'golpe') golpe = m.t; if (m.tPrimeiroGolpe >= 0) { parado = m.t - golpe; if (golpe >= 0 && parado > maior && m.fase === 'confusao') maior = parado; } if (m.tick % 60 === 0) focos.push(acharFocos(m).length); if (m.tick % 3600 === 0) curva.push(m.pessoas.filter((p) => p.envolvido).length); }
  const quente = focos.filter((f) => f > 0).sort((a, b) => a - b), env = m.pessoas.filter((p) => p.envolvido).length, vivos = m.pessoas.filter((p) => p.estado !== 'morto').length, l = [m.t, env, vivos, m.envolvidosEm.filter((v) => v > 0).length / lugares * 100, quente[quente.length >> 1] ?? 0, quente.at(-1) ?? 0, maior];
  soma.push(l); console.log(`s${s} ${m.t.toFixed(0)}s${m.fase === 'fim' ? '' : '+'} envolvidos ${env} vivos ${vivos} lugares ${l[3].toFixed(0)}% focos ${l[4]}/${l[5]} parado ${maior.toFixed(0)}s curva ${curva.join(' ')} bombeiros ${m.brigada ? Math.round(m.brigada.tDesceu) : '-'} queimados ${m.carros.filter((c) => c.estado === 'queimado').length} (${((performance.now() - t0) / m.tick).toFixed(2)} ms/passo)`);
}
const med = (i: number) => soma.map((l) => l[i]).sort((a, b) => a - b)[soma.length >> 1]; console.log(`mediana ${resto.join(' ')}: ${med(0).toFixed(0)}s envolvidos ${med(1)} vivos ${med(2)} lugares ${med(3).toFixed(0)}% focos ${med(4)}/${med(5)} parado ${med(6).toFixed(0)}s`);
