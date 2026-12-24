// Refaz só as rodadas da auditoria em que alguém ficou preso e mostra quem continua. Uso: node testes/apoio/presos.ts
import { readFileSync } from 'node:fs';
import type { AuditadaLadeira, CasoLadeira } from './auditoria-ladeira.ts';
import { emParalelo } from './paralelo.ts';
const { rodadas } = JSON.parse(readFileSync(new URL('../../medicoes/v6/auditoria.json', import.meta.url), 'utf8')) as { rodadas: AuditadaLadeira[] };
const casos = rodadas.filter((x) => x.travados.length).map(({ s, perfil, moradores }): CasoLadeira => ({ s, perfil, moradores }));
const r = await emParalelo<CasoLadeira, AuditadaLadeira>(new URL('./auditoria-ladeira.ts', import.meta.url), casos);
console.log(`${casos.length} rodadas, ${r.reduce((n, x) => n + x.travados.length, 0)} presos, ${r.filter((x) => x.erro).length} erros`);
for (const x of r) for (const t of x.travados) console.log(`  ${x.s} ${x.perfil} ${x.moradores}: ${t.quem} ${t.estado} em ${t.x}, ${t.z} aos ${t.t} s`);
