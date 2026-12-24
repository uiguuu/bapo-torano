import { fazer } from '../../src/sim/receitas/receitas.ts';
import { TIPOS } from '../../src/sim/receitas/tipos.ts';
import { pedido } from './pedido.ts';

/** Prova cada receita com muitos pedidos diferentes. node testes/apoio/receitas-prova.ts [quantas sementes] [tipo] */
if (process.argv[1]?.endsWith('receitas-prova.ts')) {
  const N = Number(process.argv[2] ?? 100), so = process.argv[3];
  for (const tipo of TIPOS) {
    if (so && so !== tipo) continue; let falhou = 0, tent = 0, pior = 0, t0 = performance.now(); const motivos = new Map<string, number>(), mesas: number[] = [], paradas: number[] = [];
    for (let s = 1; s <= N; s++) try { const o = fazer(pedido(tipo, s)); tent += o.tentativa; pior = Math.max(pior, o.tentativa); mesas.push(o.mesas.length); paradas.push(o.paradas.length); } catch (e) { falhou++; const p = pedido(tipo, s); for (const m of (e as Error).message.split(': ')[1]?.split('; ') ?? [String(e)]) { const k = m.replace(/-?\d+\.\d,-?\d+\.\d/, ''); motivos.set(k, (motivos.get(k) ?? 0) + 1); } if (falhou <= 3) console.log('   ', JSON.stringify(p), (e as Error).message.slice(0, 200)); }
    const f = (l: number[]) => (l.length ? `${Math.min(...l)}–${Math.max(...l)}` : '-'); console.log(`${tipo}: ${N - falhou}/${N}, tentativa média ${(tent / N).toFixed(1)}, pior ${pior}, mesas ${f(mesas)}, paradas ${f(paradas)}, ${((performance.now() - t0) / N).toFixed(0)} ms`, [...motivos].sort((a, b) => b[1] - a[1]).slice(0, 5));
  }
}
