// Auditoria da ladeira em lote, só com rodadas normais. Uso: node testes/auditar-ladeira.ts <quantas> <primeira semente> [perfis] [moradores]
// Soma ao que já está em medicoes/v5/auditoria.json; a mesma rodada é trocada, não duplicada. Demonstrações ficam em provocadas.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { VERSAO } from '../src/sim/versao.ts';
import type { AuditadaLadeira, CasoLadeira } from './apoio/auditoria-ladeira.ts';
import { emParalelo } from './apoio/paralelo.ts';

const [n = '10', de = '1', perfis = 'rapido,medio,intenso,carregado', moradores = '120'] = process.argv.slice(2), arq = new URL('../medicoes/v5/auditoria.json', import.meta.url); mkdirSync(new URL('.', arq), { recursive: true });
const casos = Array.from({ length: +n }, (_, i) => perfis.split(',').map((p): CasoLadeira => ({ s: +de + i, perfil: p as CasoLadeira['perfil'], moradores: +moradores }))).flat(), novas = await emParalelo<CasoLadeira, AuditadaLadeira>(new URL('./apoio/auditoria-ladeira.ts', import.meta.url), casos);
const antes: { versao: string; rodadas: AuditadaLadeira[] } = existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : { versao: VERSAO, rodadas: [] }, mapa = new Map((antes.versao === VERSAO ? antes.rodadas : []).map((x) => [x.endereco, x]));
for (const x of novas) mapa.set(x.endereco, x);
writeFileSync(arq, JSON.stringify({ versao: VERSAO, rodadas: [...mapa.values()] }));
const ruins = novas.filter((x) => x.erro);
console.log(`${novas.length} rodadas | erros ${ruins.length} | gente presa ${novas.reduce((s, x) => s + x.travados.length, 0)} | revisão igual ${novas.filter((x) => x.revisao === 'igual').length}, curta demais ${novas.filter((x) => x.revisao === 'curta').length} | total guardado ${mapa.size}`);
for (const x of ruins) { console.log(`  ${x.endereco}: ${x.erro}`); process.exitCode = 1; }
