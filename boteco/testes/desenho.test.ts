// O desenho mais leve: o Bapinho simples tem o mesmo corpo que o inteiro, e a folha de sombra acompanha a câmera sem ficar mudando de lugar.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { Camera } from '../src/cena/camera.ts';
import { Luzes } from '../src/cena/luzes.ts';
import { pecasDe } from '../src/cena/modelos/catalogo.ts';
import type { Pecas } from '../src/cena/modelos/modelo.ts';
import { LADEIRA } from '../src/sim/ladeira/ladeira.ts';
import type { Planta } from '../src/sim/planta.ts';
import { vilaDe } from '../src/sim/vila/vila.ts';

const triangulos = (p: Pecas) => (Object.entries(p) as [keyof Pecas, T.BufferGeometry][]).filter(([n]) => n !== 'olhosFechados' && n !== 'olhosMortos').reduce((s, [n, g]) => s + (g.getAttribute('position').count / 3) * (n === 'perna' ? 2 : 1), 0);

test('o Bapinho simples tem as mesmas peças, no mesmo lugar e do mesmo tamanho, com menos da metade dos triângulos', () => {
  const inteiro = pecasDe('facetado'), simples = pecasDe('facetado', true);
  assert.deepEqual(Object.keys(simples).sort(), Object.keys(inteiro).sort());
  for (const nome of Object.keys(inteiro) as (keyof Pecas)[]) {
    const caixa = (g: T.BufferGeometry) => new T.Box3().setFromBufferAttribute(g.getAttribute('position') as T.BufferAttribute), a = caixa(inteiro[nome]), b = caixa(simples[nome]);
    if (nome.startsWith('olhos')) b.min.z = a.min.z; // o olho simples não tem espessura; o fundo do inteiro fica escondido dentro da cabeça
    for (const e of ['x', 'y', 'z'] as const) for (const [p, q] of [[a.min, b.min], [a.max, b.max]]) assert.ok(Math.abs(p[e] - q[e]) < 0.03, `${nome}: ${e} foi de ${p[e].toFixed(3)} para ${q[e].toFixed(3)}`); // menos de meio pixel de longe
    for (const at of ['position', 'normal', 'color']) assert.ok(simples[nome].getAttribute(at), `${nome} sem ${at}`);
  }
  assert.ok(triangulos(simples) < triangulos(inteiro) * 0.42, `${triangulos(inteiro)} → ${triangulos(simples)}`);
  assert.equal(pecasDe('macio', true), pecasDe('macio'), 'modelo sem forma simples usa a inteira');
});

function olhar(planta: Planta): { luzes: Luzes; ver: (x: number, z: number, altura: number) => void; metros: () => number } {
  const luzes = new Luzes(), camera = new Camera(planta); camera.tamanho(1920, 1080); luzes.enquadrar(planta.limite);
  return { luzes, ver: (x, z, altura) => { camera.enquadrar(); if (altura) camera.focar(x, z, altura); camera.quadro(30, { x: 0, y: 0 }); luzes.acompanhar(camera.cam); }, metros: () => luzes.sol.shadow.camera.right };
}
/** Um ponto do chão cai dentro da folha de sombra? */
function coberto(luzes: Luzes, x: number, y: number, z: number): boolean {
  const c = luzes.sol.shadow.camera; luzes.sol.updateMatrixWorld(); luzes.sol.target.updateMatrixWorld(); c.position.setFromMatrixPosition(luzes.sol.matrixWorld); c.lookAt(new T.Vector3().setFromMatrixPosition(luzes.sol.target.matrixWorld)); c.updateMatrixWorld();
  const p = new T.Vector3(x, y, z).project(c); return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1;
}

test('na ladeira a folha de sombra cobre o mapa inteiro e nunca se mexe', () => {
  const { luzes, ver, metros } = olhar(LADEIRA), antes = luzes.versao;
  for (const [x, z, a] of [[0, 0, 0], [-20, 2, 6], [18, 20, 9], [0, 8, 16]]) { ver(x, z, a); assert.equal(metros(), 27); }
  assert.equal(luzes.versao, antes); assert.equal(luzes.sol.shadow.radius, 3);
});

test('na vila a sombra de perto é tão nítida quanto na ladeira, e cobre tudo que a câmera vê', () => {
  const { luzes, ver, metros } = olhar(vilaDe(1));
  for (let x = -40; x <= 40; x += 8) for (let z = -24; z <= 48; z += 8) for (const a of [6, 12, 16, 24, 34, 0]) {
    ver(x, z, a); if (a && a <= 14) assert.equal(metros(), 27, `com ${a} m na tela`);
    if (a) for (const y of [0, 4]) assert.ok(coberto(luzes, x, y, z), `${x}, ${z} com ${a} m`);
  }
  ver(0, 0, 0); const l = vilaDe(1).limite; for (const x of [l.x0, l.x1]) for (const z of [l.z0, l.z1]) assert.ok(coberto(luzes, x, 0, z), 'os cantos do mapa também');
});

test('a câmera andando devagar muda a folha poucas vezes, e sempre de pixel em pixel', () => {
  const { luzes, ver, metros } = olhar(vilaDe(1)); ver(-30, 10, 12); const antes = luzes.versao, base = luzes.sol.target.position.clone(); let quadros = 0;
  for (let x = -30; x <= 30; x += 0.05) { ver(x, 10, 12); quadros++; } // 20 segundos de passeio a 3 m/s
  assert.ok(luzes.versao - antes <= 6, `${luzes.versao - antes} vezes em ${quadros} quadros`); assert.equal(metros(), 27);
  const { sol } = luzes, lado = new T.Vector3().setFromMatrixColumn(new T.Matrix4().lookAt(sol.position, sol.target.position, new T.Vector3(0, 1, 0)), 0), andou = sol.target.position.clone().sub(base).dot(lado) / (54 / 2048);
  assert.ok(Math.abs(andou - Math.round(andou)) < 1e-6, `andou ${andou} pixels da folha`);
  const parada = luzes.versao; for (let i = 0; i < 200; i++) ver(10, 10, 17.5 + Math.sin(i / 5) * 1.5); assert.ok(luzes.versao - parada <= 2, 'aproximar e afastar em volta do mesmo ponto não fica trocando');
});
