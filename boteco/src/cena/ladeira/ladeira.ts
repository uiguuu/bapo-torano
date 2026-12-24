import * as T from 'three';
import { BAR_X } from '../../sim/ladeira/moveis.ts';
import { ALTO, LIMITE } from '../../sim/ladeira/terreno.ts';
import type { Planta } from '../../sim/planta.ts';
import { criarInterior, type Montagem } from '../cenario.ts';
import { malha, Molde } from '../malha.ts';
import { Botijoes } from '../quarteirao/botijoes.ts';
import { CarrosNaRua } from '../quarteirao/carro.ts';
import { Copas, TAPAM } from '../quarteirao/copas.ts';
import { letreiro, type Placa } from '../quarteirao/letreiros.ts';
import { pintarMoveis } from '../quarteirao/objetos.ts';
import { Vidros } from '../quarteirao/paredes.ts';
import { Fogo } from './fogo.ts';
import { DA_LADEIRA } from './objetos.ts';
import { pintarParedes } from './paredes.ts';
import { Rodados } from './rodados.ts';
import { Balas } from './balas.ts';
import { Vida } from './vida.ts';
import { criarTerreno } from './terreno.ts';

/** Estes têm desenho próprio: dentro do bar, nas paredes ou nas copas que ficam transparentes. */
const A_PARTE = new Set(['parede', 'balcao', 'geladeira', 'sinuca', 'jukebox', 'vaso', 'arrimo', 'guarda-corpo', 'casario', ...TAPAM]);
const LESTE = Math.PI / 2, FUNDO = -4.83;
const PLACAS: Placa[] = [
  { texto: 'PADARIA DO ALTO', x: -18.2, y: ALTO + 2.25, z: FUNDO, w: 4, h: 0.6, fundo: '#8c2f1d', tinta: '#ffe9b8', borda: '#ffd45e', sombra: '#5a1a10' },
  { texto: 'BAR DA LAJE', x: 8.9, y: 2.52, z: 4.4, w: 3.4, h: 0.62, fundo: '#14513f', tinta: '#fff3d0', borda: '#ffd45e', sombra: '#c8362a' },
  { texto: 'LADEIRA\nDA ENCRENCA', x: -5.7, y: 2.62, z: 4.38, w: 3, h: 0.8, fundo: '#e8dcc6', tinta: '#c8362a', borda: '#e8dcc6', sombra: '#e9b44c' },
  { texto: 'OFICINA DO TONHÃO', x: LIMITE.x0 - 0.13, y: ALTO + 2.1, z: 20, w: 4.2, h: 0.62, fundo: '#2f5d8c', tinta: '#fff3d0', borda: '#ffd45e', giro: LESTE },
  { texto: 'SONHO  8\nPINGADO  6', x: LIMITE.x0 - 0.13, y: ALTO + 1.75, z: 0.4, w: 1.6, h: 0.9, fundo: '#26332c', tinta: '#ffe28a', borda: '#c98248', giro: LESTE },
];
/** Letras pintadas no piso, viradas para quem assiste. */
const NO_CHAO: Placa[] = [
  { texto: 'MERCADINHO', x: 17.9, y: 0.02, z: 15.1, w: 2.6, h: 0.5, fundo: '#c8362a', tinta: '#fff3d0', borda: '#ffd45e' },
];

/** O bairro no morro: bar no andar de cima, rua descendo, escadaria, feira na rampa e praça no pé. */
export function* montarLadeira(planta: Planta): Montagem {
  const grupo = new T.Group(), bar = criarInterior(null); yield;
  const vidros = new Vidros(planta.vidros), botijoes = new Botijoes(), copas = new Copas(planta.fixos, planta.relevo), carros = new CarrosNaRua(); yield;
  const rodados = new Rodados(), fogo = new Fogo(), balas = new Balas(), vida = new Vida(), m = new Molde(); yield;
  bar.grupo.position.set(BAR_X, ALTO, 0);
  pintarParedes(m, planta); const paredes = malha(m.geometria()); yield;
  const terreno = criarTerreno(planta); yield;
  const moveis = malha(pintarMoveis(planta.fixos, A_PARTE, planta.relevo, DA_LADEIRA)); yield;
  const chao = NO_CHAO.map((p) => { const t = letreiro(p); t.rotation.set(-Math.PI / 2, 0, 0); t.receiveShadow = true; return t; });
  grupo.add(terreno, paredes, moveis, bar.grupo, vidros.grupo, botijoes.grupo, copas.grupo, carros.grupo, rodados.grupo, fogo.grupo, balas.grupo, vida.grupo, ...PLACAS.map(letreiro), ...chao);
  return { grupo, atualizar: (mundo, selecionado, k) => { bar.atualizar(mundo); vidros.atualizar(mundo); botijoes.atualizar(mundo); copas.atualizar(mundo, selecionado ?? -1); carros.atualizar(mundo, k ?? 1); rodados.atualizar(mundo, k ?? 1); fogo.atualizar(mundo, k ?? 1); balas.atualizar(mundo, k ?? 1); vida.atualizar(mundo); } };
}
