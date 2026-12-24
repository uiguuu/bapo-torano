import { Palco } from '../cena/palco.ts';
import { medirDesenho, type MedidaDesenho } from './desenho.ts';
import { nomeDaPlaca, RelogioGpu } from './gpu.ts';
import { criarMundo, type Plano } from './plano.ts';
import { aquecer, medirSimulacao, type MedidaSimulacao } from './simulacao.ts';

export interface LinhaMedida { cenario: 'boteco' | 'patio'; simulados: number; simulacao: MedidaSimulacao; desenho: MedidaDesenho; combinado: MedidaDesenho; memoriaMB: number | null; geometrias: number; texturas: number }
export interface LinhaSintetica { bonecos: number; desenho: MedidaDesenho }
export interface Medicao { data: string; navegador: string; placa: string; gpuDisponivel: boolean; passoDoRelogioMs: number; plano: Plano; linhas: LinhaMedida[]; sinteticos: LinhaSintetica[] }

/** Volta à fila do navegador sem o atraso mínimo do setTimeout. */
const canal = new MessageChannel();
export const respirar = () => new Promise<void>((ok) => { canal.port1.onmessage = () => ok(); canal.port2.postMessage(0); });
/** Menor diferença que o relógio da página enxerga. */
function passoDoRelogio(): number {
  let menor = Infinity;
  for (let i = 0, a = performance.now(); i < 20; ) { const b = performance.now(); if (b > a) { menor = Math.min(menor, b - a); a = b; i++; } }
  return menor;
}
const memoria = () => { const m = (performance as { memory?: { usedJSHeapSize: number } }).memory; return m ? m.usedJSHeapSize / 1048576 : null; };

/** Bateria completa numa tela própria, de tamanho fixo e sem qualidade dinâmica. O jogo precisa estar parado. */
export async function medirNoNavegador(plano: Plano, avisar: (texto: string) => void): Promise<Medicao> {
  const canvas = document.createElement('canvas'), mundoBase = criarMundo(plano.semente, null), palco = new Palco(canvas, mundoBase.planta);
  palco.tamanho(plano.largura, plano.altura, 1);
  const gl = palco.render.getContext() as WebGL2RenderingContext, relogio = new RelogioGpu(gl), linhas: LinhaMedida[] = [], sinteticos: LinhaSintetica[] = [];
  try {
    for (const carga of [null, ...plano.cargas]) {
      const m = carga === null ? mundoBase : criarMundo(plano.semente, carga), quem = carga === null ? 'boteco com 26' : `pátio com ${carga}`;
      avisar(`Aquecendo ${quem}`); await aquecer(m, plano.aquecimento, respirar);
      palco.montar(m);
      avisar(`Desenho: ${quem}`); const desenho = await medirDesenho(palco, m, relogio, plano, respirar);
      avisar(`Simulação: ${quem}`); const simulacao = await medirSimulacao(m, plano, respirar);
      avisar(`Tudo junto: ${quem}`); const combinado = await medirDesenho(palco, m, relogio, plano, respirar, () => { m.passo(); m.drenar(); });
      const { geometries, textures } = palco.render.info.memory;
      linhas.push({ cenario: m.planta.nome, simulados: m.pessoas.length, simulacao, desenho, combinado, memoriaMB: memoria(), geometrias: geometries, texturas: textures });
    }
    for (const bonecos of plano.sinteticos) {
      avisar(`Só bonecos: ${bonecos}`);
      const m = criarMundo(plano.semente, bonecos); palco.montar(m);
      sinteticos.push({ bonecos, desenho: await medirDesenho(palco, m, relogio, plano, respirar) });
    }
    return { data: new Date().toISOString(), navegador: navigator.userAgent, placa: nomeDaPlaca(gl), gpuDisponivel: relogio.disponivel, passoDoRelogioMs: passoDoRelogio(), plano, linhas, sinteticos };
  } finally { palco.descartar(); }
}
