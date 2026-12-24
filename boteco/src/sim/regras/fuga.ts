import { hostil } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import { aindaEspera, carroParaFugir, embarcar, soltarReserva } from '../volante/embarque.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp, type Ponto } from '../util.ts';
import { acharArma } from './armas.ts';
import { largar, levantar } from './corpo.ts';
import { notaDeFuga, refugioNoBairro } from './rumo.ts';

/** ponto: de onde sair quando o perigo não é uma pessoa. */
export function fugir(m: Mundo, p: Pessoa, de: number, ponto?: Ponto): void {
  levantar(m, p); largar(m, p);
  p.tFuga = 0;
  tomarRumo(m, p, de, ponto);
  if (m.motoristas) { const porta = carroParaFugir(m, p, ponto ?? m.pessoas[de]); if (porta) { p.destX = porta.x; p.destZ = porta.z; } }
  m.contagem.fugas++;
  m.evento('fugiu', p.id, de);
}

/** Escolhe um canto longe do perseguidor, sem passar por ele. */
function tomarRumo(m: Mundo, p: Pessoa, de: number, ponto?: Ponto): void {
  if (p.carona.quer >= 0) soltarReserva(m, p);
  const q = ponto ?? m.pessoas[de], { bairro } = m.planta, melhor = bairro ? refugioNoBairro(m, bairro, p, q) : refugioNoSalao(m, p, q);
  p.destX = melhor.x + m.rng.entre(-0.4, 0.4); p.destZ = melhor.z + m.rng.entre(-0.3, 0.3);
  p.alvo = -1; p.ofensa = null; p.olhando = de; p.tRota = 0; p.gesto = 'nada';
  m.estado(p, 'fugindo');
}

function refugioNoSalao(m: Mundo, p: Pessoa, q: Ponto): Ponto {
  const { refugios } = m.salao(p);
  let melhor = refugios[0], nota = -1e9;
  for (const r of refugios) { const n = notaDeFuga(m, p, q, r, dist(r, p) || 1, r); if (n > nota) { nota = n; melhor = r; } }
  return melhor;
}

export function correr(m: Mundo, p: Pessoa): void {
  const r = m.rng;
  p.tFuga += DT;
  const atras = m.pessoas.find((q) => q.alvo === p.id && hostil(q)) ?? null;
  // Às vezes quem foge pega o que estiver no caminho e devolve.
  const deCarro = p.carona.quer >= 0; if (deCarro && !aindaEspera(m, p)) return tomarRumo(m, p, atras ? atras.id : Math.max(0, p.olhando));
  if (atras && !deCarro && p.tFuga > 1 && m.tick % 40 === p.id % 40 && dist(p, atras) > 2.3 && p.disposicao > 0.3 && r.chance((0.12 + p.coragem * 0.3) * m.ajustes.arremesso)) {
    const o = acharArma(m, p, 1.2);
    if (o) { encarar(p, atras); p.quer = o.id; o.reserva = p.id; m.estado(p, 'buscando'); return; }
  }
  const chegou = irPara(m, p, p.destX, p.destZ, (2.45 + p.agilidade * 0.75) * (p.folego > 25 ? 1 : 0.8), 0.5);
  // Correndo sem sair do lugar, atrás de gente ou de móvel: para ali mesmo em vez de insistir.
  const entalado = m.espalha && p.tEstado > 2.5 && m.tick % 30 === p.id % 30 && hyp(p.mx, p.mz) < 0.006;
  if (!chegou && !entalado && p.tFuga < (m.espalha ? 13 : 8)) return;
  if (deCarro && embarcar(m, p)) return;
  if (atras && dist(p, atras) < 2.4 && m.alcanca(p.x, p.z, atras.x, atras.z)) {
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
