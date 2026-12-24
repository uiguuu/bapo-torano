// Folha de modelo: o Bapinho em várias poses, vistas de quatro lados. Só existe no servidor de desenvolvimento (/modelo.html).
// Filtre com #poses=parado,sentado, mude o tamanho de cada quadro com &quadro=400 e o modelo com &modelo=macio.
import * as T from 'three';
import { Luzes } from '../cena/luzes.ts';
import { Moveis } from '../cena/moveis.ts';
import { MODELO_PADRAO, MODELOS, type NomeModelo } from '../cena/modelos/catalogo.ts';
import { Personagens } from '../cena/personagens.ts';
import { Mundo } from '../sim/mundo.ts';
import { AGARRAO, CORPO } from '../sim/parametros.ts';
import { BOTECO } from '../sim/planta.ts';
import type { Objeto, Pessoa } from '../sim/tipos.ts';

interface Montagem { m: Mundo; p: Pessoa; q: Pessoa; cadeira: Objeto; garrafa: Objeto }
const POSES: Record<string, (c: Montagem) => void> = {
  parado: () => {},
  andando: ({ p }) => { p.estado = 'andando'; p.vz = 1.2; },
  correndo: ({ p }) => { p.estado = 'perseguindo'; p.vz = 2.8; },
  sentado: ({ p, cadeira }) => { p.estado = 'sentado'; p.sentadoEm = 0; sob(cadeira); },
  bebendo: ({ p, cadeira }) => { p.estado = 'sentado'; p.sentadoEm = 0; p.gesto = 'beber'; p.tGesto = 0.85; sob(cadeira); },
  socando: ({ p }) => { p.estado = 'golpeando'; p.tEstado = 0.15; p.acao = 'soco'; },
  armando: ({ p }) => { p.estado = 'preparando'; p.dur = p.tEstado = 0.4; p.acao = 'soco'; },
  mirandoCadeira: ({ p, cadeira }) => { p.estado = 'mirando'; p.dur = 1; p.tEstado = 0.75; naMao(p, cadeira); },
  mirandoGarrafa: ({ p, garrafa }) => { p.estado = 'mirando'; p.dur = 1; p.tEstado = 0.75; naMao(p, garrafa); p.item = 1; },
  escudo: ({ p, cadeira }) => { p.estado = 'defendendo'; naMao(p, cadeira); },
  carregando: ({ p, q }) => { p.estado = 'agarrando'; p.tEstado = AGARRAO.alcancar + AGARRAO.erguer; p.carregando = 1; q.estado = 'carregado'; q.x = 0; q.y = CORPO.maos; q.queda = Math.PI / 2; },
  fugindo: ({ p }) => { p.estado = 'fugindo'; p.vz = 2.8; },
  caido: ({ p }) => { p.estado = 'caido'; p.dur = 2; p.tEstado = 1; p.queda = Math.PI; },
  tropeco: ({ p }) => { p.estado = 'caido'; p.dur = 2; p.tEstado = 1; p.queda = 0; },
  desmaiado: ({ p }) => { p.estado = 'desmaiado'; p.dur = 9; p.tEstado = 3; p.queda = Math.PI / 2; },
  morto: ({ m, p }) => { p.estado = 'morto'; p.tEstado = 3; p.queda = Math.PI; m.mortes.push({ t: 0, quem: p.id, causa: 'cadeira', autor: -1, quemMaisFeriu: -1 }); },
  comemorando: ({ p }) => { p.estado = 'comemorando'; },
};
const sob = (c: Objeto) => { c.x = c.px = 0; c.z = c.pz = 0; c.rot = c.prot = 0; };
const naMao = (p: Pessoa, o: Objeto) => { o.estado = 'mao'; o.reserva = 0; o.x = o.px = o.z = o.pz = 0; o.y = o.py = CORPO.maos; o.rot = o.prot = 0; p.item = 0; };
const ANGULOS = [0, Math.PI / 4, Math.PI / 2, Math.PI];

const hash = new URLSearchParams(location.hash.slice(1)), LADO = Number(hash.get('quadro') ?? 300);
const pedido = hash.get('modelo') ?? '', MODELO = (pedido in MODELOS ? pedido : MODELO_PADRAO) as NomeModelo;
const nomes = hash.get('poses')?.split(',') ?? Object.keys(POSES);

function montar(nome: string): { grupo: T.Group; quadro: () => void } {
  const m = new Mundo(1), [p, q] = m.pessoas;
  const cadeira = m.objetos.find((o) => o.tipo === 'cadeira')!, garrafa = m.objetos.find((o) => o.tipo === 'garrafa')!;
  for (const x of [p, q]) Object.assign(x, { x: 0, px: 0, z: 0, pz: 0, dir: 0, pdir: 0, dirAlvo: 0, estado: 'parado', gesto: 'nada', sentadoEm: -1, olhando: -1 });
  Object.assign(cadeira, { x: -90, px: -90 }); Object.assign(garrafa, { x: -90, px: -90 });
  q.x = q.px = -90;
  POSES[nome]({ m, p, q, cadeira, garrafa }); q.px = q.x; q.py = q.y;
  m.pessoas = [p, q]; m.objetos = [cadeira, garrafa]; m.t = 1;
  const gente = new Personagens(2, MODELO), moveis = new Moveis(m.objetos), grupo = new T.Group();
  gente.novaRodada(m); grupo.add(gente.grupo, moveis.grupo);
  for (let i = 0; i < 40; i++) { gente.atualizar(m, 1, 1 / 60); moveis.atualizar(m, 1, 1 / 60, (...x) => gente.maoDireita(...x), { ve: () => true, longe: false }); } // deixa as juntas assentarem
  return { grupo, quadro: () => { gente.atualizar(m, 1, 0); } };
}

const folha = document.getElementById('folha') as HTMLCanvasElement, c2 = folha.getContext('2d')!;
folha.width = ANGULOS.length * LADO; folha.height = nomes.length * LADO;
const render = new T.WebGLRenderer({ antialias: true, alpha: true }); render.setSize(LADO, LADO, false);
render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap;
const cena = new T.Scene(), luzes = new Luzes(), cam = new T.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.1, 50);
luzes.enquadrar(BOTECO.limite);
const chao = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#e8c79c' })); chao.receiveShadow = true;
cena.add(luzes.grupo, chao);
nomes.forEach((nome, linha) => {
  const { grupo, quadro } = montar(nome); cena.add(grupo); quadro();
  const alto = nome === 'carregando' || nome.startsWith('mirando');
  ANGULOS.forEach((a, coluna) => {
    const y = alto ? 1.0 : 0.72;
    cam.position.set(Math.sin(a) * 10, y + 1.6, Math.cos(a) * 10); cam.lookAt(0, y, 0); render.render(cena, cam);
    c2.drawImage(render.domElement, coluna * LADO, linha * LADO);
  });
  c2.fillStyle = '#123f33'; c2.fillText(nome, 8, linha * LADO + 16);
  cena.remove(grupo);
});
document.title = 'pronto';
