import { manchas } from './manchas.ts';
import { semRelevo } from './relevo.ts';
import type { Calcada, Edificio, Item, Mapa, Rua, Vao } from './tipos.ts';

/** O que o mapa usa e que bapo-mapa-1 não tem. Vazio: o arquivo sai no formato da V1. */
export function extensoes(mapa: Mapa): string[] {
  const s = new Set<string>(), alto = (v: Vao) => !!v.andar;
  if (mapa.terreno.relevo) s.add('relevo');
  for (const i of mapa.itens) {
    if (i.tipo === 'ligacao') s.add('escadas, rampas e elevadores'); else if (i.tipo === 'via') s.add('ruas em curva'); else if (i.tipo === 'cruzamento') s.add('cruzamentos');
    if ('andar' in i && i.andar) s.add('peças em outros andares'); if ('cota' in i && i.cota !== undefined) s.add('altura fixa de construções');
    if (i.tipo === 'edificio') { if (i.andares || i.telhado === 'terraco' || i.portas.some(alto)) s.add('edifícios com mais de um andar'); if (i.janelas) s.add('janelas escolhidas'); if (i.quebras?.length || i.janelas?.some((j) => j.quebra)) s.add('paredes e vidros destrutíveis'); }
  }
  if (mapa.trajetos.some((t) => t.de.andar || t.para.andar)) s.add('trajetos entre andares');
  return [...s];
}
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
/**
 * Cópia do mapa que a V1 abre, com a lista do que fica para trás. Só simplifica o que dá para representar:
 * cruzamento vira retângulos de rua e calçada, prédio vira o térreo dele. O mapa original não muda.
 */
export function paraV1(mapa: Mapa): { mapa: Mapa; perdas: string[] } {
  const perdas: string[] = [], saiu = (n: number, um: string, varios: string) => { if (n) perdas.push(contar(n, um, varios)); }, itens: Item[] = [], usados = new Set([...mapa.itens.map((i) => i.id), ...mapa.trajetos.map((t) => t.id)]);
  if (mapa.terreno.relevo) perdas.push('O relevo: o terreno fica plano.');
  let serie = 0; const novoId = () => { let q; do q = `v1-${++serie}`; while (usados.has(q)); return q; }, fora = { ligacao: 0, via: 0, andar: 0, cruz: 0, piso: 0, janela: 0, quebra: 0, cota: 0 };
  for (const i of mapa.itens) {
    if (i.tipo === 'ligacao') { fora.ligacao++; continue; } if (i.tipo === 'via') { fora.via++; continue; }
    if (i.tipo === 'cruzamento') {
      fora.cruz++; for (const m of manchas(i)) if (m.classe !== 'faixa') { const xs = m.poli.map((p) => p[0]), zs = m.poli.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), base = { id: novoId(), x: (x0 + x1) / 2, z: (z0 + z1) / 2, largura: x1 - x0, profundidade: z1 - z0 }; if (Math.min(base.largura, base.profundidade) >= 0.5) itens.push(m.classe === 'rua' ? ({ ...base, tipo: 'rua', piso: i.piso } satisfies Rua) : ({ ...base, tipo: 'calcada', piso: 'ondas' } satisfies Calcada)); } continue;
    }
    if ('andar' in i && i.andar) { fora.andar++; continue; }
    if (i.tipo === 'edificio') { const { andares, cota, janelas, quebras, ...e } = i; if (andares || i.telhado === 'terraco') fora.piso++; if (janelas) fora.janela++; if (quebras) fora.quebra++; if (cota !== undefined) fora.cota++; itens.push({ ...e, telhado: e.telhado === 'terraco' ? 'laje' : e.telhado, portas: e.portas.filter((p) => !p.andar) } satisfies Edificio); continue; }
    if (i.tipo === 'modulo' && i.cota !== undefined) { fora.cota++; const { cota: _, ...m } = i; itens.push(m); continue; }
    itens.push(i);
  }
  saiu(fora.ligacao, 'escada, rampa ou elevador sai.', 'escadas, rampas e elevadores saem.'); saiu(fora.via, 'rua em curva sai.', 'ruas em curva saem.'); saiu(fora.cruz, 'cruzamento vira retângulos, sem esquina redonda nem faixas.', 'cruzamentos viram retângulos, sem esquina redonda nem faixas.');
  saiu(fora.piso, 'edifício fica só com o térreo.', 'edifícios ficam só com o térreo.'); saiu(fora.andar, 'peça de outro andar sai.', 'peças de outros andares saem.'); saiu(fora.janela, 'edifício volta às janelas automáticas.', 'edifícios voltam às janelas automáticas.'); saiu(fora.quebra, 'edifício perde as marcas de parede destrutível.', 'edifícios perdem as marcas de parede destrutível.'); saiu(fora.cota, 'construção perde a altura fixa.', 'construções perdem a altura fixa.');
  const trajetos = mapa.trajetos.filter((t) => !t.de.andar && !t.para.andar); saiu(mapa.trajetos.length - trajetos.length, 'trajeto entre andares sai.', 'trajetos entre andares saem.');
  return { mapa: { ...mapa, terreno: semRelevo(mapa.terreno), itens, trajetos }, perdas };
}
