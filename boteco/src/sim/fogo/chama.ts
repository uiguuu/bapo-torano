import { calmo, consciente, deitado, noAr, semControle, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { DT } from '../parametros.ts';
import type { Limite } from '../planta.ts';
import { machucar } from '../regras/ferimentos.ts';
import { fugir } from '../regras/fuga.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, hyp, lim } from '../util.ts';

/** Fogo pequeno e com hora para acabar: cada chama tem combustível contado, passa para poucas coisas em volta e apaga sozinha se ninguém vier. */
export interface Chama {
  x: number; y: number; z: number;
  /** De 0 a 1. A água tira daqui. */
  forca: number;
  /** Segundos que ainda tem para queimar. */
  sobra: number;
  /** Quem começou, ou -1, e a quantas chamas está da primeira. */
  autor: number; geracao: number;
  t: number;
}
export const FOGO = {
  /** Máximo ao mesmo tempo e na rodada toda. */
  limite: 9, porRodada: 16, geracoes: 2,
  dura: [28, 46] as [number, number], cresce: 4, morre: 5,
  raio: 0.5, dano: 2.4, susto: 1.4, alcanceDoSusto: 2.6,
  /** Chance por segundo de passar para uma coisa a menos de tantos metros. */
  passa: 0.05, alcance: 1.6,
  doBotijao: 0.75,
} as const;
/** Móveis presos no chão que queimam. */
const DE_MADEIRA = new Set([
  'barraca', 'banca', 'estante-pao', 'gondola', 'quiosque', 'bancada', 'ponto', 'caixa',
  ...[
    'altar', 'banco-igreja', 'bancada-espelho', 'bancada-oficina', 'balcao-bar', 'balcao-cafe', 'bomboniere',
    'carro-alegorico', 'confessionario', 'estante-pao', 'fantasias', 'gondola', 'mesa-bolo', 'mesa-costura',
    'mesa-quermesse', 'orgao', 'poltronas', 'retabulo', 'sinuca', 'sofa'
  ].map((n) => `r:${n}`)
]);

export function acender(m: Mundo, x: number, z: number, autor: number, geracao = 0): boolean {
  if (m.chamas.length >= FOGO.limite || m.contagem.chamas >= FOGO.porRodada || m.chamas.some((c) => hyp(c.x - x, c.z - z) < 0.8)) return false;
  m.contagem.chamas++;
  m.chamas.push({ x, y: m.chao(x, z), z, forca: 0.35, sobra: m.rng.entre(...FOGO.dura), autor, geracao, t: m.t });
  m.evento('incendio', autor, -1, { x, y: m.chao(x, z) + 0.4, z, credito: autor, forca: geracao });
  return true;
}
/** Uma explosão deixou fogo para trás? Carro sempre deixa; botijão, quase sempre. */
export function incendiar(m: Mundo, x: number, z: number, autor: number, raio: number, certo: boolean): void {
  if (!certo && !m.rng.chance(FOGO.doBotijao)) return;
  acender(m, x, z, autor);
  const q = combustivelPerto(m, x, z, raio * 0.7); if (q) acender(m, q.x, q.z, autor, 1);
}

function combustivelPerto(m: Mundo, x: number, z: number, raio: number): { x: number; z: number } | null {
  const lugares = [
    ...m.objetos.filter((o) => FICHAS[o.tipo].queima && o.estado !== 'mao' && o.estado !== 'voando' && o.ocupante < 0).map((o) => ({ x: o.x, z: o.z })),
    ...m.planta.fixosPerto(x, z).filter((f) => DE_MADEIRA.has(f.nome)).map((f) => ({ x: lim(x, f.x0, f.x1), z: lim(z, f.z0, f.z1) })),
  ].filter((o) => dist(o, { x, z }) < raio && m.alcanca(x, z, o.x, o.z) && !m.chamas.some((c) => dist(c, o) < 0.8));
  return lugares.length ? m.rng.um(lugares) : null;
}

export const bloqueioDaChama = (c: Chama): Limite => ({ x0: c.x - 0.3, x1: c.x + 0.3, z0: c.z - 0.3, z1: c.z + 0.3 });

export function cuidarDoFogo(m: Mundo): void {
  for (const c of m.chamas) {
    c.sobra -= DT;
    c.forca = Math.min(c.sobra / FOGO.morre, 1, c.forca + DT / FOGO.cresce);
    if (m.tick % 30 === 0) queimar(m, c);
    if (m.tick % 60 === 0 && c.geracao < FOGO.geracoes && c.forca > 0.7 && m.rng.chance(FOGO.passa * 4)) {
      const q = combustivelPerto(m, c.x, c.z, FOGO.alcance); if (q) acender(m, q.x, q.z, c.autor, c.geracao + 1);
    }
  }
  if (m.chamas.some((c) => c.forca <= 0)) {
    for (const c of m.chamas) if (c.forca <= 0) m.evento('apagou', -1, -1, { x: c.x, y: c.y + 0.3, z: c.z });
    m.chamas = m.chamas.filter((c) => c.forca > 0);
  }
}

/** Quem encosta se chamusca e sai correndo; quem está no chão vai se queimando. */
function queimar(m: Mundo, c: Chama): void {
  for (const p of m.pessoas) {
    if (!vivo(p) || noAr(p) || Math.abs(p.y - c.y) > 0.8) continue;
    const d = dist(p, c);
    if (d < FOGO.raio * (0.6 + c.forca * 0.6) + p.raio) {
      p.afetado = true; m.evento('queimou', p.id, c.autor, { x: p.x, y: p.y + 0.5, z: p.z, credito: c.autor });
      if (!machucar(m, p, FOGO.dano, 'fogo', c.autor)) continue;
      if (consciente(p) && p.estado !== 'fugindo' && !semControle(p) && !deitado(p) && p.papel !== 'bombeiro') correrDoFogo(m, p, c);
    } else if (
      d < FOGO.alcanceDoSusto
        && calmo(p) && p.papel !== 'bombeiro' && m.planta.enxerga(p.x, p.z, c.x, c.z) && m.rng.chance(FOGO.susto * 0.5)
    ) correrDoFogo(m, p, c);
  }
}
const correrDoFogo = (m: Mundo, p: Pessoa, c: Chama) => fugir(m, p, c.autor >= 0 && c.autor !== p.id ? c.autor : -1, c);
