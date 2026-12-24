import * as T from 'three';
import type { Resultado } from '../analise/trajeto.ts';
import { itemDoCatalogo } from '../modelo/catalogo.ts';
import { acharModulo, contem, ehChao, giroDe, girar, LADOS, NORMAL, pegada, retDoTerreno, unir } from '../modelo/geometria.ts';
import type { Edificio, Item, Lado, Mapa, Modulo, Ponto, Ret } from '../modelo/tipos.ts';
import { Bapinho } from './bapinho.ts';
import { Camera } from './camera.ts';
import { ALTURA_RUA, ALTURA_TERRENO, desenharChao } from './chao.ts';
import { desenharEdificio, geometriaDoModulo, soleira, type Modo } from './construcoes.ts';
import { malha, Molde } from './molde.ts';
import { geometriaDoMovel } from './moveis.ts';

interface Posto { item: Item; chave: string; modulo?: Modulo; grupo: T.Group }

/** Solta da placa de vídeo o que foi feito só para um objeto. Formas divididas do catálogo ficam. */
function soltar(o: T.Object3D, tudo = false): void {
  o.traverse((x) => { if (!(x instanceof T.Mesh || x instanceof T.LineSegments) || x.userData.dividido || !(tudo || x.userData.proprio)) return; x.geometry.dispose(); if (x.userData.proprio) for (const m of [x.material].flat() as T.MeshStandardMaterial[]) if (m.map) { m.map.dispose(); m.dispose(); } });
}

/** A prévia 3D. Só lê o mapa; refaz apenas o que mudou e só desenha quando algo muda ou alguém anda. */
export class Palco {
  readonly camera = new Camera();
  modo: Modo = 'abertas';
  andando = true;
  private render: T.WebGLRenderer; private cena = new T.Scene(); private sol = new T.DirectionalLight('#ffedcf', 2.5);
  private chao = new T.Group(); private pecas = new T.Group(); private marcas = new T.Group(); private rotas = new T.Group();
  private postos = new Map<string, Posto>(); private modulos = new WeakMap<Modulo, Map<Modo, T.BufferGeometry>>();
  private mapa: Mapa | null = null; private terreno: unknown = null; private bapinhos: Bapinho[] = [];
  private pedido = 0; private largura = 0; private alto = 0; private relogio = 0; private ultimo = 0;

  constructor(tela: HTMLCanvasElement) {
    this.render = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = T.PCFShadowMap;
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.03; this.sol.shadow.radius = 3;
    this.cena.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target, this.chao, this.pecas, this.marcas, this.rotas);
    tela.addEventListener('webglcontextrestored', () => this.pedir());
  }
  tamanho(w: number, h: number): void {
    if (w === this.largura && h === this.alto) return;
    this.largura = w; this.alto = h; this.render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.render.setSize(w, h, false); this.camera.tamanho(w, h); this.pedir();
  }
  enquadrar(r?: Ret | null): void { if (this.mapa) this.camera.enquadrar(r ?? retDoTerreno(this.mapa)); this.virou(); }

  /** Refaz as placas escritas antes de a fonte abrir. */
  refazerPlacas(): void { for (const [id, p] of this.postos) if (p.item.tipo === 'edificio') { this.pecas.remove(p.grupo); soltar(p.grupo, true); this.postos.delete(id); } if (this.mapa) this.montar(this.mapa); }
  mudarModo(m: Modo): void { this.modo = m; if (this.mapa) this.montar(this.mapa); }
  /** Chamar depois de girar a câmera: troca quais paredes ficam baixas. */
  virou(): void { if (this.mapa && this.modo === 'abertas') this.construir(this.mapa); this.pedir(); }

  montar(mapa: Mapa): void {
    const antes = this.mapa; this.mapa = mapa;
    const chao = (m: Mapa | null) => m?.itens.filter(ehChao) ?? [], a = chao(antes), b = chao(mapa);
    if (this.terreno !== mapa.terreno || a.length !== b.length || a.some((x, i) => x !== b[i])) {
      soltar(this.chao, true); this.chao.clear(); this.chao.add(desenharChao(mapa));
      if (this.terreno !== mapa.terreno) this.iluminar(retDoTerreno(mapa)); this.terreno = mapa.terreno;
    }
    this.construir(mapa); this.pedir();
  }
  private iluminar(l: Ret): void {
    const c = this.sol.shadow.camera, meio = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) / 2 + 3, longe = Math.max(1.5, meio / 10);
    this.sol.position.set(9, 15, 8).multiplyScalar(longe); this.sol.target.position.set(0, 0, 0);
    Object.assign(c, { left: -meio, right: meio, top: meio, bottom: -meio, near: 1, far: 45 * longe }); c.updateProjectionMatrix();
  }

  /** Lados de um edifício que estão virados para a câmera. */
  private baixas(e: Edificio): Lado[] { const s = Math.sin(this.camera.giro), c = Math.cos(this.camera.giro); return LADOS.filter((l) => { const [x, z] = girar(...NORMAL[l], e.giro); return x * s + z * c > 0.08; }); }

  private construir(mapa: Mapa): void {
    const vivos = new Set<string>();
    for (const i of mapa.itens) {
      if (i.tipo === 'rua' || i.tipo === 'calcada') continue;
      vivos.add(i.id);
      const modulo = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined, baixas = i.tipo === 'edificio' && this.modo === 'abertas' ? this.baixas(i) : [], chave = i.tipo === 'movel' ? i.movel : `${this.modo}:${baixas.join()}`;
      let p = this.postos.get(i.id);
      const igual = p && p.chave === chave && p.modulo === modulo && (p.item === i || mesmaForma(p.item, i));
      if (!igual) {
        if (p) { this.pecas.remove(p.grupo); soltar(p.grupo, p.item.tipo === 'edificio'); }
        const grupo = i.tipo === 'edificio' ? desenharEdificio(i, this.modo, new Set(baixas)) : new T.Group();
        if (i.tipo === 'movel') grupo.add(malha(geometriaDoMovel(i.movel)));
        if (modulo) grupo.add(malha(this.formaDoModulo(modulo)), soleira(modulo));
        grupo.userData.item = i.id; this.pecas.add(grupo); p = { item: i, chave, modulo, grupo }; this.postos.set(i.id, p);
      }
      p!.item = i; p!.grupo.position.set(i.x, i.tipo === 'movel' ? this.piso(i.x, i.z) : 0, i.z); p!.grupo.rotation.y = (giroDe(i) * Math.PI) / 2;
    }
    for (const [id, p] of this.postos) if (!vivos.has(id)) { this.pecas.remove(p.grupo); soltar(p.grupo, p.item.tipo === 'edificio'); this.postos.delete(id); }
  }
  private formaDoModulo(m: Modulo): T.BufferGeometry {
    let porModo = this.modulos.get(m); if (!porModo) this.modulos.set(m, (porModo = new Map()));
    let g = porModo.get(this.modo); if (!g) porModo.set(this.modo, (g = geometriaDoModulo(m, this.modo))); return g;
  }
  /** Altura do chão num ponto: calçada e piso de casa em zero, rua e terreno um dedo abaixo. */
  private piso = (x: number, z: number): number => {
    let y = ALTURA_TERRENO;
    for (const i of this.mapa?.itens ?? []) { if (i.tipo === 'movel' || !contem(pegada(i, this.mapa!), x, z)) continue; if (i.tipo !== 'rua') return 0.004; y = ALTURA_RUA + 0.006; }
    return y;
  };

  marcar(ids: ReadonlySet<string>, porta: { x: number; z: number; nx: number; nz: number; largura: number } | null): void {
    soltar(this.marcas, true); this.marcas.clear();
    const mapa = this.mapa; if (!mapa) return;
    for (const i of mapa.itens) if (ids.has(i.id)) {
      const r = pegada(i, mapa), h = i.tipo === 'edificio' ? (this.modo === 'cortadas' ? 1.36 : i.altura + 0.1) : i.tipo === 'modulo' ? Math.max(0.3, ...acharModulo(mapa, i.modulo)!.pecas.map((p) => p.y + p.altura / 2)) : i.tipo === 'movel' ? (itemDoCatalogo(i.movel)?.altura ?? 1) + 0.05 : 0.1;
      this.marcas.add(moldura(r, h));
    }
    if (porta) { const g = new Molde().caixa('#ffd45e', porta.nx ? 0.3 : porta.largura, 0.12, porta.nx ? porta.largura : 0.3, porta.x - porta.nx * 0.1, 0.08, porta.z - porta.nz * 0.1).geometria(); this.marcas.add(new T.Mesh(g, BRILHO)); }
    this.pedir();
  }

  mostrarRotas(rs: readonly Resultado[], cores: readonly string[]): void {
    soltar(this.rotas, true); this.rotas.clear(); this.bapinhos = [];
    rs.forEach((r, k) => {
      if (r.pontos.length < 2) return;
      const m = new Molde(), cor = r.chega ? cores[k % cores.length] : '#d8352a';
      for (const [x, z] of aCada(r.pontos, 0.5)) m.por(new T.CylinderGeometry(0.09, 0.09, 0.02, 8), cor, x, this.piso(x, z) + 0.03, z);
      const f = r.pontos.at(-1)!, i = r.pontos[0]; m.por(new T.TorusGeometry(0.34, 0.06, 6, 20), cor, i.x, 0.05, i.z, Math.PI / 2).por(new T.ConeGeometry(0.26, 0.5, 10), cor, f.x, 1.95, f.z, Math.PI).tubo(cor, 0.3, 0.3, 0.02, f.x, 0.03, f.z);
      this.rotas.add(new T.Mesh(m.geometria(), BRILHO));
      const b = new Bapinho(); b.seguir(r.pontos); b.quadro(this.relogio + k * 3, this.piso); b.grupo.traverse((x) => { x.userData.dividido = true; }); this.bapinhos.push(b); this.rotas.add(b.grupo);
    });
    this.pedir();
  }
  mudarAndar(sim: boolean): void { this.andando = sim; this.pedir(); }

  /** Peça sob um ponto da tela, em pixels da área da prévia. */
  acertar(px: number, py: number): string | null {
    const r = new T.Raycaster(); r.setFromCamera(new T.Vector2((px / this.largura) * 2 - 1, 1 - (py / this.alto) * 2), this.camera.cam);
    for (const h of r.intersectObjects([this.pecas, this.chao], true)) for (let o: T.Object3D | null = h.object; o; o = o.parent) if (typeof o.userData.item === 'string') return o.userData.item;
    return null;
  }
  caixa(ids: ReadonlySet<string>): Ret | null { const m = this.mapa; return m ? unir(m.itens.filter((i) => ids.has(i.id)).map((i) => pegada(i, m))) : null; }

  pedir(): void { if (!this.pedido) this.pedido = requestAnimationFrame(this.quadro); }
  private quadro = (agora: number): void => {
    this.pedido = 0; if (!this.largura || !this.alto) return;
    const dt = Math.min(0.1, (agora - this.ultimo) / 1000), anima = this.andando && this.bapinhos.length > 0; this.ultimo = agora;
    if (anima) { this.relogio += dt; this.bapinhos.forEach((b, k) => b.quadro(this.relogio + k * 3, this.piso)); }
    this.render.render(this.cena, this.camera.cam); this.quadros++;
    if (anima) this.pedir();
  };
  /** Quantos quadros já saíram. Serve para o teste ver que a prévia descansa quando nada muda. */
  quadros = 0;
  get contas(): { triangulos: number; chamadas: number; geometrias: number; texturas: number } { const { render: r, memory: m } = this.render.info; return { triangulos: r.triangles, chamadas: r.calls, geometrias: m.geometries, texturas: m.textures }; }
}

const BRILHO = new T.MeshBasicMaterial({ vertexColors: true });
const LINHA = new T.LineBasicMaterial({ color: '#ffd45e', depthTest: false, transparent: true });
function moldura(r: Ret, h: number): T.LineSegments { const g = new T.EdgesGeometry(new T.BoxGeometry(r.x1 - r.x0 + 0.06, h, r.z1 - r.z0 + 0.06)), l = new T.LineSegments(g, LINHA); l.position.set((r.x0 + r.x1) / 2, h / 2, (r.z0 + r.z1) / 2); l.renderOrder = 5; return l; }

/** Pontos igualmente espaçados ao longo de um caminho. */
export function aCada(p: readonly Ponto[], passo: number): [number, number][] {
  const s: [number, number][] = []; let sobra = 0;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b.x - a.x, b.z - a.z); let u = sobra; for (; u < d; u += passo) s.push([a.x + ((b.x - a.x) * u) / d, a.z + ((b.z - a.z) * u) / d]); sobra = u - d; }
  return s;
}
const FORMA: readonly (keyof Edificio)[] = ['largura', 'profundidade', 'altura', 'nome', 'cor', 'corPiso', 'telhado', 'portas'];
/** Mudou só de lugar? Então o desenho serve e basta levar para lá. */
const mesmaForma = (a: Item, b: Item): boolean => a.tipo === b.tipo && (a.tipo !== 'edificio' || b.tipo !== 'edificio' || FORMA.every((c) => a[c] === b[c]));
