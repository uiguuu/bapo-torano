// Lista as rodadas normais mais movimentadas da auditoria, para escolher a galeria. Uso: node testes/apoio/achados.ts [perfil]
import { readFileSync } from 'node:fs';
import type { AuditadaLadeira } from './auditoria-ladeira.ts';
const { rodadas } = JSON.parse(readFileSync(new URL('../../medicoes/v5/auditoria.json', import.meta.url), 'utf8')) as { rodadas: AuditadaLadeira[] };
const PESO: Record<string, number> = { 'caiu-no-carro': 8, capotou: 9, colidiu: 2, atropelou: 2, explodiu: 3, incendio: 3, bombeiros: 2, 'rodas-atropelou': 4, 'queda-alta': 3, rolou: 1, vidro: 1, 'mangueira-solta': 5 };
const nota = (x: AuditadaLadeira) => [...new Set(x.marcos.map((e) => e.tipo))].reduce((s, t) => s + (PESO[t] ?? 0), 0);
for (const x of rodadas.filter((r) => r.moradores === 120 && (!process.argv[2] || r.perfil === process.argv[2])).sort((a, b) => nota(b) - nota(a)).slice(0, 14)) {
  const l = x.marcos.filter((e) => PESO[e.tipo] >= 2).slice(0, 14).map((e) => `${e.tipo}@${e.t}`).join(' ');
  console.log(`${x.s} ${x.perfil} dur ${x.t} env ${x.env} mortos ${x.mortos} | ${l} | ${x.jogadas.slice(0, 2).map((j) => `[${j.titulo} ${j.inicio}-${j.fim}]`).join(' ')}`);
}
