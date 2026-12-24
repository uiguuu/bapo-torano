// Acha o primeiro passo em que o código atual se separa de uma versão arquivada. Uso: node testes/apoio/divergir.mjs <v3|v4> <semente> [perfil]
const [v = 'v4', s = '1', perfil = 'rapido'] = process.argv.slice(2), raiz = new URL('../../', import.meta.url);
const abrir = async (de) => { const { Mundo } = await import(new URL('sim/mundo.ts', de)), q = v === 'v4' ? (await import(new URL('sim/bairro/quarteirao.ts', de))).QUARTEIRAO : undefined, a = v === 'v4' ? (await import(new URL('sim/perfis.ts', de))).doPerfil(perfil) : undefined; return new Mundo(+s, { planta: q, habitantes: q ? 120 : undefined, ajustes: a }); };
const a = await abrir(new URL(`../arquivo/${v}-fontes/src/`, raiz)), b = await abrir(new URL('src/', raiz));
while (a.fase !== 'fim' && a.t < 300) {
  a.passo(); b.passo(); const ea = a.drenar(), eb = b.drenar(); if (a.assinatura() === b.assinatura()) continue;
  console.log('separou em', a.t.toFixed(3), 'passo', a.tick);
  a.pessoas.forEach((p, i) => { const q = b.pessoas[i], d = Object.keys(p).filter((k) => typeof p[k] !== 'object' && p[k] !== q[k]); if (d.length) console.log(p.nome, p.estado, q.estado, d.map((k) => `${k} ${p[k]}→${q[k]}`).join(' ').slice(0, 300)); });
  a.objetos.forEach((p, i) => { const q = b.objetos[i], d = Object.keys(p).filter((k) => p[k] !== q[k]); if (d.length) console.log(p.tipo, i, p.estado, d.map((k) => `${k} ${p[k]}→${q[k]}`).join(' ').slice(0, 300)); });
  console.log(ea.map((e) => e.tipo).join(), '|', eb.map((e) => e.tipo).join()); process.exit();
}
console.log('iguais até', a.t.toFixed(1));
