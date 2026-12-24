// Escreve Modulos.json e Elementos.json a partir das receitas em src/. Gerar de novo dá sempre os mesmos arquivos.
import { writeFileSync } from 'node:fs';
import { arquivo, avulsos, estabelecimentos } from './src/modulos/todos.ts';
import type { Modulo } from './src/base/tipos.ts';

/** Uma caixa por linha: dá para ler e comparar versões. */
function texto(modulos: Modulo[]): string {
  const cada = modulos.map((m) => { const { pecas, ...resto } = m; return `{${JSON.stringify(resto).slice(1, -1)},"pecas":[\n${pecas.map((p) => JSON.stringify(p)).join(',\n')}\n]}`; });
  return `{"formato":${JSON.stringify(arquivo([]).formato)},"modulos":[\n${cada.join(',\n')}\n]}\n`;
}
for (const [nome, modulos] of [['Modulos', estabelecimentos()], ['Elementos', avulsos()]] as const) {
  const t = texto(modulos); JSON.parse(t); writeFileSync(new URL(`./${nome}.json`, import.meta.url), t);
  console.log(`${nome}.json · ${modulos.length} módulos · ${(t.length / 1024).toFixed(0)} KB`);
  if (nome === 'Modulos') for (const m of modulos) console.log(`  ${m.id.padEnd(14)} ${m.largura} × ${m.profundidade} m · ${m.pecas.length} caixas · ${m.pecas.filter((p) => p.solido).length} sólidas · ${m.pontos.length} pontos`);
}
