// Auditoria do quarteirão em lote. Uso: node testes/auditar.ts <quantas> <primeira semente> [perfis: rapido,intenso,carregado,v3,rapido+novas] [moradores]
// Soma ao que já está em resultados/auditoria.json (a mesma rodada é trocada, não duplicada). O relatório sai com node testes/relatorio.ts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { VERSAO } from '../src/sim/versao.ts';
import type { Auditada, CasoAuditado } from './apoio/auditoria.ts';
import { chao } from './apoio/mapa.ts';
import { emParalelo } from './apoio/paralelo.ts';
import { QUARTEIRAO } from '../src/sim/bairro/quarteirao.ts';
import { Mundo } from '../src/sim/mundo.ts';

const [n = '10', de = '1', perfis = 'rapido,intenso,carregado,v3', moradores = '120'] = process.argv.slice(2), arq = new URL('../resultados/auditoria.json', import.meta.url);
const casos = Array.from({ length: +n }, (_, i) => perfis.split(',').map((p): CasoAuditado => { const [perfil, r] = p.split('+'); return { s: +de + i, perfil: perfil as CasoAuditado['perfil'], rotas: r === 'novas' ? 'novas' : 'natural', moradores: +moradores }; })).flat();
const pisa = chao(new Mundo(1, { planta: QUARTEIRAO })), portas = QUARTEIRAO.bairro!.regioes.flatMap((g) => g.portas.filter((q) => !pisa(q.x, q.z)).map((q) => `${g.nome} em ${q.x}, ${q.z}`));
const novas = await emParalelo<CasoAuditado, Auditada>(new URL('./apoio/auditoria.ts', import.meta.url), casos), chave = (x: Auditada) => x.endereco;
const antes: { versao: string; rodadas: Auditada[] } = existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : { versao: VERSAO, rodadas: [] }, mapa = new Map((antes.versao === VERSAO ? antes.rodadas : []).map((x) => [chave(x), x]));
for (const x of novas) mapa.set(chave(x), x);
writeFileSync(arq, JSON.stringify({ versao: VERSAO, portas, rodadas: [...mapa.values()] }));
const ruins = novas.filter((x) => x.erro), presos = novas.reduce((s, x) => s + x.travados.length, 0);
console.log(`${novas.length} rodadas | erros ${ruins.length} | gente presa ${presos} | revisão igual ${novas.filter((x) => x.revisao === 'igual').length}, curta demais ${novas.filter((x) => x.revisao === 'curta').length} | portas sem acesso ${portas.length} | total guardado ${mapa.size}`);
for (const x of ruins) console.log(`  ${x.endereco}: ${x.erro}`);
if (ruins.length || portas.length) process.exitCode = 1;
