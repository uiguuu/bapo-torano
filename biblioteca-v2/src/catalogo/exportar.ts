import type { Arquivo, Modulo } from '../base/tipos.ts';

/** Tira tudo que o contrato bapo-modulos-1 não exige. */
const enxugar = (m: Modulo): Modulo => ({
  id: m.id, nome: m.nome, largura: m.largura, profundidade: m.profundidade,
  pecas: m.pecas.map(({ tipo, x, y, z, largura, altura, profundidade, cor, solido }) => ({ tipo, x, y, z, largura, altura, profundidade, cor, solido })),
  portas: m.portas.map(({ x, z, largura }) => ({ x, z, largura })), pontos: m.pontos.map(({ x, z, uso }) => ({ x, z, uso })),
});
export const exportar = (modulos: Modulo[], minimo: boolean): string => JSON.stringify({ formato: 'bapo-modulos-1', modulos: minimo ? modulos.map(enxugar) : modulos } satisfies Arquivo);
export function baixar(nome: string, texto: string): void {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
