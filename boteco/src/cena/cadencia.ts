import type { Pessoa } from '../sim/tipos.ts';

/** Segundos entre uma pose e a seguinte: 12 por segundo, como animação desenhada à mão. */
export const CADA = 1 / 12;
/** Quem entra na tela junto não muda de pose junto: espalha o trabalho pelos quadros e a multidão não pisca em bloco. */
export const atrasoInicial = (i: number): number => (1 + (i % 5)) / 60;

/** Movimento rápido demais para 12 quadros, ou preso a algo que anda liso: pelo ar, no carro, sobre rodas, na escada, carregado e quem carrega, e o bombeiro com a mangueira. */
export const semPular = (p: Pessoa): boolean => p.estado === 'voando' || p.estado === 'carregado' || p.estado === 'saltando' || p.estado === 'embarcado'
  || p.carregando >= 0 || p.rola > 0 || p.carona.fase === 'dentro' || p.rodas.em >= 0 || p.rodas.empurra >= 0 || p.papel === 'bombeiro';
