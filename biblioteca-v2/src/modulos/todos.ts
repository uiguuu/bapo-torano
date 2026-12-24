import type { Arquivo, Modulo } from '../base/tipos.ts';
import { academia } from './academia.ts';
import { barComSinuca } from './bar.ts';
import { barbearia } from './barbearia.ts';
import { avulsos } from './elementos.ts';
import { bombeiros } from './bombeiros.ts';
import { delegacia } from './delegacia.ts';
import { hospital } from './hospital.ts';
import { restaurante } from './restaurante.ts';
import { cinema } from './cinema.ts';
import { escolaDeSamba } from './escola-de-samba.ts';
import { hotel } from './hotel.ts';
import { igreja } from './igreja.ts';
import { agenciaBancaria } from './banco.ts';
import { condominio } from './condominio.ts';
import { construcao } from './construcao.ts';
import { estacionamento } from './estacionamento.ts';
import { arenaDeLuta } from './arena-de-luta.ts';
import { eletronicos } from './eletronicos.ts';
import { lavaJato } from './lava-jato.ts';
import { salaoDeFestas } from './salao-de-festas.ts';
import { lojaDeMoveis } from './loja-de-moveis.ts';
import { petShop } from './pet-shop.ts';
import { sorveteria } from './sorveteria.ts';
import { terminalDeOnibus } from './terminal-de-onibus.ts';
import { farmacia } from './farmacia.ts';
import { loterica } from './loterica.ts';
import { oficina } from './oficina.ts';
import { padaria } from './padaria.ts';
import { pizzaria } from './pizzaria.ts';
import { posto } from './posto.ts';
import { supermercado } from './supermercado.ts';

export const estabelecimentos = (): Modulo[] => [padaria(), supermercado(), academia(), posto(), barComSinuca(), oficina(), farmacia(), barbearia(), loterica(), pizzaria(),
  hospital(), delegacia(), bombeiros(), restaurante(),
  hotel(), igreja(), cinema(), escolaDeSamba(),
  agenciaBancaria(), construcao(), condominio(), estacionamento(),
  lavaJato(), salaoDeFestas(), arenaDeLuta(), eletronicos(),
  petShop(), sorveteria(), lojaDeMoveis(), terminalDeOnibus()];
export const arquivo = (modulos: Modulo[]): Arquivo => ({ formato: 'bapo-modulos-1', modulos });
export { avulsos };
