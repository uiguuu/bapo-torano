import { type NomeModelo, pecasDe } from '../cena/modelos/catalogo.ts';
import { Palco } from '../cena/palco.ts';
import type { Mundo } from '../sim/mundo.ts';
import { medirDesenho, type MedidaDesenho } from './desenho.ts';
import { resumir, type Resumo } from './estatistica.ts';
import { nomeDaPlaca, RelogioGpu } from './gpu.ts';
import { criarMundo, type Plano, PLANO } from './plano.ts';
import { aquecer } from './simulacao.ts';

type Variante = 'macio' | 'facetado' | 'facetado com sangue';
export interface LinhaComparada { variante: Variante; triangulos: number; chamadas: number; cpu: Resumo; gpu: Resumo | null; completo: Resumo }
export interface CenaComparada { cena: string; moradores: number; mortos: number; marcas: number; linhas: LinhaComparada[] }
export interface Comparacao { data: string; placa: string; largura: number; altura: number; rodadas: number; porMorador: Record<NomeModelo, number>; cenas: CenaComparada[] }

const RODADAS = 6, VARIANTES: Variante[] = ['macio', 'facetado', 'facetado com sangue'];

/** Triângulos de um morador em pé, de olhos abertos. */
export function triangulosPorMorador(nome: NomeModelo): number {
  const g = pecasDe(nome), t = (p: keyof typeof g) => (g[p].index?.count ?? g[p].getAttribute('position').count) / 3;
  return t('cabeca') + t('olhosAbertos') + t('tronco') + t('bracoE') + t('bracoD') + 2 * t('perna');
}

/** Enche o chão até o limite de marcas e deixa os efeitos de ar terminarem: é o pior caso permanente do sangue. */
function sujar(palco: Palco, m: Mundo): void {
  for (let i = 0; i < 40; i++) { const p = m.pessoas[i % m.pessoas.length]; palco.receber({ tipo: 'morreu', t: m.t, x: p.x, y: 0, z: p.z, a: p.id, b: -1, c: -1, regiao: 0 }, m); }
  for (let i = 0; i < 240; i++) palco.atualizar(m, 1, 1 / 60);
}

/**
 * Compara a aparência antiga com a nova na MESMA cena congelada: mesmos moradores, poses, móveis, luz e câmera.
 * Os blocos se alternam, e a ordem inverte a cada rodada, para a temperatura e o ritmo da placa não favorecerem ninguém.
 */
export async function compararModelos(respiro: () => Promise<void>, avisar: (t: string) => void = () => {}): Promise<Comparacao> {
  const base = criarMundo(PLANO.semente, 'ladeira'), palco = new Palco(document.createElement('canvas'), base.planta), cenas: CenaComparada[] = [];
  const plano: Plano = { ...PLANO, lotesDesenho: 6, aquecimentoDesenho: 6 };
  palco.tamanho(plano.largura, plano.altura, 1);
  const gl = palco.render.getContext() as WebGL2RenderingContext, relogio = new RelogioGpu(gl);
  try {
    for (const carga of ['ladeira', 250, 1000] as const) {
      const m = carga === 'ladeira' ? base : criarMundo(plano.semente, carga), blocos = new Map<Variante, MedidaDesenho[]>(VARIANTES.map((v) => [v, []]));
      await aquecer(m, plano.aquecimento, respiro);
      palco.montar(m); sujar(palco, m);
      for (let r = 0; r < RODADAS; r++) for (const v of r % 2 ? [...VARIANTES].reverse() : VARIANTES) {
        avisar(`${m.pessoas.length} moradores, bloco ${r + 1} de ${RODADAS}: ${v}`);
        palco.sangue = v === 'facetado com sangue'; palco.trocarModelo(v === 'macio' ? 'macio' : 'facetado', m);
        blocos.get(v)!.push(await medirDesenho(palco, m, relogio, plano, respiro));
      }
      cenas.push({
        cena: m.planta.nome, moradores: m.pessoas.length, mortos: m.mortes.length, marcas: palco.marcasDeSangue,
        linhas: VARIANTES.map((variante) => {
          const b = blocos.get(variante)!, gpus = b.flatMap((x) => (x.gpu ? [x.gpu.mediana] : []));
          return { variante, triangulos: b[0].triangulos, chamadas: b[0].chamadas, cpu: resumir(b.map((x) => x.cpu.mediana)), gpu: gpus.length ? resumir(gpus) : null, completo: resumir(b.map((x) => x.completo.mediana)) };
        }),
      });
    }
    return { data: new Date().toISOString(), placa: nomeDaPlaca(gl), largura: plano.largura, altura: plano.altura, rodadas: RODADAS, porMorador: { macio: triangulosPorMorador('macio'), facetado: triangulosPorMorador('facetado') }, cenas };
  } finally { palco.descartar(); }
}
