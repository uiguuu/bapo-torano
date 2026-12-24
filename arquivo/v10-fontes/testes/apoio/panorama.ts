// Panorama rápido da ladeira. Uso: node testes/apoio/panorama.ts <quantas> <primeira> [perfis] [marcos]
import type { Caso, Corrida } from '../ladeira-rodadas.ts';
import { emParalelo } from './paralelo.ts';
const [n = '16', de = '1', perfis = 'rapido,intenso', marcos] = process.argv.slice(2), P = perfis.split(',') as Caso['perfil'][];
const casos = Array.from({ length: +n }, (_, i) => P.map((perfil) => ({ semente: +de + i, perfil }))).flat(), r = await emParalelo<Caso, Corrida>(new URL('../ladeira-rodadas.ts', import.meta.url), casos);
const soma = (x: Corrida[], k: keyof Corrida) => x.reduce((s, q) => s + (q[k] as number), 0), com = (x: Corrida[], k: keyof Corrida) => x.filter((q) => (q[k] as number) > 0).length, med = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
for (const p of P) {
  const x = r.filter((q) => q.perfil === p);
  console.log(`\n${p}: ${x.length} rodadas | tempo mediano ${med(x.map((q) => q.duracao)).toFixed(0)} s, maior ${Math.max(...x.map((q) => q.duracao)).toFixed(0)} | envolvidos ${med(x.map((q) => q.envolvidos))} | mortes ${med(x.map((q) => q.mortes))} | erros ${x.filter((q) => q.erro).length} | travados ${x.reduce((s, q) => s + q.travados.length, 0)} | ${(soma(x, 'ms') / x.length).toFixed(2)} ms/passo`);
  console.log(['vidros', 'jogados', 'despencaram', 'rolaram', 'quedasAltas', 'noCarro', 'capotagens', 'explosoes', 'atropelamentos', 'rodadas', 'empurradas', 'chamas', 'molhados', 'bombeiros'].map((k) => `${k} ${soma(x, k as keyof Corrida)} em ${com(x, k as keyof Corrida)}`).join(' | '));
}
for (const q of r) { if (q.erro) console.log(q.semente, q.perfil, q.erro); if (q.travados.length) console.log('  travados', q.semente, q.travados.slice(0, 4).join(' | ')); if (marcos && q.marcos.some((x) => x.includes(marcos))) console.log(q.semente, q.perfil, q.marcos.join('; ').slice(0, 600)); }
