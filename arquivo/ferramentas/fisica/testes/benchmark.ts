// Mede o custo da física fora do navegador. Rode sozinho, sem outros testes ao mesmo tempo: npm run benchmark
// Uso interno: node testes/benchmark.ts <deterministico|comum|simd> <tudo|motor> imprime JSON de uma medição, em processo próprio.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, release } from 'node:os';
import { type Cena, padroes, type Valores } from '../src/cenas/cena.ts';
import { CENAS } from '../src/cenas/lista.ts';
import { Boneco } from '../src/fisica/boneco.ts';
import { v3 } from '../src/fisica/contas.ts';
import { type Motor, usarMotor } from '../src/fisica/motor.ts';
import { Mundo, type Opcoes } from '../src/fisica/mundo.ts';
import { objeto } from '../src/fisica/objetos.ts';
import { Sessao } from '../src/fisica/sessao.ts';

const [, , build, modo] = process.argv;
interface Medida { nome: string; corpos: number; acordados: number; medio: number; p95: number; pior: number; acima: number; montar?: number }
const resumir = (nome: string, t: number[], corpos: number, acordados: number, montar?: number): Medida => { const o = [...t].sort((a, b) => a - b); return { nome, corpos, acordados, medio: t.reduce((a, b) => a + b, 0) / t.length, p95: o[Math.floor(o.length * 0.95)], pior: o[o.length - 1], acima: t.filter((x) => x > 1000 / 60).length / t.length, montar }; };
const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
/** Repete a mesma sequência, que é idêntica por construção, e fica com a mediana de cada passo: tira o ruído do sistema e mantém os picos reais. */
function medir(nome: string, criar: () => { m: Mundo; passo: () => void }, passos: number, vezes = 5): Medida {
  const t: number[][] = []; let corpos = 0, acordados = 0; const montar: number[] = [];
  for (let k = 0; k <= vezes; k++) {
    const t0 = performance.now(), { m, passo } = criar(), linha: number[] = []; if (k) montar.push(performance.now() - t0);
    for (let i = 0; i < passos; i++) { const a = performance.now(); passo(); linha.push(performance.now() - a); corpos = Math.max(corpos, m.soltos); acordados = Math.max(acordados, m.acordados); }
    if (k) t.push(linha); m.descartar(); // a primeira volta só aquece
  }
  return resumir(nome, t[0].map((_, i) => mediana(t.map((l) => l[i]))), corpos, acordados, mediana(montar));
}
const cena = (id: string, v: Valores = {}, o: Partial<Opcoes> = {}) => () => { const c = CENAS.find((x) => x.id === id) as Cena, s = new Sessao(c, { ...padroes(c), ...v }, o); s.mandar({ t: 'disparar' }); return { m: s.mundo, passo: () => s.avancar() }; };
const chao = (o: Partial<Opcoes> = {}) => { const m = new Mundo({ limite: 5000, ...o }); m.bloco('#ffffff', 60, 0.5, 60, 0, -0.25, 0); return m; };
const queda = (n: number) => () => { const m = chao(); for (let i = 0; i < n; i++) { const b = new Boneco(m, v3((i % 8) * 0.95 - 3.5, 1.6 + Math.floor(i / 24) * 1.7, (Math.floor(i / 8) % 3) * 0.95)); b.soltar(v3(1, 0, 0)); } return { m, passo: () => m.avancar() }; };
/** Caixotes em colunas de cinco, parados ou derrubados todos ao mesmo tempo, que é o pior caso. */
const caixas = (n: number, cai: boolean) => () => { const m = chao(); for (let i = 0; i < n; i++) { const c = Math.floor(i / 5); objeto(m, 'caixote', v3((c % 14) * 0.62 - 4, 0.271 + (i % 5) * 0.541 + (cai ? 1 : 0), Math.floor(c / 14) * 0.62), { v: cai ? v3(2.5, 0, (c % 3) - 1) : undefined }); } return { m, passo: () => m.avancar() }; };

if (build) {
  const motor = await (build === 'comum' ? import('@dimforge/rapier3d-compat') : build === 'simd' ? import('@dimforge/rapier3d-simd-compat') : import('@dimforge/rapier3d-deterministic-compat'));
  const t0 = performance.now(); await usarMotor((motor.default ?? motor) as unknown as Motor); const inicio = performance.now() - t0, r: Record<string, Medida[] | number> = { inicio };
  if (modo === 'cenas') r.cenas = CENAS.map((c) => medir(c.nome, cena(c.id), c.id === 'incendio' ? 900 : 360, c.id === 'incendio' ? 3 : 5));
  if (modo === 'escala') {
    r.bonecos = [1, 2, 5, 10, 20, 40].map((n) => medir(`${n}`, queda(n), 180)); r.caixas = [50, 100, 200, 400, 800].map((n) => medir(`${n}`, caixas(n, true), 180, 3));
    r.dormindo = [200, 800].map((n) => { const x = caixas(n, false)(); for (let i = 0; i < 240; i++) x.passo(); const t: number[] = []; for (let i = 0; i < 300; i++) { const a = performance.now(); x.passo(); t.push(performance.now() - a); } const y = resumir(`${n}`, t, n, x.m.acordados); x.m.descartar(); return y; });
  }
  if (modo === 'conta') { r.sub = [1, 2, 4].map((s) => medir(`${s}`, cena('parede', {}, { subpassos: s }), 240)); r.lados = [0.35, 0.55, 0.9].map((l) => medir(`${l}`, cena('parede', { lado: l }), 240)); }
  if (modo === 'motor') { r.cenas = ['pilhas', 'prateleiras', 'parede', 'batida'].map((id) => medir(CENAS.find((c) => c.id === id)!.nome, cena(id), 240)); }
  process.stdout.write(JSON.stringify(r));
} else {
  const rodar = (b: string, m: string) => JSON.parse(execFileSync(process.execPath, [process.argv[1], b, m], { encoding: 'utf8', maxBuffer: 1e8 })) as Record<string, Medida[]> & { inicio: number };
  // Um de cada vez, para uma medição não roubar tempo da outra.
  const base = { ...rodar('deterministico', 'cenas') }, escala = rodar('deterministico', 'escala'), conta = rodar('deterministico', 'conta'), motores = Object.fromEntries(['deterministico', 'comum', 'simd'].map((b) => [b, rodar(b, 'motor')]));
  const quando = new Date().toISOString().slice(0, 10), maquina = `${cpus()[0].model.trim()}, ${cpus().length} threads, Windows ${release()}, Node ${process.version}`;
  mkdirSync(new URL('../medicoes/', import.meta.url), { recursive: true }); writeFileSync(new URL('../medicoes/fisica.json', import.meta.url), JSON.stringify({ quando, maquina, ...escala, ...conta, cenas: base.cenas, inicio: base.inicio, motores }, null, 1));
  const n = (x: number) => x.toFixed(2).replace('.', ','), linha = (x: Medida) => `${x.nome.padEnd(20)} corpos ${String(x.corpos).padStart(4)}  acordados ${String(x.acordados).padStart(4)}  média ${n(x.medio).padStart(6)}  p95 ${n(x.p95).padStart(6)}  pior ${n(x.pior).padStart(6)} ms`;
  console.log(maquina, '\n\nCENAS'); base.cenas.forEach((x) => console.log(linha(x), ' montar', n(x.montar!)));
  for (const k of ['bonecos', 'caixas', 'dormindo'] as const) { console.log(`\n${k.toUpperCase()}`); escala[k].forEach((x) => console.log(linha(x))); }
  console.log('\nCONTAS POR PASSO, na parede'); conta.sub.forEach((x) => console.log(linha(x))); console.log('\nTAMANHO DO PEDAÇO, na parede'); conta.lados.forEach((x) => console.log(linha(x)));
  for (const [b, r] of Object.entries(motores)) { console.log(`\nMOTOR ${b}, início ${n(r.inicio)} ms`); r.cenas.forEach((x) => console.log(linha(x))); }
}
