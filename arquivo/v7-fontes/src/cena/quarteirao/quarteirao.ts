import * as T from 'three';
import type { Planta } from '../../sim/planta.ts';
import { type Cenario, criarInterior } from '../cenario.ts';
import { malha } from '../malha.ts';
import { Botijoes } from './botijoes.ts';
import { CarrosNaRua } from './carro.ts';
import { Copas, TAPAM } from './copas.ts';
import { criarChao } from './chao.ts';
import { letreiro, PLACAS } from './letreiros.ts';
import { pintarMoveis } from './objetos.ts';
import { criarParedes, Vidros } from './paredes.ts';

/** Estes têm desenho próprio dentro do boteco ou nas paredes. */
const DO_BOTECO = new Set(['parede', 'balcao', 'geladeira', 'sinuca', 'jukebox', 'vaso', ...TAPAM]);

/** O quarteirão inteiro. O boteco é o mesmo da cena clássica, agora com vizinhos. */
export function criarQuarteirao(planta: Planta): Cenario {
  const grupo = new T.Group(), b = planta.bairro!, boteco = criarInterior(-7.85), vidros = new Vidros(planta.vidros), botijoes = new Botijoes(), copas = new Copas(planta.fixos), carro = new CarrosNaRua();
  grupo.add(criarChao(b, planta.limite), malha(criarParedes(planta, b)), malha(pintarMoveis(planta.fixos, DO_BOTECO)), boteco.grupo, vidros.grupo, botijoes.grupo, copas.grupo, carro.grupo, ...PLACAS.map(letreiro));
  return { grupo, atualizar: (m, selecionado, k) => { boteco.atualizar(m); vidros.atualizar(m); botijoes.atualizar(m); copas.atualizar(m, selecionado ?? -1); carro.atualizar(m, k ?? 1); } };
}
