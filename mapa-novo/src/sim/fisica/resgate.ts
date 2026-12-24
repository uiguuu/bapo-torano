import type { Mundo } from '../mundo.ts';
import type { Limite } from '../planta.ts';
import type { Objeto } from '../tipos.ts';
import { hyp, lim } from '../util.ts';

/**
 * Tira do ar o móvel que ficou preso quicando num vão estreito, entre um vaso e uma parede, por exemplo. Enquanto há algo voando, a rodada não acaba.
 * Ele continua pulando, agora na direção do pedaço de chão livre mais próximo. Os candidatos são fixos no mapa, então cada pulo chega mais perto e o socorro sempre termina.
 */
/** Voando há mais tempo que isto, está preso: um arremesso não passa de dois segundos. */
const PRESO = 3;
const MALHA = 0.25, ALCANCES = [3, 9], FOLGA = 0.08, RITMO = 1.5, PULO = 1.2;

/** Está preso no ar? Garrafa não precisa disto: quebra na primeira batida. Só na vila; os outros mapas têm o socorro deles em objetos.ts. */
export const preso = (m: Mundo, o: Objeto) => !!m.planta.assenta && o.tVoo > PRESO && o.tipo !== 'garrafa';

const encosta = (r: Limite, x: number, z: number, f: number) => x > r.x0 - f && x < r.x1 + f && z > r.z0 - f && z < r.z1 + f;

interface Alvo { x: number; z: number; d: number }
/** Dá para ir reto, sem parede nem vidro inteiro no meio? */
function semBarreira(m: Mundo, o: Objeto, x: number, z: number): boolean {
  if (!m.planta.semParede(o.x, o.z, x, z)) return false;
  const vidros = m.planta.vidros.filter((v, i) => !m.vidros[i].quebrado && v.x0 < Math.max(o.x, x) + 0.1 && v.x1 > Math.min(o.x, x) - 0.1 && v.z0 < Math.max(o.z, z) + 0.1 && v.z1 > Math.min(o.z, z) - 0.1), n = Math.ceil(hyp(x - o.x, z - o.z) / 0.1);
  for (let k = 1; k <= n; k++) if (vidros.some((v) => encosta(v, o.x + ((x - o.x) * k) / n, o.z + ((z - o.z) * k) / n, 0.01))) return false;
  return true;
}
/** O chão livre mais perto, de preferência sem barreira no caminho. */
function chaoLivre(m: Mundo, o: Objeto): Alvo | null {
  const f = o.raio + FOLGA, l = m.planta.limite;
  for (const alcance of ALCANCES) {
    let perto: Alvo | null = null, atras: Alvo | null = null;
    for (let x = Math.ceil((o.x - alcance) / MALHA) * MALHA; x <= o.x + alcance; x += MALHA) for (let z = Math.ceil((o.z - alcance) / MALHA) * MALHA; z <= o.z + alcance; z += MALHA) {
      const d = hyp(x - o.x, z - o.z); if ((perto && d >= perto.d) || x < l.x0 + f || x > l.x1 - f || z < l.z0 + f || z > l.z1 - f) continue;
      const chao = m.chao(x, z); if (chao > o.y + 0.2 || m.planta.fixosPerto(x, z).some((r) => r.h > chao + 0.05 && encosta(r, x, z, f))) continue;
      if (semBarreira(m, o, x, z)) perto = { x, z, d }; else if (!atras || d < atras.d) atras = { x, z, d };
    }
    if (perto ?? atras) return perto ?? atras;
  }
  return null;
}

export function resgatar(m: Mundo, o: Objeto): void {
  const l = m.planta.limite; o.x = lim(o.x, l.x0 + o.raio, l.x1 - o.raio); o.z = lim(o.z, l.z0 + o.raio, l.z1 - o.raio); o.ativo = false;
  const toca = m.planta.fixosPerto(o.x, o.z).filter((r) => o.y < r.h && encosta(r, o.x, o.z, o.raio)); if (!toca.length) return;
  const alvo = chaoLivre(m, o); if (!alvo) return;
  const v = Math.min(RITMO, alvo.d * 4) / (alvo.d || 1); o.vx = (alvo.x - o.x) * v; o.vz = (alvo.z - o.z) * v;
  const apoio = toca.filter((r) => o.y > r.h - 0.35); if (o.vy <= 0 && apoio.length) { o.y = Math.max(...apoio.map((r) => r.h)); o.vy = PULO; o.giro *= -0.6; }
}
