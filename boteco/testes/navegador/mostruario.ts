import * as T from 'three';
import { Luzes } from '../../src/cena/luzes.ts';
import { erguer } from '../../src/cena/receitas/predio.ts';
import { trechos, vidracas } from '../../src/sim/bairro/construir.ts';
import type { Mesa } from '../../src/sim/planta.ts';
import { criarRelevo } from '../../src/sim/relevo.ts';
import { fazer } from '../../src/sim/receitas/receitas.ts';
import type { Tipo } from '../../src/sim/receitas/tipos.ts';
import { type Lugar } from '../../src/sim/vila/lotes.ts';
import { murosDe } from '../../src/sim/vila/lugares.ts';
import { pedido } from '../apoio/pedido.ts';

const TUDO = { x0: -500, x1: 500, z0: -500, z1: 500 }, PLANO = criarRelevo([{ ...TUDO, y: 0 }], TUDO);
/** Várias saídas da mesma receita lado a lado: #tipo=padaria&de=1&n=12 */
const q = new URLSearchParams(location.hash.slice(1)), tipo = (q.get('tipo') ?? 'padaria') as Tipo, de = Number(q.get('de') ?? 1), n = Number(q.get('n') ?? 12), colunas = Number(q.get('colunas') ?? 4);
const tela = document.getElementById('folha') as HTMLCanvasElement, W = 1920, H = 1080, r = new T.WebGLRenderer({ canvas: tela, antialias: true }); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.setClearColor('#3f7f86');
const cena = new T.Scene(), PASSO = { x: 22, z: 22 }, linhas = Math.ceil(n / colunas);
for (let i = 0; i < n; i++) {
  const p = pedido(tipo, de + i), o = fazer(p), x = (i % colunas) * PASSO.x, z = Math.floor(i / colunas) * PASSO.z, l = { ...p, x0: x - p.larg / 2, x1: x + p.larg / 2, z0: z - p.prof / 2, z1: z + p.prof / 2, x, z, base: 0, atracao: 1, nome: o.nome, obra: o } as unknown as Lugar, muros = murosDe(l, () => [], () => []), g = new T.Group();
  g.add(erguer({ x, z, base: 0, obra: o, paredes: muros.flatMap((m) => trechos(m, PLANO)), vidros: muros.flatMap((m) => vidracas(m, PLANO)) }));
  const vidro = new T.MeshStandardMaterial({ color: '#cfeef2', transparent: true, opacity: 0.3 }); for (const v of muros.flatMap((m) => vidracas(m, PLANO))) { const m = new T.Mesh(new T.BoxGeometry(v.x1 - v.x0, 1.4, v.z1 - v.z0), vidro); m.position.set((v.x0 + v.x1) / 2, 0.74, (v.z0 + v.z1) / 2); g.add(m); }
  const mesa = (a: Mesa) => { const m = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.75, 8), new T.MeshStandardMaterial({ color: '#d8432f' })); m.position.set(x + a.x, 0.375, z + a.z); m.castShadow = true; g.add(m); for (let k = 0; k < a.lugares; k++) { const f = (k / a.lugares) * Math.PI * 2 + 0.4, c = new T.Mesh(new T.BoxGeometry(0.4, 0.45, 0.4), new T.MeshStandardMaterial({ color: '#e0a02c' })); c.position.set(x + a.x + Math.cos(f) * 0.8, 0.22, z + a.z + Math.sin(f) * 0.8); g.add(c); } }; o.mesas.forEach(mesa);
  const chao = new T.Mesh(new T.PlaneGeometry(PASSO.x - 1.5, PASSO.z - 1.5), new T.MeshStandardMaterial({ color: '#cfc6b6' })); chao.rotation.x = -Math.PI / 2; chao.position.set(x, -0.01, z); chao.receiveShadow = true; g.add(chao); cena.add(g);
}
const luz = new Luzes(), a = { x0: -11, x1: (colunas - 1) * PASSO.x + 11, z0: -11, z1: (linhas - 1) * PASSO.z + 11 }; luz.enquadrar(a); cena.add(luz.grupo);
const cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, YAW = 0.36, P = 0.7, alto = Math.max((a.z1 - a.z0) * 0.62 + (a.x1 - a.x0) * 0.24, ((a.x1 - a.x0) * 0.95 + (a.z1 - a.z0) * 0.36) * (H / W)), c = new T.OrthographicCamera((-alto * W) / H / 2, (alto * W) / H / 2, alto / 2, -alto / 2, 0.1, 500), dir = new T.Vector3(Math.sin(YAW) * Math.cos(P), Math.sin(P), Math.cos(YAW) * Math.cos(P));
c.position.set(cx, 0, cz).addScaledVector(dir, 150); c.lookAt(cx, 0, cz); r.render(cena, c); r.render(cena, c); document.title = 'pronto';
