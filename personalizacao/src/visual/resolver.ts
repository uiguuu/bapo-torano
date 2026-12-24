import type * as T from 'three';
import { geometriaDe, pecaDe } from '../pecas/catalogo.ts';
import { ENCAIXES, type Encaixe, type NomeJunta, type Peca } from '../pecas/tipos.ts';
import type { Visual } from './formato.ts';

/** Uma malha para desenhar: qual geometria, em que junta e com que cores. */
export interface Desenho { chave: string; g: T.BufferGeometry; junta: NomeJunta; cores: [string, string]; encaixe: Encaixe }

/** Peças que aparecem, já resolvido quem esconde quem. A roupa inteira tira a calça de cena; o chapéu fechado tira o cabelo. */
export function aparecem(v: Visual): Map<Encaixe, Peca> {
  const m = new Map<Encaixe, Peca>();
  for (const e of ENCAIXES) { const p = v.pecas[e] && pecaDe(v.pecas[e]!.id); if (p) m.set(e, p); }
  for (const p of [...m.values()]) for (const e of p.ocupa ?? []) m.delete(e);
  if (m.get('chapeu')?.aperta?.tipo === 'tudo') m.delete('cabelo');
  return m;
}

/** O que o jogo precisa saber para vestir alguém. Não cria material nem mexe na cena. */
export function resolver(v: Visual): Desenho[] {
  const saida: Desenho[] = [], m = aparecem(v), aperta = m.get('chapeu')?.aperta;
  for (const [e, p] of m) {
    const escolhidas = v.pecas[e]!.cores, cores = [0, 1].map((i) => escolhidas[i] ?? p.cores[i]?.valor ?? '#ffffff') as [string, string];
    p.partes.forEach((parte, i) => {
      const por = (junta: NomeJunta, lado: 1 | -1 = 1) => saida.push({ ...geometriaDe(p, i, lado, e === 'cabelo' ? aperta : undefined), junta, cores, encaixe: e });
      if (parte.junta === 'bracos') { por('bracoE', 1); por('bracoD', -1); } else if (parte.junta === 'pernas') { por('pernaE'); por('pernaD'); } else por(parte.junta);
    });
  }
  return saida;
}
