// Gera muitos bairros e mede. Uso: npm run lote -- 300 [outra-biblioteca.json] [parte/de]
// As partes contam do zero: 0/4, 1/4, 2/4 e 3/4 cobrem tudo.
import { exportar, gerar } from '../src/nucleo/gerar.ts';
import { nota } from '../src/nucleo/conferir.ts';
import { montarAcervo } from '../src/nucleo/acervo.ts';
import { readFileSync } from 'node:fs';
import { acervo as v1, biblioteca, sortear } from './apoio.ts';

const outra = process.argv[3], acervo = outra && outra !== '-' ? montarAcervo([biblioteca, JSON.parse(readFileSync(outra, 'utf8'))], 'outra') : v1, [parte, de] = (process.argv[4] ?? '0/1').split('/').map(Number);
if (!(parte >= 0 && parte < de)) throw new Error('A parte vai de 0/N até (N-1)/N.');
if (acervo.recusados.length) console.log('De fora:', acervo.recusados);
const n = +(process.argv[2] ?? 300), ruins: string[] = [], tempo: number[] = [], usos = new Map<string, number>(), t = { tentativas: 0, casas: 0, comercio: 0, pessoas: 0, pedidas: 0, maxItens: 0, maxKB: 0 };
for (const c of sortear(n).filter((_, k) => k % de === parte)) {
  const a = performance.now(), b = gerar(c, acervo); tempo.push(performance.now() - a);
  if (nota(b.conferencia)) ruins.push(`${b.codigo} nota ${nota(b.conferencia)} ilhas ${b.conferencia.ilhas} a pé ${b.conferencia.aPe}/${b.conferencia.entradas} ${b.conferencia.avisos.slice(0, 2).map((x) => x.texto).join(' | ')}`);
  t.tentativas += b.tentativa; t.casas += b.lotes.filter((l) => l.tipo === 'casa').length; t.comercio += b.lotes.filter((l) => l.tipo === 'comercio').length; t.pessoas += b.populacao.pessoas.length; t.pedidas += c.populacao; t.maxItens = Math.max(t.maxItens, b.mapa.itens.length);
  if (n <= 60) t.maxKB = Math.max(t.maxKB, Math.round(exportar(b).length / 1024));
  for (const l of b.lotes) if (l.lugar) usos.set(l.lugar.id, (usos.get(l.lugar.id) ?? 0) + 1);
}
tempo.sort((a, b) => a - b);
console.log(`${tempo.length} bairros, ${ruins.length} com defeito. Tempo mediano ${Math.round(tempo[tempo.length >> 1])} ms, pior ${Math.round(tempo[tempo.length - 1])} ms.`, t);
console.log([...usos].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(ruins.slice(0, 15).join('\n'));
if (ruins.length) process.exitCode = 1;
