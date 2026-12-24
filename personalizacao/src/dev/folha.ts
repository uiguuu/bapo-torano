// Folha de prova. Só existe no servidor de desenvolvimento: /folha.html#ver=chapeu.palha+cabelo.black,...&angulos=0,45,180&anim=parado&quadro=260&foco=cabeca
import * as T from 'three';
import { Ator } from '../bapinho/animacoes.ts';
import { Elenco } from '../cena/elenco.ts';
import { Luzes } from '../cena/luzes.ts';
import { CATALOGO } from '../pecas/catalogo.ts';
import type { Encaixe } from '../pecas/tipos.ts';
import { original, vestir, type Visual } from '../visual/formato.ts';

const h = new URLSearchParams(location.hash.slice(1)), LADO = Number(h.get('quadro') ?? 240), angulos = (h.get('angulos') ?? '20,140').split(',').map(Number), anims = (h.get('anim') ?? 'parado').split(','), foco = h.get('foco') ?? 'corpo', tempo = Number(h.get('t') ?? 0.7), colunas = Number(h.get('colunas') ?? 8), alto = Number(h.get('alto') ?? 0.25);
const ver = (h.get('ver') ?? 'chapeu').split(',').flatMap((x) => (x in CATALOGO ? CATALOGO[x as Encaixe].map((p) => p.id) : [x]));
const quadros = ver.flatMap((v) => anims.map((a) => ({ v, a })));
const folha = document.getElementById('folha') as HTMLCanvasElement, c2 = folha.getContext('2d')!, w = angulos.length * LADO;
folha.width = Math.min(colunas, quadros.length) * w; folha.height = Math.ceil(quadros.length / colunas) * LADO;
const r = new T.WebGLRenderer({ antialias: true }); r.setSize(LADO, LADO, false); r.setClearColor('#6a9ea0'); r.shadowMap.enabled = true;
const cena = new T.Scene(); cena.add(new Luzes(2).grupo);
const chao = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#e8c79c' })); chao.receiveShadow = true; cena.add(chao);
const m = foco === 'cabeca' ? 0.62 : foco === 'longe' ? 1.25 : 0.88, y = foco === 'cabeca' ? 1.08 : foco === 'pes' ? 0.3 : 0.74, cam = new T.OrthographicCamera(-m, m, m, -m, 0.1, 50); if (foco === 'pes') { cam.zoom = 2; cam.updateProjectionMatrix(); }
quadros.forEach(({ v, a }, n) => {
  const ator = new Ator(0), e = new Elenco([ator]), vis: Visual = original();
  for (const id of v.split(/[+ ]/)) if (id) vis.pecas[id.split('.')[0] as Encaixe] = vestir(id);
  e.vestir(0, vis); ator.tocar(a); ator.assentar(tempo + 4 * ator.animacao.ciclo); e.atualizar(); cena.add(e.grupo);
  const cx = (n % colunas) * w, cy = Math.floor(n / colunas) * LADO;
  angulos.forEach((g, i) => { const t = (g * Math.PI) / 180; cam.position.set(Math.sin(t) * 10, y + 10 * alto, Math.cos(t) * 10); cam.lookAt(0, y, 0); r.render(cena, cam); c2.drawImage(r.domElement, cx + i * LADO, cy); });
  c2.fillStyle = '#0d2b2b'; c2.font = '600 13px sans-serif'; c2.fillText(`${v}${anims.length > 1 ? ' · ' + a : ''}`.slice(0, 80), cx + 6, cy + 15); cena.remove(e.grupo); e.descartar();
});
document.title = 'pronto';
