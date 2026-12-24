// Compara perfis de ajustes no quarteirão, com as mesmas sementes.
// Uso: node testes/apoio/espiar.ts <quantas> <primeira> '{"nome":{"preparo":0.25}, ...}' [detalhe]
import type { Olhada } from './olhar.ts';
import { emParalelo } from './paralelo.ts';
const [n = '16', de = '1', perfis = '{"v3":{}}', detalhe] = process.argv.slice(2), P = Object.entries(JSON.parse(perfis) as Record<string, object>);
const casos = Array.from({ length: +n }, (_, i) => P.map(([nome, a]) => ({ nome, s: i + +de, ...('ajustes' in a ? a : { ajustes: a }) }))).flat();
const r = await emParalelo<object, Olhada>(new URL('./olhar.ts', import.meta.url), casos);
const med = (v: number[]) => { const o = [...v].sort((a, b) => a - b); return o[Math.floor(o.length / 2)]; }, media = (v: number[]) => +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1);
console.table(Object.fromEntries(P.map(([nome]) => {
  const x = r.filter((_, i) => casos[i].nome === nome), c = (k: keyof Olhada) => x.map((o) => o[k] as number);
  return [nome, { envMed: med(c('env')), envMedia: media(c('env')), mortosMed: med(c('mortos')), mortosMedia: media(c('mortos')), 'mortos>50%': x.filter((o) => o.mortos > 50).length, mortosEnv: media(c('mortosEnv')), tMed: med(c('t')), tMax: Math.max(...c('t')), focosMax: media(c('focos')), focosMedia: media(c('focosMedia')), regioes: media(c('regioes')), pilha: media(c('pilha')), 'presas/100golpes': +((100 * c('presas').reduce((a, b) => a + b, 0)) / c('golpes').reduce((a, b) => a + b, 1)).toFixed(1), saiu: x.filter((o) => o.fora >= 0).length, semBriga: x.filter((o) => !o.env).length, trav: c('trav').reduce((a, b) => a + b, 0), ms: media(c('ms')), erros: x.filter((o) => o.erro).length }];
})));
for (const o of r) { if (o.erro) console.log(o.s, o.erro); if (o.onde.length) console.log('travados', o.s, o.onde.join(' | ')); }
if (detalhe) for (const [nome] of P) { console.log(nome); console.table(r.filter((_, i) => casos[i].nome === nome)); }
