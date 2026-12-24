/** Medidas aceitas no editor e nos arquivos. Quem lê arquivo e quem desenha campo usa os mesmos números. */
export const LIMITES = {
  arquivo: 12_000_000,
  terreno: [8, 200], coordenada: [-500, 500],
  area: [0.5, 200], edificio: [2, 60], alturaEdificio: [2.4, 12],
  porta: [0.9, 6], portasPorEdificio: 24,
  itens: 3000, modulos: 400, trajetos: 30,
  modulo: [0.1, 100], pecas: 3000, pecasNoTotal: 150_000, portasDeModulo: 60, pontos: 400,
  texto: 60, id: 80,
} as const;
export const PAREDE = 0.2;
/** Corpo do Bapinho no jogo: raio e altura. É com ele que os trajetos são testados. */
export const PEDESTRE = { raio: 0.28, altura: 1.38, degrau: 0.15, passo: 1.3 } as const;

/** Décimo de milímetro: tira a sujeira das contas sem mexer no que a pessoa escreveu. */
export const arredondar = (v: number): number => { const r = Math.round(v * 1e4) / 1e4; return r === 0 ? 0 : r; };
export const prender = (v: number, [a, b]: readonly [number, number]): number => Math.min(b, Math.max(a, v));
