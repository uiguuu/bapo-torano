import * as T from 'three';
import { planta } from '../base/rotas.ts';
import { MORADOR, type Lado, type Modulo, type Peca, type Ponto } from '../base/tipos.ts';
import { morador } from './morador.ts';
import { familia } from './usos.ts';

const CAIXA = new T.BoxGeometry(1, 1, 1), M = new T.Matrix4(), COR = new T.Color(), SOMBRA = new T.MeshStandardMaterial({ roughness: 0.78 });
const encaixar = (p: Peca, folga = 0) => M.makeScale(p.largura + folga, p.altura + folga, p.profundidade + folga).setPosition(p.x, p.y, p.z);

function lote(pecas: Peca[], mat: T.Material, sombra = true): T.InstancedMesh {
  const m = new T.InstancedMesh(CAIXA, mat, pecas.length);
  pecas.forEach((p, i) => { m.setMatrixAt(i, encaixar(p)); m.setColorAt(i, COR.set(p.cor)); });
  m.castShadow = sombra; m.receiveShadow = true; m.userData.pecas = pecas; m.computeBoundingSphere(); return m;
}
function soltar(o: T.Object3D): void { o.traverse((f) => { if (f instanceof T.InstancedMesh) f.dispose(); const d = f.userData.descartar as { dispose(): void }[] | undefined; d?.forEach((x) => x.dispose()); }); o.clear(); }

export type Camada = 'moradores' | 'colisores' | 'pontos' | 'livre' | 'grade' | 'altas' | 'opaco';

/** Um módulo na tela. O que aparece vem só das caixas do JSON; o resto são camadas de leitura, ligadas à parte. */
export class Maquete {
  readonly raiz = new T.Group();
  modulo!: Modulo;
  private corpo = new T.Group(); private extras = new Map<Camada, T.Group>(); private foco = new T.Group();
  /** Lotes que somem quando a câmera olha por aquele lado. */
  private cortes = new Map<Lado, T.Object3D[]>();
  private vidros: T.InstancedMesh[] = [];
  private uso: string | null = null;
  ligadas = new Set<Camada>();

  constructor() { this.raiz.add(this.corpo, this.foco); }

  /** Espessura da base e quanto ela passa do módulo: fina numa cadeira, grossa num posto. */
  static base(m: Modulo): { sobra: number; alta: number } { const t = Math.min(1, Math.max(m.largura, m.profundidade) / 9); return { sobra: 0.08 + 0.42 * t, alta: 0.03 + 0.27 * t }; }

  mostrar(m: Modulo): void {
    this.modulo = m; soltar(this.corpo); soltar(this.foco); this.cortes.clear(); this.vidros = []; this.uso = null;
    for (const g of this.extras.values()) { soltar(g); this.raiz.remove(g); } this.extras.clear();
    const grupos = new Map<string, Peca[]>();
    for (const p of m.pecas) { const k = `${p.corte ?? ''}|${p.opacidade ?? ''}`; grupos.set(k, [...(grupos.get(k) ?? []), p]); }
    for (const [k, pecas] of grupos) {
      const [corte, op] = k.split('|'), vidro = op !== '', l = lote(pecas, vidro ? new T.MeshStandardMaterial({ transparent: true, opacity: +op, roughness: 0.15, depthWrite: false }) : SOMBRA, !vidro);
      if (vidro) { l.renderOrder = 2; l.userData.descartar = [l.material]; l.userData.opacidade = +op; this.vidros.push(l); }
      if (corte) this.cortes.set(corte as Lado, [...(this.cortes.get(corte as Lado) ?? []), l]);
      this.corpo.add(l);
    }
    // base da maquete, só da vitrine do catálogo
    const base = new T.Mesh(CAIXA, new T.MeshStandardMaterial({ color: '#7a5138', roughness: 0.9 })); const { sobra, alta } = Maquete.base(m); base.scale.set(m.largura + sobra, alta, m.profundidade + sobra); base.position.y = -alta / 2 - 0.002; base.receiveShadow = true; base.userData.descartar = [base.material];
    const pe = new T.Mesh(CAIXA, new T.MeshStandardMaterial({ color: '#4f3223', roughness: 0.9 })); pe.scale.set(m.largura + sobra * 0.6, alta / 2, m.profundidade + sobra * 0.6); pe.position.y = -alta * 1.25; pe.userData.descartar = [pe.material];
    this.corpo.add(base, pe);
    for (const c of this.ligadas) this.ligar(c, true);
  }

  ligar(c: Camada, sim: boolean): void {
    if (sim) this.ligadas.add(c); else this.ligadas.delete(c);
    if (c === 'opaco') { for (const v of this.vidros) { const m = v.material as T.MeshStandardMaterial; m.opacity = sim ? 1 : v.userData.opacidade; m.transparent = !sim; m.depthWrite = sim; m.needsUpdate = true; v.castShadow = sim; } return; }
    if (c === 'altas') return;
    let g = this.extras.get(c);
    if (sim && !g) { g = new T.Group(); this.extras.set(c, g); this.raiz.add(g); ({ moradores: () => this.porMoradores(g!), colisores: () => this.porColisores(g!), pontos: () => this.porPontos(g!), livre: () => this.porAreaLivre(g!), grade: () => this.porGrade(g!) } as Record<string, () => void>)[c](); }
    if (g) g.visible = sim;
  }
  /** Esconde as paredes altas do lado de onde a câmera olha. */
  recortar(dx: number, dz: number): void {
    const tapa: Record<Lado, boolean> = { fundo: dz < -0.18, frente: dz > 0.18, direita: dx > 0.18, esquerda: dx < -0.18 };
    for (const [lado, l] of this.cortes) for (const o of l) o.visible = this.ligadas.has('altas') || !tapa[lado];
  }

  private porMoradores(g: T.Group): void {
    this.modulo.pontos.forEach((p, i) => {
      if (i % 2) return; const s = p.assento, m = morador(!!s);
      m.position.set(s?.x ?? p.x, s?.y ?? 0.04, s?.z ?? p.z); m.rotation.y = T.MathUtils.degToRad(p.olhar ?? 0); g.add(m);
    });
  }
  private porColisores(g: T.Group): void {
    const solidas = this.modulo.pecas.filter((p) => p.solido); if (!solidas.length) return;
    const mat = new T.MeshBasicMaterial({ color: '#ff3b2f', transparent: true, opacity: 0.34, depthWrite: false }), l = new T.InstancedMesh(CAIXA, mat, solidas.length); solidas.forEach((p, i) => l.setMatrixAt(i, encaixar(p, 0.014))); l.renderOrder = 4; l.userData.descartar = [mat];
    const v: number[] = [], q = new T.EdgesGeometry(CAIXA).getAttribute('position'), a = new T.Vector3();
    for (const p of solidas) { encaixar(p, 0.02); for (let i = 0; i < q.count; i++) { a.fromBufferAttribute(q, i).applyMatrix4(M); v.push(a.x, a.y, a.z); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const fio = new T.LineBasicMaterial({ color: '#ffe0d6', depthTest: false, transparent: true, opacity: 0.8 }), linhas = new T.LineSegments(geo, fio); linhas.renderOrder = 5; linhas.userData.descartar = [geo, fio];
    g.add(l, linhas); this.porPortas(g);
  }
  private porPortas(g: T.Group): void {
    for (const p of [...this.modulo.portas, ...(this.modulo.passagens ?? [])]) { const torto = p.lado === 'direita' || p.lado === 'esquerda', mat = new T.MeshBasicMaterial({ color: '#5dff9b', transparent: true, opacity: 0.75, depthTest: false }), m = new T.Mesh(CAIXA, mat); m.scale.set(torto ? 0.3 : p.largura, 0.03, torto ? p.largura : 0.3); m.position.set(p.x, 0.07, p.z); m.renderOrder = 6; m.userData.descartar = [mat]; g.add(m); }
  }
  private porPontos(g: T.Group): void {
    const anel = new T.RingGeometry(0.17, MORADOR.raio, 28).rotateX(-Math.PI / 2), seta = new T.CircleGeometry(0.13, 3, -Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, 0.4), miolo = new T.CircleGeometry(0.17, 20).rotateX(-Math.PI / 2);
    g.userData.descartar = [anel, seta, miolo];
    for (const p of this.modulo.pontos) {
      const f = familia(p.uso), mat = new T.MeshBasicMaterial({ color: f.cor, transparent: true, opacity: 0.95, depthTest: false }), escuro = new T.MeshBasicMaterial({ color: '#10282d', transparent: true, opacity: 0.6, depthTest: false }), q = new T.Group();
      const a = new T.Mesh(anel, mat), b = new T.Mesh(miolo, escuro); a.renderOrder = 8; b.renderOrder = 7; q.add(a, b);
      if (p.olhar !== undefined) { const s = new T.Mesh(seta, mat); s.renderOrder = 8; q.add(s); q.rotation.y = T.MathUtils.degToRad(p.olhar); }
      if (p.assento) { const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(p.x, 0.08, p.z), new T.Vector3(p.assento.x, p.assento.y + 0.05, p.assento.z)]), fio = new T.LineBasicMaterial({ color: f.cor, depthTest: false, transparent: true }), l = new T.Line(geo, fio); l.renderOrder = 8; l.userData = { descartar: [geo, fio], ponto: p }; g.add(l); }
      q.position.set(p.x, 0.07, p.z); q.userData = { descartar: [mat, escuro], ponto: p }; g.add(q);
    }
    this.destacarUso(this.uso);
  }
  destacarUso(uso: string | null): void { this.uso = uso; for (const o of this.extras.get('pontos')?.children ?? []) o.visible = !uso || (o.userData.ponto as Ponto).uso === uso; }
  private porAreaLivre(g: T.Group): void {
    const { largura: L, profundidade: P } = this.modulo, k = 16, cv = document.createElement('canvas'); cv.width = Math.round(L * k); cv.height = Math.round(P * k); if (!this.modulo.portas.length) return;
    const r = planta(this.modulo), c = cv.getContext('2d')!, img = c.createImageData(cv.width, cv.height);
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) if (r.chega((i + 0.5) / k - L / 2, (j + 0.5) / k - P / 2)) img.data.set([70, 214, 255, 150], (j * cv.width + i) * 4);
    c.putImageData(img, 0, 0); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const mat = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), geo = new T.PlaneGeometry(L, P).rotateX(-Math.PI / 2), m = new T.Mesh(geo, mat); m.position.y = 0.075; m.renderOrder = 3; m.userData.descartar = [t, mat, geo]; g.add(m);
  }
  private porGrade(g: T.Group): void {
    const { largura: L, profundidade: P } = this.modulo, v: number[] = [], y = 0.08; for (let x = -Math.floor(L / 2); x <= L / 2; x++) v.push(x, y, -P / 2, x, y, P / 2); for (let z = -Math.floor(P / 2); z <= P / 2; z++) v.push(-L / 2, y, z, L / 2, y, z);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const mat = new T.LineBasicMaterial({ color: '#123f4a', transparent: true, opacity: 0.6 }), l = new T.LineSegments(geo, mat); l.renderOrder = 3; l.userData.descartar = [geo, mat]; g.add(l);
  }

  /** O que está sob o cursor: primeiro um ponto de rotina visível, depois um objeto. */
  apontar(raio: T.Raycaster): { ponto?: Ponto; elemento?: string; grupo?: string; solido?: boolean; tamanho?: [number, number, number] } | null {
    if (this.ligadas.has('pontos')) for (const o of this.extras.get('pontos')!.children) { const p = o.userData.ponto as Ponto; if (!o.visible || !o.children.length) continue; const t = (0.07 - raio.ray.origin.y) / raio.ray.direction.y; if (Math.hypot(raio.ray.origin.x + raio.ray.direction.x * t - p.x, raio.ray.origin.z + raio.ray.direction.z * t - p.z) < 0.34) return { ponto: p }; }
    const [toque] = raio.intersectObjects(this.corpo.children.filter((o) => o.visible && o.userData.pecas), false), alvo = toque && (toque.object.userData.pecas as Peca[])[toque.instanceId!];
    if (!alvo?.elemento) return null;
    const partes = this.modulo.pecas.filter((p) => p.elemento === alvo.elemento), lim = (c: 'x' | 'y' | 'z', t: 'largura' | 'altura' | 'profundidade'): [number, number] => [Math.min(...partes.map((p) => p[c] - p[t] / 2)), Math.max(...partes.map((p) => p[c] + p[t] / 2))];
    const x = lim('x', 'largura'), y = lim('y', 'altura'), z = lim('z', 'profundidade');
    return { elemento: alvo.elemento, grupo: alvo.grupo, solido: partes.some((p) => p.solido), tamanho: [x[1] - x[0], y[1] - y[0], z[1] - z[0]] };
  }
  contornar(elemento: string | null): void {
    soltar(this.foco); if (!elemento) return; const caixa = new T.Box3(), a = new T.Vector3();
    for (const p of this.modulo.pecas) if (p.elemento === elemento) for (const s of [-0.5, 0.5]) caixa.expandByPoint(a.set(p.x + s * p.largura, p.y + s * p.altura, p.z + s * p.profundidade));
    const h = new T.Box3Helper(caixa.expandByScalar(0.03), '#ffd45e'); h.renderOrder = 9; (h.material as T.LineBasicMaterial).depthTest = false; h.userData.descartar = [h.geometry, h.material as T.Material]; this.foco.add(h);
  }
}
