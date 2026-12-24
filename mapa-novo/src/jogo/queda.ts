import type { Mundo } from '../sim/mundo.ts';
import type { Pessoa } from '../sim/tipos.ts';

/** Quem está saindo de um andar para o outro: da mão de quem jogou, passando pela janela, até o chão e um respiro depois. Só lê a rodada. */

/** Quanto o piso da chegada precisa estar abaixo para valer a cena, até quando olhar para a frente no voo, e o respiro no chão. */
const DESNIVEL = 1.6, ADIANTE = 1.1, PASSO = 0.12, RESPIRO = 1.6, NO_MAXIMO = 7, G = 9.8;

/** Pelo impulso de agora, vai parar num andar de baixo? */
export function vaiCair(m: Mundo, p: Pessoa): boolean {
  if (p.estado !== 'voando' || !m.planta.relevo) return false; // sem andares, um voo alto é só um voo
  if (p.y - m.chao(p.x, p.z) > DESNIVEL) return true;
  const g = G * m.ajustes.gravidade, { limite: l } = m.planta;
  for (let t = PASSO; t < ADIANTE; t += PASSO) {
    const x = p.x + p.kx * t, z = p.z + p.kz * t, y = p.y + p.vy * t - (g * t * t) / 2; if (x < l.x0 || x > l.x1 || z < l.z0 || z > l.z1 || !m.planta.semParede(p.x, p.z, x, z)) return false;
    const chao = m.chao(x, z); if (p.y - chao > DESNIVEL) return true; if (y < chao) return false;
  }
  return false;
}

export class Queda {
  private quem = -1; private desde = 0; private pousou = -1;
  limpar(): void { this.quem = -1; }
  /** Quem a câmera deve acompanhar agora, ou null. Um de cada vez: outro só entra quando a consequência deste terminou. */
  olhar(m: Mundo, serve: (p: Pessoa) => boolean = () => true): Pessoa | null {
    if (this.quem >= 0) {
      const p = m.pessoas[this.quem], voando = p?.estado === 'voando';
      if (!p || m.t < this.desde || m.t - this.desde > NO_MAXIMO) this.quem = -1;
      else if (voando) { this.pousou = -1; return p; }
      else { if (this.pousou < 0 || p.rola > 0) this.pousou = m.t; if (m.t - this.pousou < RESPIRO) return p; this.quem = -1; }
    }
    const p = m.pessoas.find((q) => q.estado === 'voando' && serve(q) && vaiCair(m, q)); if (!p) return null;
    this.quem = p.id; this.desde = m.t; this.pousou = -1; return p;
  }
}
