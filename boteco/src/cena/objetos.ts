import type * as T from 'three';
import type { Objeto, TipoObjeto } from '../sim/tipos.ts';
import { Molde } from './malha.ts';

/** O desenho de cada tipo de objeto. O que ele faz na briga está em sim/objetos/fichas.ts; como ele se mexe na tela, em moveis.ts. */
export interface Desenho {
  /** Uma forma por variante de cor, de pé e apoiada no chão. leve é a de longe. */
  formas: (leve: boolean) => T.BufferGeometry[];
  variante: (o: Objeto) => number;
  /** Meia altura, o ponto em torno do qual a peça gira, e a altura desse ponto com ela tombada no chão. */
  meio: number; tombado: number;
  /** Quanto deita ao tombar: 1 é um quarto de volta. */
  deita: number;
  /** Erguido por cima da cabeça com as duas mãos, ou na mão direita. */
  segura: 'duas-maos' | 'uma-mao';
  /** Solta lascas ao acertar alguém; tamanho da onda ao cair no chão, ou 0; tamanho da sombra no ar. */
  lascas: boolean; onda: number; sombra: number;
}

function geoCadeira(cor: string, leve: boolean): T.BufferGeometry {
  const m = new Molde(leve);
  m.macia(cor, 0.44, 0.05, 0.42, 0.02, 0, 0.42, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.tubo(cor, 0.028, 0.02, 0.43, x * 0.18, 0.21, z * 0.17, z * 0.06, 0, -x * 0.06, 8);
  m.macia(cor, 0.44, 0.1, 0.04, 0.02, 0, 0.83, -0.22, -0.12);
  for (let i = 0; i < 4; i++) m.caixa(cor, 0.05, 0.36, 0.025, -0.16 + i * 0.107, 0.63, -0.2, -0.12);
  for (const x of [-1, 1])
    m.macia(cor, 0.045, 0.04, 0.36, 0.015, x * 0.22, 0.6, -0.02).tubo(cor, 0.018, 0.018, 0.19, x * 0.22, 0.51, 0.13, 0, 0, 0, 6);
  return m.geometria();
}
function geoMesa(cor: string, claro: string, leve: boolean): T.BufferGeometry {
  const m = new Molde(leve);
  m.macia(cor, 0.86, 0.06, 0.86, 0.025, 0, 0.72, 0).macia(claro, 0.5, 0.012, 0.5, 0.005, 0, 0.752, 0, 0, Math.PI / 4);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.tubo(cor, 0.035, 0.028, 0.7, x * 0.34, 0.35, z * 0.34, z * 0.05, 0, -x * 0.05, 8);
  return m.geometria();
}
function geoGarrafa(cor: string, rot: string, leve: boolean): T.BufferGeometry {
  return new Molde(leve).tubo(cor, 0.055, 0.06, 0.24, 0, 0.12, 0, 0, 0, 0, 12).tubo(cor, 0.024, 0.052, 0.08, 0, 0.28, 0, 0, 0, 0, 12)
    .tubo(cor, 0.022, 0.024, 0.09, 0, 0.36, 0, 0, 0, 0, 10).tubo('#f7d25a', 0.028, 0.028, 0.025, 0, 0.41, 0, 0, 0, 0, 10)
    .tubo(rot, 0.061, 0.063, 0.1, 0, 0.13, 0, 0, 0, 0, 12).geometria();
}
/** Deitado no chão, com a barra de lado. */
function geoHalter(leve: boolean): T.BufferGeometry {
  const m = new Molde(leve).tubo('#c3ccd2', 0.028, 0.028, 0.3, 0, 0.1, 0, 0, 0, Math.PI / 2, 8);
  for (const x of [-1, 1]) {
    m.tubo('#2b2f36', 0.105, 0.105, 0.12, x * 0.16, 0.1, 0, 0, 0, Math.PI / 2, 6);
    m.tubo('#59616b', 0.06, 0.06, 0.02, x * 0.228, 0.1, 0, 0, 0, Math.PI / 2, 6);
  }
  return m.geometria();
}

export const DESENHOS: Readonly<Record<TipoObjeto, Desenho>> = {
  mesa: {
    formas: (l) => [geoMesa('#f3b92f', '#d9422f', l), geoMesa('#d9422f', '#f7d9a0', l), geoMesa('#f5f0e2', '#3a8fb5', l)],
    variante: (o) => o.mesa % 3,
    meio: 0.4, tombado: 0.44, deita: 1.06, segura: 'duas-maos', lascas: false, onda: 0, sombra: 1.2,
  },
  cadeira: {
    formas: (l) => [geoCadeira('#f5f0e2', l), geoCadeira('#f3b92f', l), geoCadeira('#d9422f', l)],
    variante: (o) => (o.mesa + 1) % 3,
    meio: 0.4, tombado: 0.25, deita: 1, segura: 'duas-maos', lascas: true, onda: 0.7, sombra: 1.2,
  },
  halter: {
    formas: (l) => [geoHalter(l)], variante: () => 0,
    meio: 0.1, tombado: 0.1, deita: 0, segura: 'duas-maos', lascas: false, onda: 0.8, sombra: 0.7,
  },
  garrafa: {
    formas: (l) => [geoGarrafa('#7a4318', '#fff1c9', l), geoGarrafa('#2f7d47', '#ffffff', l)],
    variante: (o) => o.id % 2,
    meio: 0.2, tombado: 0.2, deita: 1, segura: 'uma-mao', lascas: false, onda: 0, sombra: 0.55,
  },
};
