// Roda muitas partidas sem tela e resume o que aconteceu. Uso: node testes/rodadas.ts [quantidade] [primeira semente] [--detalhe]
import { Mundo } from '../src/sim/mundo.ts';
import { classificar } from '../src/sim/placar.ts';
import type { Evento } from '../src/sim/tipos.ts';

const nums = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const n = nums[0] ?? 60, s0 = nums[1] ?? 1, detalhe = process.argv.includes('--detalhe');
const linhas: Record<string, number | string>[] = [];
const t0 = performance.now();
let passos = 0;
for (let s = s0; s < s0 + n; s++) {
  const m = new Mundo(s);
  let pico = 0, tParado = 0, somaAt = 0, nAt = 0;
  const cur = () => m.pessoas.filter((p) => p.alvo >= 0 || p.estado === 'fugindo').length;
  const ev: Evento[] = [];
  while (m.fase !== 'fim' && m.t < 300) {
    m.passo(); passos++;
    ev.push(...m.drenar());
    if (m.tick % 30 === 0 && m.direcao.etapa === 'feito') { const c = cur(); pico = Math.max(pico, c); somaAt += c; nAt++; if (!c) tParado += 0.5; }
  }
  const nome = (i: number) => (i < 0 ? '—' : m.pessoas[i].nome);
  if (detalhe) {
    console.log(`\n== semente ${s} ==`);
    for (const e of ev) if (!['poca', 'aterrissou', 'caiu', 'arrumou', 'curioso', 'pegou'].includes(e.tipo)) console.log(e.t.toFixed(1).padStart(6), e.tipo.padEnd(12), nome(e.a), '→', nome(e.b), e.causa ?? '', e.objeto ?? '', e.c >= 0 ? `(alvo ${nome(e.c)})` : '');
  }
  const c = m.contagem, pl = classificar(m.pessoas, m.mortes);
  linhas.push({ semente: s, inicio: m.direcao.tipo, fim: Math.round(m.t), acao: Math.round(m.t - m.direcao.tIncidente), envolvidos: m.registro.length, pico, media: +(somaAt / (nAt || 1)).toFixed(1), golpes: c.golpes, errados: c.errados, arrem: c.arremessos, acertos: c.acertos, terceiros: c.terceiros, mesas: c.mesas, garrafas: c.garrafas, apagoes: c.apagoes, mortes: c.mortes, vencedor: pl.vencedores.map((v) => v.pessoa.nome).join(' + ') || '—', pontos: pl.vencedores[0]?.pontos ?? 0, liderFora: pl.superaramOsVivos.length, fugas: c.fugas, escap: c.escaparam, desist: c.desistencias, separ: c.separacoes, escorr: c.escorregoes, tropecos: c.tropecos, cadeia: c.emCadeia, pancadas: c.pancadas, jogados: c.jogados, bloqueios: c.bloqueios, geracao: Math.max(0, ...m.registro.map((e) => e.geracao)) });
}
const ms = performance.now() - t0;
if (n <= 20) console.table(linhas);
const col = (k: string) => linhas.map((l) => Number(l[k])).sort((a, b) => a - b);
const q = (v: number[], p: number) => v[Math.min(v.length - 1, Math.floor(v.length * p))];
console.table(Object.fromEntries(['acao', 'envolvidos', 'pico', 'media', 'golpes', 'errados', 'arrem', 'acertos', 'terceiros', 'mesas', 'garrafas', 'apagoes', 'mortes', 'pontos', 'liderFora', 'fugas', 'escap', 'desist', 'separ', 'escorr', 'tropecos', 'cadeia', 'pancadas', 'jogados', 'bloqueios', 'geracao'].map((k) => { const v = col(k); return [k, { min: v[0], p10: q(v, 0.1), mediana: q(v, 0.5), p90: q(v, 0.9), max: v[v.length - 1] }]; })));
const ini: Record<string, number> = {};
for (const l of linhas) ini[l.inicio] = (ini[l.inicio] ?? 0) + 1;
console.log('origens', ini, '| sem golpe:', linhas.filter((l) => !l.envolvidos).length, '| não terminaram em 300 s:', linhas.filter((l) => Number(l.fim) >= 300).length);
console.log(`${passos} passos em ${(ms / 1000).toFixed(1)} s → ${(ms / passos).toFixed(3)} ms por passo`);
