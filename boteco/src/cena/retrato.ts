import * as T from 'three';
import { Mundo } from '../sim/mundo.ts';
import { CORPO } from '../sim/parametros.ts';
import type { Objeto, Pessoa } from '../sim/tipos.ts';
import { Luzes } from './luzes.ts';
import { MODELO_PADRAO } from './modelos/catalogo.ts';
import { Moveis } from './moveis.ts';
import { Personagens } from './personagens.ts';
import { Pixel } from './pixel/pixel.ts';

interface Cena { m: Mundo; p: Pessoa; cadeira: Objeto; garrafa: Objeto }
const naMao = (o: Objeto) => { Object.assign(o, { estado: 'mao', reserva: 0, x: 0, px: 0, z: 0, pz: 0, y: CORPO.maos, py: CORPO.maos, rot: 0, prot: 0 }); };
/** As mesmas poses da rodada, paradas para a foto. */
const POSES = {
  parado: () => {},
  comemorando: ({ p }) => { p.estado = 'comemorando'; },
  socando: ({ p }) => { Object.assign(p, { estado: 'golpeando', tEstado: 0.15, acao: 'soco' }); },
  garrafa: ({ p, garrafa }) => { Object.assign(p, { estado: 'mirando', dur: 1, tEstado: 0.75, item: 1 }); naMao(garrafa); },
  escudo: ({ p, cadeira }) => { p.estado = 'defendendo'; p.item = 0; naMao(cadeira); },
  bebendo: ({ p, cadeira }) => { Object.assign(p, { estado: 'sentado', sentadoEm: 0, gesto: 'beber', tGesto: 0.85 }); Object.assign(cadeira, { x: 0, px: 0, z: 0, pz: 0, rot: 0, prot: 0 }); },
  apagado: ({ m, p }) => { m.mortes.push({ t: 0, quem: p.id, causa: 'cadeira', autor: -1, quemMaisFeriu: -1 }); p.vida = 0; },
} satisfies Record<string, (c: Cena) => void>;
export type PoseDeFoto = keyof typeof POSES;
/** giro é para que lado ele olha, em radianos; alto, quanto a câmera olha de cima; ppm, pixels por metro; y, a altura do meio da foto. */
export interface Foto { pose: PoseDeFoto; w: number; h: number; ppm: number; y: number; giro?: number; alto?: number }

/** Fotografa o Bapinho do jogo, com o modelo, a luz e o pixel art da rodada, para os cartazes. Um estúdio só, montado uma vez, e cada foto é guardada: trocar de rodada não cria nada na placa. */
export class Estudio {
  private render: T.WebGLRenderer;
  private cena = new T.Scene();
  private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  private pixel = new Pixel();
  private luzes = new Luzes(512);
  private prontas = new Map<string, HTMLCanvasElement>();
  constructor(render: T.WebGLRenderer) { this.render = render; this.cena.add(this.luzes.grupo); this.luzes.enquadrar({ x0: -8, x1: 8, z0: -5, z1: 5 }); }

  /** A janela mudou de tamanho: as fotos antigas não servem mais. */
  esquecer(): void { this.prontas.clear(); }
  foto(f: Foto): HTMLCanvasElement {
    const chave = JSON.stringify(f), pronta = this.prontas.get(chave); if (pronta) return pronta;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(f.w)); c.height = Math.max(1, Math.round(f.h));
    c.getContext('2d')!.putImageData(new ImageData(this.fotografar(f, c.width, c.height), c.width, c.height), 0, 0); this.prontas.set(chave, c); return c;
  }

  private fotografar({ pose, giro = 0, alto = 1.2, ppm, y }: Foto, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
    const m = new Mundo(1), [p, q] = m.pessoas, cadeira = m.objetos.find((o) => o.tipo === 'cadeira')!, garrafa = m.objetos.find((o) => o.tipo === 'garrafa')!;
    for (const x of [p, q]) Object.assign(x, { x: 0, px: 0, z: 0, pz: 0, dir: 0, pdir: 0, dirAlvo: 0, estado: 'parado', gesto: 'nada', sentadoEm: -1, olhando: -1 });
    for (const o of [cadeira, garrafa, q]) Object.assign(o, { x: -90, px: -90 });
    (POSES[pose] as (c: Cena) => void)({ m, p, cadeira, garrafa }); m.pessoas = [p, q]; m.objetos = [cadeira, garrafa]; m.t = 1;
    const gente = new Personagens(2, MODELO_PADRAO), moveis = new Moveis(m.objetos), tudo = { ve: () => true, longe: false }; gente.novaRodada(m); this.cena.add(gente.grupo, moveis.grupo);
    for (let i = 0; i < 40; i++) { gente.atualizar(m, 1, 1 / 60); moveis.atualizar(m, 1, 1 / 60, (...x) => gente.maoDireita(...x), tudo); }
    const { cam } = this, l = w / 2 / ppm, a = h / 2 / ppm; Object.assign(cam, { left: -l, right: l, top: a, bottom: -a }); cam.updateProjectionMatrix(); cam.position.set(Math.sin(giro) * 10, y + alto, Math.cos(giro) * 10); cam.lookAt(0, y, 0);
    const r = this.pixel.retratar(this.render, this.cena, cam, w, h);
    this.cena.remove(gente.grupo, moveis.grupo); gente.descartar(); moveis.descartar(); return r;
  }
}
