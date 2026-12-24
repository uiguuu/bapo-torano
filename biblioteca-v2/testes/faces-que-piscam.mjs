// Lista detalhada das faces coplanares, para achar qual móvel corrigir.
import { readFileSync } from 'node:fs'; import { facesQuePiscam } from './faces.ts';
for (const n of ['Modulos', 'Elementos']) for (const m of JSON.parse(readFileSync(new URL(`../${n}.json`, import.meta.url))).modulos) {
  const g = new Map(); for (const t of facesQuePiscam(m)) { const k = t.replace(/-\d+( #)/g, '$1').replace(/ em .*/, ''); g.set(k, [(g.get(k)?.[0] ?? 0) + 1, t.match(/em .*/)[0]]); }
  if (g.size) { console.log(m.id); for (const [k, [q, t]] of g) console.log(`  ${q}× ${k} ${t}`); }
}
