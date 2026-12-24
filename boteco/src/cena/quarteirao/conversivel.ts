import type { Molde } from '../malha.ts';
import { ferragens } from './objetos.ts';

/** O carro dos moradores: sem capota, para dar para ver quem está dentro de cima e de longe. Mesmo tamanho dos outros, frente para +x. */
export function conversivel(m: Molde, cor: string, faixa: boolean): void {
  const W = 3.6, D = 1.6, F = '#3a2f36', B = '#f0dcb4', P = '#26262c';
  m.macia(cor, W, 0.3, D, 0.1, 0, 0.45, 0).caixa(F, 1.84, 0.04, D - 0.26, -0.22, 0.61, 0); // chassi e assoalho
  m.macia(cor, 1.12, 0.36, D, 0.12, 1.24, 0.72, 0).macia(cor, 0.66, 0.34, D, 0.12, -1.47, 0.72, 0); // capô e porta-malas
  for (const s of [-1, 1]) {
    m.macia(cor, 1.94, 0.3, 0.12, 0.05, -0.2, 0.72, s * (D / 2 - 0.06)).caixa('#d8dde2', 0.16, 0.035, 0.03, 0.1, 0.78, s * (D / 2 + 0.005)); // porta e maçaneta
    m.caixa(P, 0.025, 0.24, 0.02, -0.3, 0.72, s * (D / 2 + 0.004)); // fresta da porta
    for (const x of [0.06, -0.86]) m.macia(B, 0.13, 0.36, 0.52, 0.05, x - 0.1, 0.82, s * 0.37).macia(B, 0.42, 0.1, 0.52, 0.04, x + 0.16, 0.62, s * 0.37); // bancos
    m.caixa('#e8edf0', 0.06, 0.42, 0.06, 0.74, 1.04, s * 0.7);
  }
  m.caixa('#e8edf0', 0.06, 0.06, D - 0.14, 0.72, 1.26, 0).caixa('#bfe3ea', 0.025, 0.1, D - 0.24, 0.75, 0.93, 0); // para-brisa quase só de moldura, para não tapar o rosto
  m.caixa(P, 0.16, 0.12, D - 0.3, 0.66, 0.86, 0).tubo(P, 0.17, 0.17, 0.035, 0.53, 0.93, -0.37, 0, 0, 1.15, 12);
  if (faixa) m.caixa('#fff3e0', 1.06, 0.02, 0.3, 1.24, 0.905, 0).caixa('#fff3e0', 0.6, 0.02, 0.3, -1.47, 0.895, 0);
  ferragens(m, 0, 0, W, D, 1.36);
}
