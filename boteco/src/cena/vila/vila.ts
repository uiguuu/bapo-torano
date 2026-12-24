import * as T from 'three';
import type { Limite, Planta, Ret } from '../../sim/planta.ts';
import { DE_RECEITA } from '../../sim/vila/lugares.ts';
import { ALTO, ARRIMOS } from '../../sim/vila/terreno.ts';
import type { PlantaDaVila } from '../../sim/vila/vila.ts';
import { type Cenario, deUmaVez, type Montagem } from '../cenario.ts';
import { Balas } from '../ladeira/balas.ts';
import { Fogo } from '../ladeira/fogo.ts';
import { DA_LADEIRA } from '../ladeira/objetos.ts';
import { arrimo, casario } from '../ladeira/paredes.ts';
import { Rodados } from '../ladeira/rodados.ts';
import { malha, Molde } from '../malha.ts';
import { Botijoes } from '../quarteirao/botijoes.ts';
import { CarrosNaRua } from '../quarteirao/carro.ts';
import { Copas, TAPAM } from '../quarteirao/copas.ts';
import { letreiro } from '../quarteirao/letreiros.ts';
import { pintarMoveis } from '../quarteirao/objetos.ts';
import { type DeVidro, deVidro, Vidros } from '../quarteirao/paredes.ts';
import { erguer } from '../receitas/predio.ts';
import { DA_VILA } from './objetos.ts';
import { criarTerreno } from './terreno.ts';

/** A Vila São Jorge: o terreno e o que fica ao ar livre são daqui; cada lugar se desenha sozinho a partir da sua receita. */
const dentro = (l: Limite, r: Limite) => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1; };

/** Cada barraca da feira com a sua lona, e a banca aberta para a praça. Para a simulação continuam sendo barraca e banca. */
const vestido = (r: Ret, i: number): Ret => (r.nome === 'barraca' ? { ...r, nome: `barraca-${i % 6}` } : r.nome === 'banca' ? { ...r, nome: 'banca-jornal' } : r);

/** Muro embaixo do bar e da barbearia: portas de aço e janelas de quem mora ali. Só pintura, ninguém entra. */
function porao(m: Molde): void {
  const z = 4.37, aco = (x: number, w: number, h: number, cor: string) => { m.caixa('#7a6a58', w + 0.2, h + 0.1, 0.05, x, h / 2, z).caixa(cor, w, h, 0.07, x, h / 2, z); for (let k = 0.18; k < h; k += 0.2) m.caixa('#ffffff', w - 0.06, 0.025, 0.075, x, k, z); };
  aco(-2.8, 1.9, 1.95, '#5fa3a0'); aco(1.2, 1.7, 1.95, '#d98a4a'); aco(9.4, 2, 1.95, '#c46a58');
  for (const x of [-0.8, 4, 7.2]) m.caixa('#7a4022', 0.8, 1.7, 0.08, x, 0.85, z).bola('#e9b44c', 0.05, x + 0.28, 0.85, z + 0.06); for (const x of [2.8, 5.6, -4]) m.caixa('#7a4022', 0.9, 0.7, 0.06, x, 1.9, z).caixa('#9fd3e3', 0.76, 0.56, 0.08, x, 1.9, z).caixa('#7a4022', 0.05, 0.56, 0.1, x, 1.9, z);
  m.caixa('#1f8f8a', 15.8, 0.14, 0.06, 3.3, ALTO - 0.16, z);
}

/** O que muda de uma rodada para outra: os lugares, as vidraças e os botijões. */
function* montarLugares(planta: PlantaDaVila, vidro: DeVidro): Montagem {
  const grupo = new T.Group(), vidros = new Vidros(planta.vidros, vidro), botijoes = new Botijoes(); grupo.add(vidros.grupo, botijoes.grupo);
  for (const l of planta.lugares) { grupo.add(erguer({ x: l.x, z: l.z, base: l.base, obra: l.obra, paredes: planta.bairro!.paredes.filter((r) => dentro(l, r)), vidros: planta.vidros.filter((v) => dentro(l, v)) })); yield; }
  return { grupo, atualizar: (mundo) => { vidros.atualizar(mundo); botijoes.atualizar(mundo); } };
}

export function* montarVila(planta: Planta): Montagem {
  const grupo = new T.Group(), copas = new Copas(planta.fixos, planta.relevo), carros = new CarrosNaRua(), rodados = new Rodados(), fogo = new Fogo(), balas = new Balas(), m = new Molde(), fora = planta.fixos.filter((r) => r.nome !== 'parede' && !r.nome.startsWith(DE_RECEITA));
  for (const r of ARRIMOS) arrimo(m, r); for (const r of fora) if (r.nome === 'casario') casario(m, r); porao(m); yield;
  const vidro = deVidro(), ficam = new Set(Object.values(vidro)); let lugares: Cenario = yield* montarLugares(planta as PlantaDaVila, vidro);
  const terreno = criarTerreno(planta); yield;
  const moveis = malha(pintarMoveis(fora.map(vestido), new Set(['arrimo', 'guarda-corpo', 'casario', ...TAPAM]), planta.relevo, { ...DA_LADEIRA, ...DA_VILA })); yield;
  const nome = letreiro({ texto: 'VILA SÃO JORGE', x: -36.6, y: 1.65, z: 28.7, w: 9.5, h: 1.7, fundo: '#e8dcc6', tinta: '#1f6f8a', borda: '#e8dcc6', sombra: '#e9b44c' });
  grupo.add(terreno, malha(m.geometria()), moveis, nome, lugares.grupo, copas.grupo, carros.grupo, rodados.grupo, fogo.grupo, balas.grupo);
  return {
    grupo,
    trocar: (nova, soltar) => { soltar(lugares.grupo, ficam); lugares = deUmaVez(montarLugares(nova as PlantaDaVila, vidro)); grupo.add(lugares.grupo); },
    atualizar: (mundo, selecionado, k) => { lugares.atualizar(mundo); copas.atualizar(mundo, selecionado ?? -1); carros.atualizar(mundo, k ?? 1); rodados.atualizar(mundo, k ?? 1); fogo.atualizar(mundo, k ?? 1); balas.atualizar(mundo, k ?? 1); },
  };
}
