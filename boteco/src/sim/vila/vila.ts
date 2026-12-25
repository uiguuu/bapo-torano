import { construir } from '../bairro/construir.ts';
import type { Planta } from '../planta.ts';
import type { VagaDeRodado } from '../rodas/rodado.ts';
import { mobiliar } from './dentro.ts';
import { deFora, FIXOS_DE_FORA } from './fora.ts';
import type { Lugar } from './lotes.ts';
import { botijoesDe, garrafasDe, type Ligar, mesasDe, moveisDe, murosDe, portasDe, salaoDe, soltosDe } from './lugares.ts';
import { BOTIJOES_DE_FORA, GARRAFAS_DE_FORA, MESAS_DE_FORA } from './moveis.ts';
import { FICHAS_DA_VILA } from './moradores.ts';
import { pedacoEm, regioesDe } from './regioes.ts';
import { sortearLugares } from './sorteio.ts';
import { AVENIDA, BEIRAIS, LIMITE, PISOS, RELEVO, RUA2_Z, RUA_Z } from './terreno.ts';

/**
 * Vila São Jorge: o mapa para mil moradores. Duas avenidas, dois níveis de morro e quinze lugares para entrar.
 * O terreno, os lotes e o que fica na rua são sempre os mesmos. Os lugares e o interior de cada um saem da semente da rodada.
 */

const FORA = 0.55,
  dosDoisLados: Ligar = (x, z, eixo) => (
    eixo === 'x' ? [pedacoEm(x, z - FORA), pedacoEm(x, z + FORA)] : [pedacoEm(x - FORA, z), pedacoEm(x + FORA, z)]
  );
/** Vidro que dá para uma queda não é caminho. */
const seNivelado: Ligar = (x, z, eixo) => {
  const [dx, dz] = eixo === 'x' ? [0, FORA] : [FORA, 0];
  return Math.abs(RELEVO.altura(x - dx, z - dz) - RELEVO.altura(x + dx, z + dz)) < 0.36 ? dosDoisLados(x, z, eixo) : [];
};

const via = (dz: number, vagas: number[], rodando: number[]) => ({
  pista: 8.2 + dz, velocidade: 7.6, intervalo: [2, 7] as const, carros: rodando.length + 1, contorno: 9.8 + dz, dz,
  vagas, rodando, folga: 2
});
const VIAS = [via(0, [-37, -11.5, 2.5, 16.5, 38.5], [-36, -14, 4, 27]), via(AVENIDA, [-38.5, -14, 9.6, 23.6, 36], [-30, -8, 16, 38])];
const faixa = (x0: number, z: { z0: number; z1: number }) => ({ x0, x1: x0 + 3.2, ...z });

/** Cadeiras de rodas e carrinhos de quem está na rua. Os do posto e os do mercado vêm com eles. */
const RODADOS: VagaDeRodado[] = [
  { tipo: 'cadeira', x: -20.4, z: 5.5, dir: Math.PI / 2, acompanhada: true },
  { tipo: 'cadeira', x: 27.6, z: 14, dir: Math.PI },
  { tipo: 'cadeira', x: -23, z: -7.6, dir: Math.PI / 2, acompanhada: true },
  ...[[-17.4, 20.2], [-24.6, 20], [-10.4, 23], [23, -7.6]].map(([x, z]) => ({ tipo: 'carrinho' as const, x, z, dir: Math.PI / 2 })),
];
/** Só a primeira meia dúzia: com dois postos ou dois mercados no bairro, o resto da rua não vira estacionamento. */
const DE_LUGAR = 6;

/** A planta de um bairro, com os lugares que a cena precisa conhecer para desenhar. */
export interface PlantaDaVila extends Planta { lugares: readonly Lugar[] }

function montar(semente: number): PlantaDaVila {
  const lugares = sortearLugares(semente),
    [bar, ...vizinhanca] = lugares, salao = salaoDe(bar),
    muros = lugares.map((l) => murosDe(l, dosDoisLados, seNivelado)),
    dentro = lugares.map((l, i) => mobiliar(l, i, muros[i]));
  const rodados = [...RODADOS, ...dentro.flatMap((d) => d.rodados).slice(0, DE_LUGAR)], fora = deFora(muros.flatMap(portasDe), rodados), { x0, x1 } = LIMITE;
  const planta = construir({
    nome: 'vila', limite: LIMITE, moradores: FICHAS_DA_VILA, insiste: { envolvidos: 300, vezes: 3 }, boteco: salao,
    relevo: PISOS, muros: muros.flat(), moveis: [...FIXOS_DE_FORA, ...vizinhanca.flatMap(moveisDe)],
    mesas: [...vizinhanca.flatMap(mesasDe), ...MESAS_DE_FORA],
    garrafas: [...vizinhanca.flatMap(garrafasDe), ...GARRAFAS_DE_FORA],
    soltos: lugares.flatMap(soltosDe),
    botijoes: [...lugares.flatMap(botijoesDe), ...BOTIJOES_DE_FORA], beirais: BEIRAIS,
    paradas: [...dentro.flatMap((d) => d.paradas), ...fora.paradas], equipes: dentro.flatMap((d) => d.equipe ?? []),
    refugios: [...dentro.flatMap((d) => d.refugios), ...fora.refugios], passagens: fora.passagens,
    regioes: regioesDe(lugares),
    ruas: [{ x0, x1, ...RUA_Z }, { x0, x1, ...RUA2_Z }],
    faixas: [
      faixa(-31.2, RUA_Z), faixa(-5.6, RUA_Z), faixa(21.8, RUA_Z), faixa(-24.4, RUA2_Z), faixa(2.6, RUA2_Z), faixa(28, RUA2_Z)
    ],
    vias: VIAS,
    rodados,
    calcadas: [
      { x0: -43, x1: -27, z0: 5, z1: 6 }, { x0: -7, x1: 43, z0: 5, z1: 5.9 }, { x0: -43, x1: 43, z0: 13.2, z1: 14.1 },
      { x0: -43, x1: 43, z0: 29, z1: 30.1 }, { x0: -43, x1: 43, z0: 37.4, z1: 38.4 },
      { x0: -43, x1: -14, z0: -9, z1: -6 }
    ],
  });
  return { ...planta, lugares };
}

/** Guarda os últimos bairros montados: Iniciar, voltar no tempo e repetir a rodada não montam nada de novo. Quem chama nunca muda a planta. */
const GUARDADOS = 2, prontos = new Map<number, PlantaDaVila>();
export function vilaDe(semente: number): PlantaDaVila {
  const s = semente >>> 0, achada = prontos.get(s), planta = achada ?? montar(s); prontos.delete(s); prontos.set(s, planta);
  if (prontos.size > GUARDADOS) prontos.delete(prontos.keys().next().value!);
  return planta;
}
