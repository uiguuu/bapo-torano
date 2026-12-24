// Compara perfis no quarteirão com as mesmas sementes, em números. Uso: node testes/medir-perfis.ts <quantas> <primeira> <perfis separados por vírgula ou JSON> [json de saída]
import { writeFileSync } from 'node:fs';
import type { Conta, Pedido } from './apoio/contar.ts';
import type { Ajustes } from '../src/sim/parametros.ts';
import { emParalelo } from './apoio/paralelo.ts';
const [n = '40', de = '1', quais = 'carregado,rapido,intenso', saida] = process.argv.slice(2);
const P: [string, Pedido['perfil'], ('natural' | 'novas')?][] = quais.startsWith('{') ? Object.entries(JSON.parse(quais) as Record<string, Partial<Ajustes>>) : quais.split(',').map((p) => { const [id, r] = p.split('+'); return [p, id as 'rapido', r as 'novas' | undefined]; });
const casos: Pedido[] = Array.from({ length: +n }, (_, i) => P.map(([, perfil, rotas]) => ({ s: i + +de, perfil, rotas }))).flat();
const r = await emParalelo<Pedido, Conta>(new URL('./apoio/contar.ts', import.meta.url), casos), ord = (v: number[]) => [...v].sort((a, b) => a - b);
const q = (v: number[], u: number) => ord(v)[Math.min(v.length - 1, Math.floor(v.length * u))], media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, pct = (x: number) => `${(x * 100).toFixed(1)}%`;
console.table(Object.fromEntries(P.map(([nome], k) => {
  const x = r.filter((_, i) => i % P.length === k), c = (f: 'env' | 'mortos' | 'mortosEnv' | 't' | 'focosMax' | 'focosMedia' | 'regioes' | 'vidros' | 'explosoes' | 'ms') => x.map((o) => o[f]);
  return [nome, { 'env p25/50/75': [0.25, 0.5, 0.75].map((u) => pct(q(c('env'), u))).join(' '), 'env média': pct(media(c('env'))), 'mortos p25/50/75': [0.25, 0.5, 0.75].map((u) => pct(q(c('mortos'), u))).join(' '), 'mortos média': pct(media(c('mortos'))), 'maior': pct(Math.max(...c('mortos'))), '>50% mortos': x.filter((o) => o.mortos > 0.5).length, 'mortos/env': pct(media(c('mortosEnv'))), 't p50/máx': `${q(c('t'), 0.5)}/${Math.max(...c('t'))}`, focosMax: media(c('focosMax')).toFixed(1), focosMédia: media(c('focosMedia')).toFixed(1), regiões: media(c('regioes')).toFixed(1), saiu: x.filter((o) => o.fora >= 0).length, semBriga: x.filter((o) => !o.env).length, pequenas: x.filter((o) => o.env > 0 && o.env < 0.15).length, vidros: media(c('vidros')).toFixed(1), explosões: media(c('explosoes')).toFixed(2), ms: media(c('ms')).toFixed(2), semFim: x.filter((o) => !o.acabou).length }];
})));
if (saida) writeFileSync(saida, JSON.stringify(casos.map((c, i) => ({ perfil: P[i % P.length][0], ...r[i] }))));
