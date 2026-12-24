// Uso: node testes/espiar.ts escadaria 600 [ajuste=valor ...]. Mostra a cena andando, em números.
import './base.ts';
import { CENAS } from '../src/cenas/lista.ts';
import { padroes } from '../src/cenas/cena.ts';
import { Sessao } from '../src/fisica/sessao.ts';
const [id, passos = '600', ...pares] = process.argv.slice(2), cena = CENAS.find((c) => c.id === id)!, v = padroes(cena);
for (const p of pares) { const [k, x] = p.split('='); v[k] = Number(x); }
const s = new Sessao(cena, v), f = (n: number) => n.toFixed(2);
let pior = 0, soma = 0;
for (let i = 0; i <= Number(passos); i++) {
  if (i === 60) { console.log(`antes do evento: acordados ${s.mundo.acordados} de ${s.mundo.soltos}, estrutura ${s.mundo.estruturas.map((e) => `${f(e.dePe)} cedeu ${e.cedeu} rompidas ${e.rompidas} de ${e.pedacos.length}`)}`); s.mandar({ t: 'disparar' }); }
  const t = performance.now(); s.avancar(); const d = performance.now() - t; soma += d; pior = Math.max(pior, d);
  if (i % 60 === 0 || i === 62) {
    const m = s.mundo, a = s.viva.astro?.();
    console.log(`${(i / 60).toFixed(1)}s astro ${a ? `${f(a.x)} ${f(a.y)} ${f(a.z)}` : '-'} acord ${m.acordados}/${m.soltos} fogo ${m.fogo.acesos} estr ${m.estruturas.map((e) => `${f(e.dePe)}/${e.pedacos.length}/r${e.rompidas}/c${e.cedeu}`)} são ${m.sao()} vmax ${f(Math.max(...m.corpos.map((c) => (c.dorme || c.rb.isFixed() ? 0 : Math.hypot(c.v.x, c.v.y, c.v.z)))))}`);
  }
}
console.log(`média ${f(soma / Number(passos))} ms, pior ${f(pior)} ms, assinatura ${s.mundo.assinatura()}, pancada ${s.mundo.bonecos.map((b) => f(b.pancada))}`);
