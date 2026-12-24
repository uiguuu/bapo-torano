import type { Palco } from '../cena/palco.ts';
import type { Mundo } from '../sim/mundo.ts';
import { DT } from '../sim/parametros.ts';
import { resumir, type Resumo } from './estatistica.ts';
import type { RelogioGpu } from './gpu.ts';
import type { Plano } from './plano.ts';

export interface MedidaDesenho {
  /** Preparar e enviar um quadro, no processador. */
  cpu: Resumo;
  /** Trabalho da placa por quadro. null quando o navegador não informa. */
  gpu: Resumo | null;
  /** Do começo do lote até a placa confirmar que terminou, por quadro. */
  completo: Resumo;
  chamadas: number; triangulos: number;
}

/**
 * Desenha lotes de quadros sem esperar o monitor. No fim de cada lote lê um pixel, o que obriga a placa a terminar.
 * antes roda dentro da medida: é nele que a medição combinada avança a simulação.
 */
export async function medirDesenho(palco: Palco, m: Mundo, relogio: RelogioGpu, plano: Plano, respiro: () => Promise<void>, antes: () => void = () => {}): Promise<MedidaDesenho> {
  const gl = palco.render.getContext() as WebGL2RenderingContext, pixel = new Uint8Array(4), n = plano.quadrosPorLote;
  const cpu: number[] = [], gpu: number[] = [], completo: number[] = [];
  const esperarPlaca = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const quadro = () => { antes(); palco.atualizar(m, 1, DT); palco.desenhar(m, DT, false); };
  for (let i = 0; i < plano.aquecimentoDesenho; i++) { quadro(); if (i % 5 === 4) { esperarPlaca(); await respiro(); } }
  for (let l = 0; l < plano.lotesDesenho; l++) {
    esperarPlaca(); relogio.abrir();
    const t0 = performance.now();
    for (let i = 0; i < n; i++) quadro();
    const t1 = performance.now();
    relogio.fechar(); esperarPlaca();
    const t2 = performance.now();
    cpu.push((t1 - t0) / n); completo.push((t2 - t0) / n);
    await respiro();
    const g = relogio.ler();
    if (g !== null) gpu.push(g / n);
  }
  for (let i = 0; i < 20 && relogio.disponivel && gpu.length < plano.lotesDesenho; i++) { await respiro(); const g = relogio.ler(); if (g !== null) gpu.push(g / n); }
  const { calls, triangles } = palco.render.info.render;
  return { cpu: resumir(cpu), gpu: gpu.length >= plano.lotesDesenho / 2 ? resumir(gpu) : null, completo: resumir(completo), chamadas: calls, triangulos: triangles };
}
