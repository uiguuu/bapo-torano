import * as T from 'three';
import type { Passo, Resultado } from '../analise/trajeto.ts';
import { MURETA, CABINE } from '../analise/solidos.ts';
import { alturaDaPeca, alturaNoLance, alturasDe, andarDe, lanceDe, type Alturas } from '../modelo/alturas.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, contem, ehChao, paraDentro, pegada, retDoTerreno, unir } from '../modelo/geometria.ts';
import { dentroDaMancha, ehMancha, manchas } from '../modelo/manchas.ts';
import { extremos } from '../modelo/relevo.ts';
import type { Item, Ligacao, Mapa, Ret } from '../modelo/tipos.ts';
import { Bapinho } from './bapinho.ts';
import { Camera } from './camera.ts';
import { ALTURA_RUA, ALTURA_TERRENO, desenharChao, ehDoChao, placaDoItem, TERRENO_EM_RELEVO } from './chao.ts';
import type { Modo } from './construcoes.ts';
import { estaFechado } from './edificio.ts';
import { normal } from './forro.ts';
import { Fantasma } from './fantasma.ts';
import { Molde } from './molde.ts';
import { Pecas, soltar, virar } from './pecas.ts';
import { Pixel, type Grossura } from './pixel/pixel.ts';

/** O que um raio da tela encontrou. id nulo: só o chão do terreno, ou nada. */
export interface Toque3D { id: string | null; x: number; y: number; z: number }

/** A prévia 3D. Só lê o mapa; refaz apenas o que mudou e só desenha quando algo muda ou alguém anda. */
export class Palco {
  readonly camera = new Camera();
  andando = true;
  /** Avisa quem desenha por cima, com a câmera já no lugar. */
  aoDesenhar: () => void = () => {};
  private render: T.WebGLRenderer; private cena = new T.Scene(); private sol = new T.DirectionalLight('#ffedcf', 2.5);
  private chao = new T.Group(); private pecas = new Pecas(); private rotas = new T.Group(); private fantasma = new Fantasma();
  private alt: Alturas | null = null; private baixos: Item[] = []; private escadas: Ligacao[] = []; private pisos = '';
  private mapa: Mapa | null = null; private terreno: unknown = null; private bapinhos: Bapinho[] = []; private pixel: Pixel | null = null;
  private pedido = 0; private largura = 0; private alto = 0; private relogio = 0; private ultimo = 0;

  constructor(tela: HTMLCanvasElement) {
    this.render = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.03; this.sol.shadow.radius = 3;
    this.cena.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target, this.chao, this.pecas.grupo, this.rotas, this.fantasma.grupo);
    tela.addEventListener('webglcontextrestored', () => this.pedir());
  }
  tamanho(w: number, h: number): void {
    if (w === this.largura && h === this.alto) return;
    this.largura = w; this.alto = h; this.render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.render.setSize(w, h, false); this.camera.tamanho(w, h); this.pedir();
  }
  enquadrar(r?: Ret | null): void {
    if (this.mapa) { const m = this.mapa, [a, b] = extremos(m.terreno), q = r ?? retDoTerreno(m); let alto = Math.max(3, b + 3); if (!this.alt!.plano) for (const p of this.alt!.plataformas) if (contem(q, p.item.x, p.item.z)) alto = Math.max(alto, p.base + p.pisos * p.pe); this.camera.enquadrar(q, alto, Math.min(0, a)); } this.virou();
  }

  get modo(): Modo { return this.pecas.modo; }
  get andar(): number { return this.pecas.andar; }
  get so(): boolean { return this.pecas.so; }
  /** Que piso das construções está aberto, e se aparece sozinho. */
  verAndar(n: number, so: boolean): void { this.pecas.andar = n; this.pecas.so = so; if (this.mapa) this.montar(this.mapa); }
  mudarModo(m: Modo): void { this.pecas.modo = m; if (this.mapa) this.montar(this.mapa); }
  /** null: desenho liso. Com grossura: o mesmo efeito de pixel art do jogo, só na cena. */
  get grossura(): Grossura | null { return this.pixel?.grossura ?? null; }
  set grossura(g: Grossura | null) { if (!g) { this.pixel?.descartar(); this.pixel = null; } else { this.pixel ??= new Pixel(); this.pixel.grossura = g; } this.pedir(); }
  refazerPlacas(): void { this.pecas.esquecerEdificios(); if (this.mapa) this.montar(this.mapa); }
  /** Chamar depois de girar a câmera: troca quais paredes ficam baixas. */
  virou(): void { if (this.mapa && this.modo === 'abertas') this.construir(this.mapa); this.pedir(); }

  montar(mapa: Mapa): void {
    const antes = this.mapa; this.mapa = mapa; this.alt = alturasDe(mapa); this.baixos = mapa.itens.filter((i) => ehDoChao(i) || (i.tipo === 'modulo' && !i.andar)); this.escadas = this.alt.plano ? [] : mapa.itens.filter((i) => i.tipo === 'ligacao' && !i.andar && i.forma !== 'elevador') as Ligacao[];
    // Com altura, o terreno também muda quando uma construção ou escada muda de lugar: ele é cortado embaixo delas.
    const pisos = this.alt.plano ? '' : JSON.stringify([this.alt.plataformas.map((p) => [p.r, p.base]), mapa.itens.filter((i) => i.tipo === 'ligacao').map((i) => [i, this.alt!.de(i)])]);
    const chao = (m: Mapa | null) => m?.itens.filter(ehChao) ?? [], a = chao(antes), b = chao(mapa);
    if (this.terreno !== mapa.terreno || pisos !== this.pisos || a.length !== b.length || a.some((x, i) => x !== b[i])) {
      soltar(this.chao, true); this.chao.clear(); this.chao.add(desenharChao(mapa));
      if (this.terreno !== mapa.terreno) this.iluminar(retDoTerreno(mapa)); this.terreno = mapa.terreno; this.pisos = pisos;
    }
    this.construir(mapa); this.pedir();
  }
  private construir(mapa: Mapa): void { this.pecas.giro = this.camera.giro; this.pecas.construir(mapa, this.pousar); }
  private pousar = (o: T.Object3D, i: Item): void => { 
    const a = this.alt!, solto = i.tipo === 'movel' || (i.tipo === 'modulo' && !a.plataforma(i.id) && !a.plano); o.position.set(i.x, i.tipo === 'movel' ? this.piso(i.x, i.z, andarDe(i)) : a.plano ? 0 : a.de(i), i.z);
    // Carro e faixa tombam com a ladeira; o resto fica de pé.
    const c = i.tipo === 'movel' ? itemDoCatalogo(i.movel) : undefined, t = this.mapa!.terreno; virar(o, i, solto && t.relevo && !andarDe(i) && (c?.veiculo || c?.chao) && !a.plataformaEm(i.x, i.z) ? normal(t, i.x, i.z, Math.max(c.largura, c.profundidade) / 3) : null);
  };
  private iluminar(l: Ret): void {
    const c = this.sol.shadow.camera, meio = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) / 2 + 3, longe = Math.max(1.5, meio / 10);
    this.sol.position.set(9, 15, 8).multiplyScalar(longe); this.sol.target.position.set(0, 0, 0);
    Object.assign(c, { left: -meio, right: meio, top: meio, bottom: -meio, near: 1, far: 45 * longe }); c.updateProjectionMatrix();
  }

  /** Altura do chão num ponto, do jeito que está desenhado: calçada e piso de casa no nível deles, rua e terreno um dedo abaixo. Sem andar, vale o que se está olhando. */
  piso = (x: number, z: number, andar = this.pecas.andar): number => {
    const a = this.alt; if (!a) return 0;
    if (andar) { const s = a.ate(x, z, andar); if (s.andar) return s.y + 0.004; }
    const p = a.plataformaEm(x, z); if (p) return p.base + 0.004;
    for (const l of this.escadas) if (contem(pegada(l, this.mapa!), x, z)) return alturaNoLance(l, lanceDe(l, this.mapa!), paraDentro(l, x, z)[1]) + 0.004;
    const y = a.terreno(x, z); let dy = this.mapa!.terreno.relevo ? TERRENO_EM_RELEVO : ALTURA_TERRENO;
    for (const i of this.baixos) {
      if (!contem(pegada(i, this.mapa!), x, z)) continue; if (!ehMancha(i)) { if (i.tipo !== 'rua') return y + 0.004; dy = ALTURA_RUA + 0.006; continue; }
      const m = manchas(i).filter((q) => dentroDaMancha(q.poli, x, z)); if (m.some((q) => q.classe === 'calcada')) return y + 0.01; if (m.length) dy = ALTURA_RUA + (i.tipo === 'cruzamento' ? 0.012 : 0.006);
    }
    return y + dy;
  };
  /** Quanto a peça sobe do chão, do jeito que está desenhada agora. */
  topo(i: Item): number {
    const mapa = this.mapa!;
    if (i.tipo === 'edificio') { const n = i.andares ?? 1, terraco = i.telhado === 'terraco'; if (estaFechado(i, this.pecas)) return i.altura * n + (terraco ? MURETA : 0.1); const k = Math.min(this.andar, n); return k === n ? i.altura * n + MURETA : i.altura * k + (this.modo === 'cortadas' ? 1.36 : i.altura + 0.1); }
    if (i.tipo === 'ligacao') { const k = lanceDe(i, mapa); return i.forma === 'elevador' ? Math.max(0, k.sobe) + CABINE : Math.max(0.1, k.sobe); }
    return i.tipo === 'modulo' ? Math.max(0.3, ...(acharModulo(mapa, i.modulo)?.pecas ?? []).map((p) => p.y + p.altura / 2)) : i.tipo === 'movel' ? alturaDaPeca(i) + 0.05 : 0.05;
  }
  /** Altura em que o contorno da peça é desenhado. */
  baseDe(i: Item): number { return i.tipo === 'edificio' || i.tipo === 'modulo' || i.tipo === 'ligacao' ? (this.alt?.plano === false ? alturasDe(this.mapa!).de(i) : 0) : this.piso(i.x, i.z, andarDe(i)); }
  get plano(): boolean { return this.alt?.plano ?? true; }
  naMao(f: { item: Item; serve: boolean } | null): void { if (this.mapa && this.fantasma.mostrar(f, this.mapa, (i, m) => (ehDoChao(i) ? placaDoItem(i, m) : this.pecas.desenhar(i, m)), (o, i) => { if (!ehDoChao(i)) this.pousar(o, i); })) this.pedir(); }

  mostrarRotas(rs: readonly Resultado[], cores: readonly string[]): void {
    soltar(this.rotas, true); this.rotas.clear(); this.bapinhos = [];
    rs.forEach((r, k) => {
      if (r.pontos.length < 2) return;
      const m = new Molde(), cor = r.chega ? cores[k % cores.length] : '#d8352a';
      const chao = (p: Passo) => p.y ?? this.piso(p.x, p.z, 0);
      for (const p of aCada(r.pontos, 0.5)) m.por(new T.CylinderGeometry(0.09, 0.09, 0.02, 8), cor, p.x, chao(p) + 0.03, p.z);
      const f = r.pontos.at(-1)!, i = r.pontos[0]; m.por(new T.TorusGeometry(0.34, 0.06, 6, 20), cor, i.x, (i.y ?? 0) + 0.05, i.z, Math.PI / 2).por(new T.ConeGeometry(0.26, 0.5, 10), cor, f.x, (f.y ?? 0) + 1.95, f.z, Math.PI).tubo(cor, 0.3, 0.3, 0.02, f.x, (f.y ?? 0) + 0.03, f.z);
      this.rotas.add(new T.Mesh(m.geometria(), BRILHO));
      const b = new Bapinho(); b.seguir(r.pontos); b.quadro(this.relogio + k * 3, (x, z) => this.piso(x, z, 0)); b.grupo.traverse((x) => { x.userData.dividido = true; }); this.bapinhos.push(b); this.rotas.add(b.grupo);
    });
    this.pedir();
  }
  mudarAndar(sim: boolean): void { this.andando = sim; this.pedir(); }

  // ——— entre a tela e o mapa ———
  private raio(px: number, py: number): T.Raycaster { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2((px / this.largura) * 2 - 1, 1 - (py / this.alto) * 2), this.camera.cam); return r; }
  projetar(x: number, y: number, z: number): [number, number] { const v = new T.Vector3(x, y, z).project(this.camera.cam); return [((v.x + 1) / 2) * this.largura, ((1 - v.y) / 2) * this.alto]; }
  /** Ponto no plano horizontal da altura y. */
  noPlano(px: number, py: number, y = 0): [number, number] { const { origin: o, direction: d } = this.raio(px, py).ray, t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
  /** Chão sob a tela, no piso que se está olhando. acima: quantos metros por cima dele. Com relevo, procura ao longo do raio onde ele fura o chão. */
  noChao(px: number, py: number, acima = 0): [number, number] {
    const m = this.mapa; if (!m || (this.plano && !this.andar)) return this.noPlano(px, py, acima);
    const { origin: o, direction: d } = this.raio(px, py).ray, [a, b] = extremos(m.terreno), cume = Math.max(b, ...this.alt!.plataformas.map((p) => p.base + Math.min(this.andar, p.pisos - 1) * p.pe)) + acima + 0.1, fundo = Math.min(0, a) + acima - 0.2;
    const em = (y: number): [number, number] => { const t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }, fura = (y: number) => y <= this.piso(...em(y)) + acima, n = Math.max(24, Math.ceil((cume - fundo) / 0.12));
    let alto = cume; for (let k = 1; k <= n; k++) { const y = cume + ((fundo - cume) * k) / n; if (fura(y)) { let baixo = y; for (let q = 0; q < 12; q++) { const meio = (alto + baixo) / 2; if (fura(meio)) baixo = meio; else alto = meio; } return em(baixo); } alto = y; }
    return em(Math.min(0, a));
  }
  /** Primeira peça sob um ponto da tela, com o lugar exato em que o raio bateu. */
  tocar(px: number, py: number): Toque3D {
    for (const h of this.raio(px, py).intersectObjects([this.pecas.grupo, this.chao], true)) { let visivel = true; for (let o: T.Object3D | null = h.object; o; o = o.parent) visivel &&= o.visible; if (!visivel) continue; const { x, y, z } = h.point; for (let o: T.Object3D | null = h.object; o; o = o.parent) if (typeof o.userData.item === 'string') return { id: o.userData.item, x, y, z }; }
    const [x, z] = this.noChao(px, py); return { id: null, x, y: this.plano ? 0 : this.piso(x, z), z };
  }
  acertar(px: number, py: number): string | null { return this.tocar(px, py).id; }
  caixa(ids: ReadonlySet<string>): Ret | null { const m = this.mapa; return m ? unir(m.itens.filter((i) => ids.has(i.id)).map((i) => pegada(i, m))) : null; }

  pedir(): void { if (!this.pedido) this.pedido = requestAnimationFrame(this.quadro); }
  private quadro = (agora: number): void => {
    this.pedido = 0; if (!this.largura || !this.alto) return;
    const dt = Math.min(0.1, (agora - this.ultimo) / 1000), anima = this.andando && this.bapinhos.length > 0; this.ultimo = agora;
    if (anima) { this.relogio += dt; this.bapinhos.forEach((b, k) => b.quadro(this.relogio + k * 3, (x, z) => this.piso(x, z, 0))); }
    if (this.pixel) this.pixel.desenhar(this.render, this.cena, this.camera.cam); else { this.render.setRenderTarget(null); this.render.render(this.cena, this.camera.cam); }
    this.quadros++; this.aoDesenhar();
    if (anima) this.pedir();
  };
  /** Quantos quadros já saíram. Serve para o teste ver que a prévia descansa quando nada muda. */
  quadros = 0;
  get contas(): { triangulos: number; chamadas: number; geometrias: number; texturas: number } { const { render: r, memory: m } = this.render.info; return { triangulos: r.triangles, chamadas: r.calls, geometrias: m.geometries, texturas: m.textures }; }
}
const BRILHO = new T.MeshBasicMaterial({ vertexColors: true });

/** Pontos igualmente espaçados ao longo de um caminho. */
export function aCada(p: readonly Passo[], passo: number): Passo[] {
  const s: Passo[] = []; let sobra = 0;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], sobe = (b.y ?? 0) - (a.y ?? 0), d = Math.hypot(b.x - a.x, b.z - a.z, sobe); let u = sobra; for (; u < d; u += passo) s.push({ x: a.x + ((b.x - a.x) * u) / d, z: a.z + ((b.z - a.z) * u) / d, ...(a.y !== undefined && { y: a.y + (sobe * u) / d }) }); sobra = u - d; }
  return s;
}
