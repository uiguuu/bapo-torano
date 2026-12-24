// Medições no navegador, chamadas por testes/medir.mjs. Só existe no servidor de desenvolvimento.
import * as T from 'three';
import { Ator } from '../bapinho/animacoes.ts';
import { Elenco } from '../cena/elenco.ts';
import { Luzes } from '../cena/luzes.ts';
import { DISTANCIAS, Rua } from '../cena/rua.ts';
import { TODAS } from '../pecas/catalogo.ts';
import { original, vestir, type Visual } from '../visual/formato.ts';
import { dado, sortear, sortearVarios } from '../visual/sorteio.ts';

const tela = document.getElementById('c') as HTMLCanvasElement, r = new T.WebGLRenderer({ canvas: tela, antialias: true }); r.shadowMap.enabled = true; const gl = r.getContext() as WebGL2RenderingContext, UM = new Uint8Array(4);
/** Obriga a placa a terminar o quadro, para o tempo valer. */
const terminar = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, UM);
const meio = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return { mediana: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2) }; };

/** A rua inteira em 1920×1080: nus, vestidos por sorteio e o pior caso, em que ninguém repete a combinação de peças pesadas. */
function custo(): unknown {
  r.setSize(1920, 1080, false); const rua = new Rua(), n = rua.elenco.atores.length, saida: Record<string, unknown> = {}, dose = dado(9), caso = (nome: string, v: (i: number) => Visual) => {
    for (let i = 0; i < n; i++) rua.elenco.vestir(i, v(i)); rua.distancia = 'bairro'; const js: number[] = [], total: number[] = [];
    for (let q = 0; q < 150; q++) { const t0 = performance.now(); rua.avancar(1 / 60, 1 / 60); rua.enquadrar(1920, 1080, 0, 0); r.info.reset(); r.render(rua.cena, rua.cam); const t1 = performance.now(); terminar(); if (q > 30) { js.push(t1 - t0); total.push(performance.now() - t0); } }
    saida[nome] = { moradores: n, js: meio(js), quadro: meio(total), chamadasComSombra: r.info.render.calls, triangulosComSombra: r.info.render.triangles, ...rua.elenco.contar() };
  };
  caso('nus', () => original()); caso('sorteados', () => sortear(dose)); const pesadas = ['cabelo.dreads', 'oculos.coracao', 'bigode.barbona', 'roupa.dolma', 'calca.refletiva', 'sapato.chuteira', 'extra.violao']; caso('todos com as peças mais pesadas', () => ({ nome: '', pecas: Object.fromEntries(pesadas.map((id) => [id.split('.')[0], vestir(id)])) }));
  const t: number[] = []; for (let i = 0; i < 60; i++) { const v = sortear(dose), a = performance.now(); rua.elenco.vestir(i, v); rua.elenco.atualizar(); t.push(performance.now() - a); } saida['trocar um visual (ms)'] = meio(t); return saida;
}

const ALTURAS = { bairro: DISTANCIAS.bairro, briga: DISTANCIAS.briga } as const, LADO_BAIRRO = 64;
/** Fotografa um morador do ângulo do jogo, do tamanho que ele tem em 1080p, sobre asfalto. */
class Retrato {
  private ator = new Ator(0); private e = new Elenco([this.ator]); private cena = new T.Scene(); private cam: T.OrthographicCamera; private lado: number;
  constructor(altura: number, lado = LADO_BAIRRO) { this.lado = lado; const m = (lado * altura) / 1080 / 2; this.cam = new T.OrthographicCamera(-m, m, m, -m, 0.1, 40); this.cam.position.set(Math.sin(0.36) * Math.cos(0.7), Math.sin(0.7), Math.cos(0.36) * Math.cos(0.7)).multiplyScalar(20); this.cam.position.y += 0.7; this.cam.lookAt(0, 0.7, 0); this.cena.background = new T.Color('#585666'); this.cena.add(new Luzes(2, 512).grupo, this.e.grupo); }
  tirar(v: Visual, anim = 'parado', giro = 0): Uint8Array { r.setSize(this.lado, this.lado, false); this.e.vestir(0, v); this.ator.tocar(anim); this.ator.assentar(0.8); this.e.grupo.rotation.y = giro; this.e.atualizar(); r.render(this.cena, this.cam); const p = new Uint8Array(this.lado * this.lado * 4); gl.readPixels(0, 0, this.lado, this.lado, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; }
}
const dif = (a: Uint8Array, b: Uint8Array, i: number) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]);
/** Quantos pixels a peça muda no bairro inteiro, somando frente e costas, e que parte do corpo é isso. */
function legibilidade(): unknown {
  const c = new Retrato(ALTURAS.bairro), VAZIO = 45, giros = [0.36, 0.36 + Math.PI], nus = giros.map((g) => c.tirar(original(), 'parado', g)), corpo = nus.map((n) => { let k = 0; for (let i = 0; i < n.length; i += 4) if (Math.hypot(n[i] - n[0], n[i + 1] - n[1], n[i + 2] - n[2]) > VAZIO) k++; return k; });
  return { pixelsDoCorpo: corpo, pecas: Object.fromEntries(TODAS.map((p) => { const v = original(); v.pecas[p.encaixe] = vestir(p.id); return [p.id, giros.map((g, j) => { const f = c.tirar(v, 'parado', g); let k = 0; for (let i = 0; i < f.length; i += 4) if (dif(f, nus[j], i) > VAZIO) k++; return k; })]; })) };
}
/** Dá para achar a pessoa de novo? Compara só cor por altura (não a silhueta exata), com o morador em outra pose e virado para outro lado. */
function identidade(): unknown {
  const N = 96, dose = dado(2026), vs = sortearVarios(N, dose), FAIXAS = 10; let LADO = 64;
  const assinatura = (p: Uint8Array) => { const s = new Float32Array(FAIXAS * 4); let base = LADO, topo = 0; const e = (i: number) => Math.hypot(p[i] - p[0], p[i + 1] - p[1], p[i + 2] - p[2]) > 30; for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) if (e((y * LADO + x) * 4)) { base = Math.min(base, y); topo = Math.max(topo, y); }
    for (let y = base; y <= topo; y++) for (let x = 0; x < LADO; x++) { const i = (y * LADO + x) * 4; if (!e(i)) continue; const f = Math.min(FAIXAS - 1, Math.floor(((y - base) / (topo - base + 1)) * FAIXAS)) * 4; s[f] += p[i]; s[f + 1] += p[i + 1]; s[f + 2] += p[i + 2]; s[f + 3]++; } for (let f = 0; f < s.length; f += 4) if (s[f + 3]) { s[f] /= s[f + 3]; s[f + 1] /= s[f + 3]; s[f + 2] /= s[f + 3]; } return s; };
  const longe = (a: Float32Array, b: Float32Array) => { let t = 0; for (let f = 0; f < a.length; f += 4) t += Math.hypot(a[f] - b[f], a[f + 1] - b[f + 1], a[f + 2] - b[f + 2]); return t / FAIXAS; }, saida: Record<string, unknown> = {};
  for (const [nome, altura] of Object.entries(ALTURAS)) {
    LADO = nome === 'bairro' ? LADO_BAIRRO : 200; const c = new Retrato(altura, LADO), refs = vs.map((v) => assinatura(c.tirar(v, 'parado', 0.36))); let vizinhos: number[] = []; refs.forEach((a, i) => { let m = 1e9; refs.forEach((b, j) => { if (i !== j) m = Math.min(m, longe(a, b)); }); vizinhos.push(m); }); vizinhos = vizinhos.sort((a, b) => a - b);
    const nus = assinatura(c.tirar(original(), 'parado', 0.36)), nu2 = assinatura(c.tirar(original(), 'andando', 1.1)), achar: Record<string, string> = {}, vistas: [string, string, number][] = [['andando, virado 45°', 'andando', 0.36 + Math.PI / 4], ['conversando, de perfil', 'conversando', 0.36 + Math.PI / 2], ['andando, de costas', 'andando', 0.36 + Math.PI]];
    for (const [rotulo, anim, g] of vistas) { let certo = 0; vs.forEach((v, i) => { const a = assinatura(c.tirar(v, anim, g)); let m = 1e9, quem = -1; refs.forEach((b, j) => { const d = longe(a, b); if (d < m) { m = d; quem = j; } }); if (quem === i) certo++; }); achar[rotulo] = `${certo} de ${N}`; }
    saida[nome] = { alturaDoBapinhoEmPixels: Math.round((1.38 * Math.cos(0.7) * 1080) / altura), diferencaEntreOsDoisMaisParecidos: +vizinhos[0].toFixed(1), diferencaMedianaAoMaisParecido: +vizinhos[N >> 1].toFixed(1), diferencaDoMesmoEmOutraPose: +longe(nus, nu2).toFixed(1), reconhecidosPelaCor: achar };
  }
  return saida;
}
Object.assign(window, { medir: { custo, legibilidade, identidade } }); document.title = 'pronto';
