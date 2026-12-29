// Ritmo de muitas rodadas como o jogo abre. Uso: node testes/ritmo.ts [quantas] [primeira semente] [moradores]
import { emParalelo } from './apoio/paralelo.ts';
import type { CasoRitmo, Ritmo } from './ritmo-rodadas.ts';

const [n = '40', de = '1', moradores = '120'] = process.argv.slice(2);
const r = await emParalelo<CasoRitmo, Ritmo>(new URL('./ritmo-rodadas.ts', import.meta.url), Array.from({ length: +n }, (_, i) => ({ semente: +de + i, moradores: +moradores })));
const linha = (nome: string, f: (x: Ritmo) => number) => { const v = r.map(f).sort((a, b) => a - b), q = (k: number) => v[Math.round((v.length - 1) * k)].toFixed(1).padStart(7); console.log(`${nome.padEnd(34)} mín ${q(0)}  10% ${q(0.1)}  meio ${q(0.5)}  90% ${q(0.9)}  máx ${q(1)}`); };
if (process.argv.includes('--detalhe')) for (const x of r) console.log(`${String(x.semente).padStart(5)}  ${x.duracao.toFixed(0).padStart(4)} s  vivos ${x.vivos}/${x.total}  envolvidos ${x.envolvidos}  golpes ${x.golpes}  maior pausa ${x.maiorPausa.toFixed(1)}  ${x.acabou ? '' : 'NÃO ACABOU'}`);
console.log(`${r.length} rodadas da ladeira, ${moradores} moradores`);
linha('duração (s)', (x) => x.duracao); linha('vivos no fim (%)', (x) => x.porcento); linha('envolvidos', (x) => x.envolvidos); linha('golpes', (x) => x.golpes);
linha('maior pausa entre golpes (s)', (x) => x.maiorPausa); linha('pausas de mais de 8 s', (x) => x.pausasLongas); linha('tempo sem ninguém brigando (s)', (x) => x.parado); linha('disposição de quem sobrou', (x) => x.disposicao);
console.log(`maioria viva no fim: ${r.filter((x) => x.porcento > 50).length} | sem golpe nenhum: ${r.filter((x) => x.semGolpe).length} | não acabou: ${r.filter((x) => !x.acabou).length}`);
