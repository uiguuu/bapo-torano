import { LIMITES, prender } from './limites.ts';
import type { Lado, Relevo, Ret, Terreno } from './tipos.ts';

/** Contas do relevo. A grade tem um ponto por metro, mais ou menos: as medidas do terreno mandam. */
const cm = (v: number) => { const r = Math.round(v * 100) / 100; return r === 0 ? 0 : r; };
const lados = (t: Terreno) => ({ colunas: Math.min(LIMITES.colunas, Math.round(t.largura) + 1), linhas: Math.min(LIMITES.colunas, Math.round(t.profundidade) + 1) });

/** Posição de uma coluna ou linha da grade no mapa. */
export const xDaColuna = (t: Terreno, r: Relevo, i: number): number => (i / (r.colunas - 1) - 0.5) * t.largura;
export const zDaLinha = (t: Terreno, r: Relevo, j: number): number => (j / (r.linhas - 1) - 0.5) * t.profundidade;

/** Altura do terreno num ponto. Fora da borda vale a da borda. */
export function alturaDoTerreno(t: Terreno, x: number, z: number): number {
  const r = t.relevo; if (!r) return 0;
  const u = prender((x / t.largura + 0.5) * (r.colunas - 1), [0, r.colunas - 1]), v = prender((z / t.profundidade + 0.5) * (r.linhas - 1), [0, r.linhas - 1]);
  const i = Math.min(r.colunas - 2, Math.floor(u)), j = Math.min(r.linhas - 2, Math.floor(v)), a = u - i, b = v - j, p = r.alturas[j], q = r.alturas[j + 1];
  return (p[i] * (1 - a) + p[i + 1] * a) * (1 - b) + (q[i] * (1 - a) + q[i + 1] * a) * b;
}
/** Terreno com alturas novas em cada ponto da grade. Todo plano no zero vira terreno sem relevo. */
export function comAlturas(t: Terreno, altura: (x: number, z: number, antes: number) => number): Terreno {
  const { relevo, ...liso } = t, base: Relevo = relevo ?? { ...lados(t), alturas: [] };
  const alturas = Array.from({ length: base.linhas }, (_, j) => { const linha = relevo?.alturas[j]; return Array.from({ length: base.colunas }, (_, i) => { const antes = linha?.[i] ?? 0; return cm(prender(altura(xDaColuna(t, base, i), zDaLinha(t, base, j), antes), LIMITES.relevo)); }); });
  return alturas.some((l) => l.some((v) => v !== 0)) ? { ...liso, relevo: { ...base, alturas } } : liso;
}
export const semRelevo = ({ relevo: _, ...t }: Terreno): Terreno => t;

/** Ladeira reta de borda a borda: zero de um lado e desnivel do outro. sobePara usa os nomes dos lados, com a frente embaixo na planta. */
export function inclinar(t: Terreno, desnivel: number, sobePara: Lado): Terreno {
  const parte = { frente: (_: number, z: number) => z / t.profundidade + 0.5, fundo: (_: number, z: number) => 0.5 - z / t.profundidade, direita: (x: number) => x / t.largura + 0.5, esquerda: (x: number) => 0.5 - x / t.largura }[sobePara];
  return comAlturas(semRelevo(t), (x, z) => parte(x, z) * desnivel);
}

export type Pincel = 'subir' | 'baixar' | 'aplainar' | 'alisar';
/** Uma passada do pincel. O efeito some aos poucos até a beirada do raio. alvo: altura que o aplainar busca. */
export function esculpir(t: Terreno, pincel: Pincel, x: number, z: number, raio: number, forca: number, alvo = 0): Terreno {
  const passo = 1, media = (a: number, b: number) => { let s = 0; for (const [u, w] of [[0, 0], [passo, 0], [-passo, 0], [0, passo], [0, -passo]]) s += alturaDoTerreno(t, a + u, b + w); return s / 5; };
  return comAlturas(t, (a, b, antes) => {
    const d = Math.hypot(a - x, b - z) / raio; if (d >= 1) return antes;
    const k = pincel === 'aplainar' ? Math.min(1, (1 - d) * 3) : (1 - d * d) ** 2;
    if (pincel === 'subir') return antes + forca * k; if (pincel === 'baixar') return antes - forca * k;
    return antes + ((pincel === 'aplainar' ? alvo : media(a, b)) - antes) * k;
  });
}
/** Faz um platô num retângulo, com meio metro de sobra para a borda da construção assentar. */
export const aplainar = (t: Terreno, r: Ret, y: number, sobra = 0.5): Terreno => comAlturas(t, (x, z, antes) => (x >= r.x0 - sobra && x <= r.x1 + sobra && z >= r.z0 - sobra && z <= r.z1 + sobra ? y : antes));

/** Muda o tamanho do terreno sem mexer no relevo de onde as peças estão. O que cresce repete a altura da borda. */
export function redimensionar(t: Terreno, novo: Partial<Pick<Terreno, 'largura' | 'profundidade'>>): Terreno {
  const n = { ...semRelevo(t), ...novo }; return t.relevo ? comAlturas(n, (x, z) => alturaDoTerreno(t, prender(x, [-t.largura / 2, t.largura / 2]), prender(z, [-t.profundidade / 2, t.profundidade / 2]))) : n;
}
export function extremos(t: Terreno): [number, number] { if (!t.relevo) return [0, 0]; let a = Infinity, b = -Infinity; for (const l of t.relevo.alturas) for (const v of l) { if (v < a) a = v; if (v > b) b = v; } return [a, b]; }
/** Quanto o terreno sobe por metro andado, na direção mais íngreme. */
export function inclinacaoEm(t: Terreno, x: number, z: number, d = 0.25): number { return t.relevo ? Math.hypot(alturaDoTerreno(t, x + d, z) - alturaDoTerreno(t, x - d, z), alturaDoTerreno(t, x, z + d) - alturaDoTerreno(t, x, z - d)) / (2 * d) : 0; }
