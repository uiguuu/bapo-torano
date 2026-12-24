import type { Acao, Evento } from '../../sim/tipos.ts';
import type { Marcas } from './marcas.ts';
import type { Particulas } from './particulas.ts';

/** O contato na briga nova: o tamanho da estrela diz o peso, e as lascas e o suor saem na direção do golpe. */
const SUOR = ['#ffffff', '#cfeeff'], FAISCA = ['#ffffff', '#ffd23f'], MADEIRA = ['#f5f0e2', '#f3b92f', '#d9422f'], POEIRA = ['#e9d8b4', '#f7ecd2'];

export function pancada(e: Evento, forca: number, piso: number, amassar: (id: number, forca: number, golpe?: Acao) => void, marcas: Marcas, p: Particulas): void {
  const pesado = forca >= 0.9, vai = Math.sin(e.dir ?? 0), vem = Math.cos(e.dir ?? 0), v = 1.2 + forca * 2.2;
  amassar(e.b, forca, e.golpe); marcas.estourar(e.x, e.y, e.z, 0.35 + forca * 0.95, 0.1 + forca * 0.09);
  p.soltar(e.x, e.y, e.z, { n: pesado ? 7 : 3, cores: pesado ? SUOR : FAISCA, vel: 1.8 + forca, dur: 0.4, tam: 0.75, dx: vai * v, dz: vem * v });
  if (e.golpe === 'cadeirada') p.soltar(e.x, e.y, e.z, { n: 9, cores: MADEIRA, vel: 3, dur: 7, tam: 0.8, pousa: true, dx: vai, dz: vem });
  if (pesado) { p.soltar(e.x + vai * 0.3, piso + 0.06, e.z + vem * 0.3, { n: 6, cores: POEIRA, vel: 1.7, dur: 0.5, dx: vai * 1.6, dz: vem * 1.6 }); if (forca >= 1.1) marcas.onda(e.x, e.z, 0.8, 0.26); }
}
