// O Bapinho do jogo, com as mesmas poses, luz e pixel art, visto de frente. Cada pedido vira um PNG com fundo transparente.
import * as T from 'three';
import { Luzes } from '../../../boteco/src/cena/luzes.ts';
import { Moveis } from '../../../boteco/src/cena/moveis.ts';
import { Personagens } from '../../../boteco/src/cena/personagens.ts';
import { MODELO_PADRAO } from '../../../boteco/src/cena/modelos/catalogo.ts';
import { Pixel } from '../../../boteco/src/cena/pixel/pixel.ts';
import { Mundo } from '../../../boteco/src/sim/mundo.ts';
import { CORPO } from '../../../boteco/src/sim/parametros.ts';
import { BOTECO } from '../../../boteco/src/sim/planta.ts';

interface Pedido { nome: string; pose: string; giro: number; alto: number; w: number; h: number; ppm: number; y: number; x?: number; t?: number }
const render = new T.WebGLRenderer({ antialias: true, alpha: true }); render.setPixelRatio(1);
render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap;
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50), luzes = new Luzes(); luzes.enquadrar(BOTECO.limite);

function retratar(r: Pedido): string {
  const m = new Mundo(1), [p, q] = m.pessoas, cadeira = m.objetos.find((o) => o.tipo === 'cadeira')!, garrafa = m.objetos.find((o) => o.tipo === 'garrafa')!;
  for (const x of [p, q]) Object.assign(x, { x: 0, px: 0, z: 0, pz: 0, dir: 0, pdir: 0, dirAlvo: 0, estado: 'parado', gesto: 'nada', sentadoEm: -1, olhando: -1 });
  for (const o of [cadeira, garrafa]) Object.assign(o, { x: -90, px: -90 }); q.x = q.px = -90;
  const mao = (o: typeof cadeira) => { Object.assign(o, { estado: 'mao', reserva: 0, x: 0, px: 0, z: 0, pz: 0, y: CORPO.maos, py: CORPO.maos, rot: 0, prot: 0 }); };
  const poses: Record<string, () => void> = {
    parado: () => {}, comemorando: () => { p.estado = 'comemorando'; }, socando: () => { p.estado = 'golpeando'; p.tEstado = 0.15; p.acao = 'soco'; }, armando: () => { p.estado = 'preparando'; p.dur = p.tEstado = 0.4; p.acao = 'soco'; },
    cadeira: () => { p.estado = 'mirando'; p.dur = 1; p.tEstado = 0.75; mao(cadeira); p.item = 0; }, garrafa: () => { p.estado = 'mirando'; p.dur = 1; p.tEstado = 0.75; mao(garrafa); p.item = 1; }, escudo: () => { p.estado = 'defendendo'; mao(cadeira); p.item = 0; },
    bebendo: () => { p.estado = 'sentado'; p.sentadoEm = 0; p.gesto = 'beber'; p.tGesto = 0.85; Object.assign(cadeira, { x: 0, px: 0, z: 0, pz: 0, rot: 0, prot: 0 }); },
  };
  poses[r.pose](); q.py = q.y; m.pessoas = [p, q]; m.objetos = [cadeira, garrafa]; m.t = r.t ?? 1;
  const gente = new Personagens(2, MODELO_PADRAO), moveis = new Moveis(m.objetos), cena = new T.Scene(); gente.novaRodada(m); cena.add(luzes.grupo, gente.grupo, moveis.grupo);
  for (let i = 0; i < 40; i++) { gente.atualizar(m, 1, 1 / 60); moveis.atualizar(m, 1, 1 / 60, (...x) => gente.maoDireita(...x), { ve: () => true, longe: false }); }
  gente.atualizar(m, 1, 0);
  const { w, h } = r; render.setSize(w, h, false); Object.assign(cam, { left: -w / 2 / r.ppm, right: w / 2 / r.ppm, top: h / 2 / r.ppm, bottom: -h / 2 / r.ppm }); cam.updateProjectionMatrix();
  const alvo = new T.Vector3((r.x ?? 0) * Math.cos(r.giro), r.y, -(r.x ?? 0) * Math.sin(r.giro)); cam.position.set(alvo.x + Math.sin(r.giro) * 10, alvo.y + r.alto, alvo.z + Math.cos(r.giro) * 10); cam.lookAt(alvo);
  const pixel = new Pixel(); pixel.desenhar(render, cena, cam, new T.Group());
  const alvoPx = (pixel as unknown as { desenho: T.WebGLRenderTarget }).desenho, W = alvoPx.width, H = alvoPx.height, cru = new Uint8Array(W * H * 4); render.readRenderTargetPixels(alvoPx, 0, 0, W, H, cru);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, img = x.createImageData(w, h), bx = (W - w) >> 1, by = (H - h) >> 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const de = ((H - 1 - j - by) * W + i + bx) * 4, a = (j * w + i) * 4; for (let k = 0; k < 4; k++) img.data[a + k] = cru[de + k]; }
  x.putImageData(img, 0, 0); pixel.descartar(); gente.descartar(); moveis.descartar(); return c.toDataURL();
}
Object.assign(window, { retratar }); document.title = 'pronto';
