import { LOTES } from '../../src/sim/receitas/receitas.ts';
import type { Lado, Pedido, Tipo } from '../../src/sim/receitas/tipos.ts';
import { Rng } from '../../src/sim/rng.ts';

/** Um pedido qualquer que o bairro poderia fazer: tamanho, rua e saídas variados. */
export function pedido(tipo: Tipo, semente: number): Pedido {
  const r = new Rng(semente * 31 + 5), [a, b] = LOTES[tipo], rua: Lado = ['bar', 'igreja', 'cinema', 'samba'].includes(tipo) || r.chance(0.6) ? 'sul' : 'norte', meio = (x: number, y: number) => Math.round(r.entre(x, y) * 2) / 2;
  const outros = (['norte', 'sul', 'leste', 'oeste'] as const).filter((l) => l !== rua && !(tipo === 'bar' && (l === 'norte' || l === 'sul'))), saidas = r.embaralhar([...outros]).slice(0, 1 + r.int(2));
  return { tipo, larg: meio(a[0], b[0]), prof: meio(a[1], b[1]), semente, rua, saidas, janelas: outros.filter((l) => !saidas.includes(l) && r.chance(0.3)), altas: r.chance(0.5) && !saidas.includes('norte') && rua !== 'norte' ? ['norte'] : [] };
}
