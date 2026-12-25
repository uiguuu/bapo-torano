// Uma pessoa de certo nível contra uma, duas, três e quatro comuns, até um lado cair. Todos com temperamento e força sorteados.
// node testes/apoio/duelo.ts [duelos por conta] [nível]
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { calmo as emPaz, consciente, vivo } from '../../src/sim/estados.ts';
import type { Mundo } from '../../src/sim/mundo.ts';
import { DA_LADEIRA } from '../../src/sim/perfis.ts';
import { DEGRAUS } from '../../src/sim/porrada/nivel.ts';
import type { Pessoa } from '../../src/sim/tipos.ts';
import { dist } from '../../src/sim/util.ts';
import { emParalelo } from './paralelo.ts';
import { calmo } from './rodar.ts';

const LIMITE = 150,
  RAIO = 3;
export interface Duelo {
  nivel: number;
  contra: number;
  semente: number;
}
export type Saida = 'ganhou' | 'perdeu' | 'empatou';

/** Um pedaço de chão plano, sem parede e sem móvel em volta. */
function arena(m: Mundo): { x: number; z: number } {
  const { x0, x1, z0, z1 } = m.planta.limite;
  for (let x = x0 + RAIO; x < x1 - RAIO; x += 0.5)
    for (let z = z0 + RAIO; z < z1 - RAIO; z += 0.5) {
      if (m.objetos.some((o) => o.tipo !== 'garrafa' && dist(o, { x, z }) < RAIO)) continue;
      const roda = Array.from({ length: 16 }, (_, i) => ({ x: x + Math.cos((i * Math.PI) / 8) * RAIO, z: z + Math.sin((i * Math.PI) / 8) * RAIO }));
      if (roda.every((q) => m.passa(x, z, q.x, q.z) && Math.abs(m.chao(q.x, q.z) - m.chao(x, z)) < 0.05)) return { x, z };
    }
  throw new Error('a ladeira não tem lugar para o duelo');
}

export function duelar({ nivel, contra, semente }: Duelo): Saida {
  const m = calmo(semente, { ...DA_LADEIRA, transito: 0, perigos: 0, tiroteio: 0 }),
    c = arena(m),
    n = contra + 1;
  const dentro = m.rng.embaralhar(m.pessoas.filter((p) => p.rodas.em < 0 && p.rodas.empurra < 0)).slice(0, n),
    [eu, ...eles] = dentro;
  // Quem não é do duelo sai de cena, longe dali.
  for (const p of m.pessoas)
    if (!dentro.includes(p)) Object.assign(p, { estado: 'morto', vida: 0, sentadoEm: -1, x: m.planta.limite.x0 + 1, z: m.planta.limite.z0 + 1 });
  for (const o of m.objetos) o.ocupante = -1;
  dentro.forEach((p, i) => {
    const a = (i * Math.PI * 2) / Math.max(2, n),
      d = i ? 1.6 : 0,
      x = c.x + Math.cos(a) * d,
      z = c.z + Math.sin(a) * d,
      y = m.chao(x, z);
    Object.assign(p, { x, z, px: x, pz: z, y, py: y, sentadoEm: -1, estado: 'parado', grupo: i ? 9001 : 9000 });
  });
  eu.nivel = nivel;
  eu.experiencia = DEGRAUS[nivel - 1];
  const chamar = (p: Pessoa, q: Pessoa | undefined) => {
    if (!q || !consciente(q)) return;
    p.alvo = q.id;
    p.causa = 'golpe';
    p.tPerseguindo = 0;
    p.disposicao = Math.max(p.disposicao, 0.6);
    m.estado(p, 'perseguindo');
  };
  const fora = (p: Pessoa) => !vivo(p) || p.estado === 'desmaiado';
  while (m.t < LIMITE) {
    // Quem larga a briga é chamado de volta: o duelo só acaba com um lado no chão.
    if (m.tick % 30 === 0)
      for (const p of dentro) if (emPaz(p)) chamar(p, p === eu ? eles.filter((q) => !fora(q)).sort((a, b) => dist(a, eu) - dist(b, eu))[0] : eu);
    m.passo();
    m.drenar();
    if (fora(eu)) return 'perdeu';
    if (eles.every(fora)) return 'ganhou';
  }
  return 'empatou';
}
/** Parte dos duelos que a pessoa ganhou, de 0 a 1, contra cada número de comuns. */
export async function vitorias(nivel: number, contras: readonly number[], vezes: number): Promise<{ ganhou: number; perdeu: number }[]> {
  const pedidos = contras.flatMap((contra) => Array.from({ length: vezes }, (_, i): Duelo => ({ nivel, contra, semente: i + 1 }))),
    l = await emParalelo<Duelo, Saida>(new URL(import.meta.url), pedidos, { duelos: true }, 4);
  return contras.map((_, k) => {
    const meus = l.slice(k * vezes, (k + 1) * vezes),
      parte = (s: Saida) => meus.filter((x) => x === s).length / vezes;
    return { ganhou: parte('ganhou'), perdeu: parte('perdeu') };
  });
}

if (parentPort && workerData?.duelos) parentPort.postMessage((workerData.itens as Duelo[]).map(duelar));
if (isMainThread && process.argv[1]?.endsWith('duelo.ts')) {
  const [vezes = 200, so = 0] = process.argv.slice(2).map(Number);
  for (const nivel of so ? [so] : [1, 2, 3, 4, 5]) {
    const v = await vitorias(nivel, [1, 2, 3, 4], vezes);
    console.log(
      `nível ${nivel}: ${v.map((x, i) => `contra ${i + 1}, ganha ${(x.ganhou * 100).toFixed(0)}% e perde ${(x.perdeu * 100).toFixed(0)}%`).join('; ')}`
    );
  }
}
