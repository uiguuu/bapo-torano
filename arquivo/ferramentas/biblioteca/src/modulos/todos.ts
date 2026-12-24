import type { Arquivo, Modulo } from '../base/tipos.ts';
import { academia } from './academia.ts';
import { barComSinuca } from './bar.ts';
import { barbearia } from './barbearia.ts';
import { avulsos } from './elementos.ts';
import { farmacia } from './farmacia.ts';
import { loterica } from './loterica.ts';
import { oficina } from './oficina.ts';
import { padaria } from './padaria.ts';
import { pizzaria } from './pizzaria.ts';
import { posto } from './posto.ts';
import { supermercado } from './supermercado.ts';

export const estabelecimentos = (): Modulo[] => [padaria(), supermercado(), academia(), posto(), barComSinuca(), oficina(), farmacia(), barbearia(), loterica(), pizzaria()];
export const arquivo = (modulos: Modulo[]): Arquivo => ({ formato: 'bapo-modulos-1', modulos });
export { avulsos };
