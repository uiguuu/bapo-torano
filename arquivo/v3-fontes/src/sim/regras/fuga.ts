import { hostil } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';
import { acharArma } from './armas.ts';
import { largar, levantar } from './corpo.ts';

export function fugir(m: Mundo, p: Pessoa, de: number): void {
  levantar(m, p); largar(m, p);
  p.tFuga = 0;
  tomarRumo(m, p, de);
  m.contagem.fugas++;
  m.evento('fugiu', p.id, de);
}

/** Escolhe um canto longe do perseguidor, sem passar por ele. */
function tomarRumo(m: Mundo, p: Pessoa, de: number): void {
  const q = m.pessoas[de], refugios = m.salao(p).refugios;
  let melhor = refugios[0], nota = -1e9;
  for (const r of refugios) {
    const dp = dist(r, p) || 1, pq = dist(p, q) || 1;
    const contra = ((r.x - p.x) * (q.x - p.x) + (r.z - p.z) * (q.z - p.z)) / (dp * pq);
    const n = dist(r, q) - dp * 0.45 - Math.max(0, contra) * 5 + m.rng.entre(0, 4) - (dp < 2 ? 6 : 0);
    if (n > nota) { nota = n; melhor = r; }
  }
  p.destX = melhor.x + m.rng.entre(-0.4, 0.4); p.destZ = melhor.z + m.rng.entre(-0.3, 0.3);
  p.alvo = -1; p.ofensa = null; p.olhando = de; p.tRota = 0; p.gesto = 'nada';
  m.estado(p, 'fugindo');
}

export function correr(m: Mundo, p: Pessoa): void {
  const r = m.rng;
  p.tFuga += DT;
  const atras = m.pessoas.find((q) => q.alvo === p.id && hostil(q)) ?? null;
  // Às vezes quem foge pega o que estiver no caminho e devolve.
  if (atras && p.tFuga > 1 && m.tick % 40 === p.id % 40 && dist(p, atras) > 2.3 && p.disposicao > 0.3 && r.chance((0.12 + p.coragem * 0.3) * m.ajustes.arremesso)) {
    const o = acharArma(m, p, 1.2);
    if (o) { encarar(p, atras); p.quer = o.id; o.reserva = p.id; m.estado(p, 'buscando'); return; }
  }
  const chegou = irPara(m, p, p.destX, p.destZ, (2.45 + p.agilidade * 0.75) * (p.folego > 25 ? 1 : 0.8), 0.5);
  if (!chegou && p.tFuga < 8) return;
  if (atras && dist(p, atras) < 2.4) {
    if (p.folego > 25 && p.tFuga < 9 && r.chance(0.65)) return tomarRumo(m, p, atras.id);
    encarar(p, atras); // encurralado
    m.estado(p, 'perseguindo');
    return;
  }
  m.estado(p, 'ofegante', r.entre(2.4, 5));
}

function encarar(p: Pessoa, q: Pessoa): void {
  p.alvo = q.id; p.causa = 'golpe'; p.causadoPor = q.id; p.tPerseguindo = 0;
}
