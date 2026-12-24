import * as T from 'three';
import { AMPLIAR, QUEM, TELA_CHEIA, TINTA } from './sombreadores.ts';

/** Quantas linhas o mundo tem na vertical, aproximadamente. O número certo sai da escala inteira que cabe na janela. */
export const GROSSURAS = { fino: 540, medio: 360, grosso: 270 } as const;
export type Grossura = keyof typeof GROSSURAS;

/** Marca de quem é a malha. Sem marca, é cenário. base separa os grupos; porDono é quantas cópias seguidas são da mesma pessoa. */
export interface Dono { base: number; porDono: number }
export const marcarDono = (o: T.Object3D, base: number, porDono = 1) => { o.userData.dono = { base, porDono } satisfies Dono; };

const SOLIDOS = 1, BORDA = 2;

/**
 * Desenha a mesma cena como pixel art: mundo em baixa resolução, tons agrupados, contorno por personagem e ampliação inteira.
 * Não guarda nada da rodada nem mexe nas malhas; ligar e desligar é só escolher quem desenha o quadro.
 */
export class Pixel {
  grossura: Grossura = 'medio';
  private cam = new T.OrthographicCamera();
  private olho = new T.OrthographicCamera();
  private quadro = new T.Mesh(new T.PlaneGeometry(2, 2));
  private folha = new T.Scene();
  private luz: T.WebGLRenderTarget; private quem: T.WebGLRenderTarget; private desenho: T.WebGLRenderTarget;
  private dono = new T.ShaderMaterial({ vertexShader: QUEM.vertice, fragmentShader: QUEM.fragmento, uniforms: { uBase: { value: 0 }, uPorDono: { value: 1 } }, side: T.DoubleSide });
  private tinta = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: TINTA, uniforms: { tCor: { value: null }, tQuem: { value: null }, tFundo: { value: null }, uAlcance: { value: 1 }, uTons: { value: 11 } }, depthTest: false, depthWrite: false });
  private ampliar = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: AMPLIAR, uniforms: { tDesenho: { value: null }, uMeio: { value: new T.Vector2() }, uDesloca: { value: new T.Vector2() }, uEscala: { value: 1 } }, depthTest: false, depthWrite: false });
  private direita = new T.Vector3(); private cima = new T.Vector3(); private tela = new T.Vector2();
  /** Marcadas uma vez só: o cálculo de quem é cada malha acontece quando a placa a desenha. */
  private prontas = new WeakSet<T.Object3D>();

  constructor() {
    const nitido = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false };
    this.luz = new T.WebGLRenderTarget(1, 1, { ...nitido, type: T.HalfFloatType });
    this.quem = new T.WebGLRenderTarget(1, 1, { ...nitido, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) });
    this.desenho = new T.WebGLRenderTarget(1, 1, { ...nitido, depthBuffer: false });
    this.quadro.frustumCulled = false; this.folha.add(this.quadro); this.folha.matrixWorldAutoUpdate = false; this.cam.layers.enable(SOLIDOS);
    this.tinta.uniforms.tCor.value = this.luz.texture; this.tinta.uniforms.tQuem.value = this.quem.texture; this.tinta.uniforms.tFundo.value = this.quem.depthTexture; this.ampliar.uniforms.tDesenho.value = this.desenho.texture;
  }

  /** Quantos pixels da tela viram um pixel do desenho. */
  escala(alturaDaTela: number): number { return Math.max(1, Math.round(alturaDaTela / GROSSURAS[this.grossura])); }

  desenhar(render: T.WebGLRenderer, cena: T.Scene, cam: T.OrthographicCamera, porCima: T.Object3D): void {
    render.getDrawingBufferSize(this.tela); const { x: w, y: h } = this.tela, via = porCima.visible; porCima.visible = false;
    this.pintar(render, cena, cam, w, h, this.escala(h)); this.folhear(render, this.ampliar, null);
    porCima.visible = via; // balões e trajetórias ficam nítidos, por cima
    if (via && porCima.children.length) { const limpa = render.autoClear; render.autoClear = false; const pai = porCima.parent; this.so.add(porCima); render.render(this.so, cam); pai?.add(porCima); render.autoClear = limpa; }
  }
  /** Uma figura parada em w por h pixels, sem ampliar e com o fundo vazio. Devolve as cores de cima para baixo. */
  retratar(render: T.WebGLRenderer, cena: T.Scene, cam: T.OrthographicCamera, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
    this.pintar(render, cena, cam, w, h, 1); render.setRenderTarget(null); const lw = this.desenho.width, r = new Uint8ClampedArray(w * h * 4);
    const tudo = new Uint8Array(lw * this.desenho.height * 4); render.readRenderTargetPixels(this.desenho, 0, 0, lw, this.desenho.height, tudo);
    for (let y = 0; y < h; y++) { const de = ((h - 1 - y + BORDA) * lw + BORDA) * 4; r.set(tudo.subarray(de, de + w * 4), y * w * 4); }
    return r;
  }
  /** Mundo pequeno, dono de cada pixel e tinta. O resultado fica em this.desenho. */
  private pintar(render: T.WebGLRenderer, cena: T.Scene, cam: T.OrthographicCamera, w: number, h: number, n: number): void {
    this.enquadrar(cam, w, h, n); this.preparar(cena);
    render.setRenderTarget(this.luz); render.clear(); render.render(cena, this.cam);
    // Segunda passada só com o que é sólido, sem luz e sem sombra.
    const sombras = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false; cena.overrideMaterial = this.dono; this.cam.layers.set(SOLIDOS);
    render.setRenderTarget(this.quem); render.clear(); render.render(cena, this.cam);
    cena.overrideMaterial = null; this.cam.layers.enableAll(); render.shadowMap.autoUpdate = sombras;
    this.folhear(render, this.tinta, this.desenho);
  }
  private so = new T.Scene();

  private folhear(render: T.WebGLRenderer, material: T.ShaderMaterial, alvo: T.WebGLRenderTarget | null): void {
    this.quadro.material = material; render.setRenderTarget(alvo); render.render(this.folha, this.olho);
  }

  /** Câmera presa à grade de pixels do desenho. O que sobra da posição vira deslocamento na ampliação, então o cenário não treme ao andar. */
  private enquadrar(cam: T.OrthographicCamera, w: number, h: number, n: number): void {
    const lw = Math.ceil(w / n) + BORDA * 2, lh = Math.ceil(h / n) + BORDA * 2, m = ((cam.top - cam.bottom) / cam.zoom / h) * n, { cam: c } = this;
    for (const t of [this.luz, this.quem, this.desenho]) t.setSize(lw, lh);
    cam.updateMatrixWorld(); this.direita.setFromMatrixColumn(cam.matrixWorld, 0); this.cima.setFromMatrixColumn(cam.matrixWorld, 1);
    const a = cam.position.dot(this.direita) / m, b = cam.position.dot(this.cima) / m, fa = Math.round((a - Math.round(a)) * n) / n, fb = Math.round((b - Math.round(b)) * n) / n;
    Object.assign(c, { left: (-lw / 2) * m, right: (lw / 2) * m, top: (lh / 2) * m, bottom: (-lh / 2) * m, near: cam.near, far: cam.far }); c.updateProjectionMatrix();
    c.quaternion.copy(cam.quaternion); c.position.copy(cam.position).addScaledVector(this.direita, -(a - Math.round(a)) * m).addScaledVector(this.cima, -(b - Math.round(b)) * m);
    this.ampliar.uniforms.uEscala.value = n; (this.ampliar.uniforms.uMeio.value as T.Vector2).set(Math.floor(w / 2), Math.floor(h / 2)); (this.ampliar.uniforms.uDesloca.value as T.Vector2).set(fa * n, fb * n);
    this.tinta.uniforms.uAlcance.value = cam.far - cam.near;
  }

  private preparar(cena: T.Scene): void {
    cena.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || this.prontas.has(o) || !(o.castShadow || o.receiveShadow)) return;
      this.prontas.add(o); o.layers.enable(SOLIDOS);
      const d = (o.userData.dono as Dono | undefined) ?? { base: 0, porDono: 1 };
      o.onBeforeRender = (_r, _c, _k, _g, material) => { if (material !== this.dono) return; this.dono.uniforms.uBase.value = d.base; this.dono.uniforms.uPorDono.value = d.porDono; this.dono.uniformsNeedUpdate = true; };
    });
  }
  descartar(): void { for (const x of [this.luz, this.quem, this.desenho, this.dono, this.tinta, this.ampliar, this.quadro.geometry]) x.dispose(); }
}
