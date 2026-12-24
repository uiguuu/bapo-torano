import { Palco } from '../cena/palco.ts';
import { medirDesenho, type MedidaDesenho } from './desenho.ts';
import { resumir, type Resumo } from './estatistica.ts';
import { nomeDaPlaca, RelogioGpu } from './gpu.ts';
import { posicionar } from './navegador.ts';
import { type Cena, criarMundo, nomeDaCena, type Plano, PLANO } from './plano.ts';
import { aquecer } from './simulacao.ts';

export interface LadoMedido { triangulos: number; chamadas: number; cpu: Resumo; gpu: Resumo | null; completo: Resumo }
export interface Economia { data: string; placa: string; largura: number; altura: number; rodadas: number; cenas: { cena: string; semEconomia: LadoMedido; comEconomia: LadoMedido; pixel: LadoMedido }[] }
const RODADAS = 6, CENAS: Cena[] = [null, 'ladeira', 'ladeira-perto', 'quarteirao', 250, 1000];

/** A mesma cena congelada sem economia, com economia e em pixel art, em blocos alternados e com a ordem invertida a cada rodada. */
export async function compararEconomia(respiro: () => Promise<void>, avisar: (t: string) => void = () => {}): Promise<Economia> {
  const base = criarMundo(PLANO.semente, null), palco = new Palco(document.createElement('canvas'), base.planta), cenas: Economia['cenas'] = [], plano: Plano = { ...PLANO, lotesDesenho: 6, aquecimentoDesenho: 6 };
  palco.tamanho(plano.largura, plano.altura, 1);
  const gl = palco.render.getContext() as WebGL2RenderingContext, relogio = new RelogioGpu(gl);
  const juntar = (b: MedidaDesenho[]): LadoMedido => { const g = b.flatMap((x) => (x.gpu ? [x.gpu.mediana] : [])); return { triangulos: b[0].triangulos, chamadas: b[0].chamadas, cpu: resumir(b.map((x) => x.cpu.mediana)), gpu: g.length ? resumir(g) : null, completo: resumir(b.map((x) => x.completo.mediana)) }; };
  try {
    for (const cena of CENAS) {
      const m = criarMundo(plano.semente, cena), sem: MedidaDesenho[] = [], com: MedidaDesenho[] = [], pixel: MedidaDesenho[] = [], lados = [sem, com, pixel];
      await aquecer(m, plano.aquecimento, respiro); palco.montar(m); posicionar(palco, m, cena);
      for (let r = 0; r < RODADAS; r++) for (const l of r % 2 ? lados.toReversed() : lados) {
        avisar(`${nomeDaCena(cena)}, bloco ${r + 1} de ${RODADAS}`);
        palco.economia = l !== sem; palco.grossura = l === pixel ? 'medio' : null; l.push(await medirDesenho(palco, m, relogio, plano, respiro));
      }
      cenas.push({ cena: nomeDaCena(cena), semEconomia: juntar(sem), comEconomia: juntar(com), pixel: juntar(pixel) });
    }
    return { data: new Date().toISOString(), placa: nomeDaPlaca(gl), largura: plano.largura, altura: plano.altura, rodadas: RODADAS, cenas };
  } finally { palco.descartar(); }
}
