import * as T from 'three';
import { ensinar } from './dono.ts';
import { AMPLIAR, TELA_CHEIA, TINTA } from './sombreadores.ts';

/** Quantas linhas o mundo tem na vertical, aproximadamente. O número certo sai da escala inteira que cabe na janela. */
export const GROSSURAS = { fino: 540, medio: 360, grosso: 270 } as const;
export type Grossura = keyof typeof GROSSURAS;

const BORDA = 2;
/** Só o que faz ou recebe sombra tem contorno. Fagulha, bala e clarão passam por cima sem apagar o dono de quem está atrás. */
const solido = (o: T.Object3D) => o.castShadow || o.receiveShadow;

/** A ordem de sempre, com os sólidos na frente da fila: assim uma fagulha opaca não esconde o dono de quem está atrás dela. */
interface Item { id: number; z: number; renderOrder: number; groupOrder: number; material: { id: number }; object: T.Object3D }
const SOLIDOS_ANTES = (a: Item, b: Item): number => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || Number(solido(b.object)) - Number(solido(a.object)) || a.material.id - b.material.id || a.z - b.z || a.id - b.id;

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
  /** Duas folhas pintadas de uma vez: a cor, e o dono com a profundidade. */
  private mundo: T.WebGLRenderTarget; private desenho: T.WebGLRenderTarget;
  private tinta = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: TINTA, uniforms: { tCor: { value: null }, tQuem: { value: null }, uAlcance: { value: 1 }, uTons: { value: 11 } }, depthTest: false, depthWrite: false });
  private ampliar = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: AMPLIAR, uniforms: { tDesenho: { value: null }, uMeio: { value: new T.Vector2() }, uDesloca: { value: new T.Vector2() }, uEscala: { value: 1 } }, depthTest: false, depthWrite: false });
  private direita = new T.Vector3(); private cima = new T.Vector3(); private tela = new T.Vector2();
  /** Malhas já preparadas para dizer se são sólidas quando a placa as desenha. */
  private prontas = new WeakSet<T.Object3D>();
  /** A folha do dono está aberta para escrita agora? null fora da passada. */
  private anotando: boolean | null = null;

  constructor() {
    const nitido = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false };
    this.mundo = new T.WebGLRenderTarget(1, 1, { ...nitido, count: 2 }); this.mundo.textures[0].type = T.HalfFloatType; this.mundo.textures[1].type = T.FloatType;
    this.desenho = new T.WebGLRenderTarget(1, 1, { ...nitido, depthBuffer: false });
    this.quadro.frustumCulled = false; this.folha.add(this.quadro); this.folha.matrixWorldAutoUpdate = false;
    this.tinta.uniforms.tCor.value = this.mundo.textures[0]; this.tinta.uniforms.tQuem.value = this.mundo.textures[1]; this.ampliar.uniforms.tDesenho.value = this.desenho.texture;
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
    this.enquadrar(cam, w, h, n); this.preparar(render, cena);
    const gl = render.getContext() as WebGL2RenderingContext;
    render.setRenderTarget(this.mundo); render.setOpaqueSort(SOLIDOS_ANTES); this.anotando = true;
    render.render(cena, this.cam);
    if (!this.anotando) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    this.anotando = null; render.setOpaqueSort(null!);
    this.folhear(render, this.tinta, this.desenho);
  }
  private so = new T.Scene();

  private folhear(render: T.WebGLRenderer, material: T.ShaderMaterial, alvo: T.WebGLRenderTarget | null): void {
    this.quadro.material = material; render.setRenderTarget(alvo); render.render(this.folha, this.olho);
  }

  /** Câmera presa à grade de pixels do desenho. O que sobra da posição vira deslocamento na ampliação, então o cenário não treme ao andar. */
  private enquadrar(cam: T.OrthographicCamera, w: number, h: number, n: number): void {
    const lw = Math.ceil(w / n) + BORDA * 2, lh = Math.ceil(h / n) + BORDA * 2, m = ((cam.top - cam.bottom) / cam.zoom / h) * n, { cam: c } = this;
    for (const t of [this.mundo, this.desenho]) t.setSize(lw, lh);
    cam.updateMatrixWorld(); this.direita.setFromMatrixColumn(cam.matrixWorld, 0); this.cima.setFromMatrixColumn(cam.matrixWorld, 1);
    const a = cam.position.dot(this.direita) / m, b = cam.position.dot(this.cima) / m, fa = Math.round((a - Math.round(a)) * n) / n, fb = Math.round((b - Math.round(b)) * n) / n;
    Object.assign(c, { left: (-lw / 2) * m, right: (lw / 2) * m, top: (lh / 2) * m, bottom: (-lh / 2) * m, near: cam.near, far: cam.far }); c.updateProjectionMatrix();
    c.quaternion.copy(cam.quaternion); c.position.copy(cam.position).addScaledVector(this.direita, -(a - Math.round(a)) * m).addScaledVector(this.cima, -(b - Math.round(b)) * m);
    this.ampliar.uniforms.uEscala.value = n; (this.ampliar.uniforms.uMeio.value as T.Vector2).set(Math.floor(w / 2), Math.floor(h / 2)); (this.ampliar.uniforms.uDesloca.value as T.Vector2).set(fa * n, fb * n);
    this.tinta.uniforms.uAlcance.value = cam.far - cam.near;
  }

  /** Cada malha abre ou fecha a folha do dono logo antes de ser desenhada, só quando muda. */
  private preparar(render: T.WebGLRenderer, cena: T.Scene, escondidos = false): void {
    const gl = render.getContext() as WebGL2RenderingContext;
    cena[escondidos ? 'traverse' : 'traverseVisible']((o) => {
      if (!(o instanceof T.Mesh)) return;
      const s = solido(o); if (s) for (const m of Array.isArray(o.material) ? o.material : [o.material]) ensinar(m);
      if (this.prontas.has(o)) return;
      this.prontas.add(o);
      o.onBeforeRender = () => { if (this.anotando === null || this.anotando === s) return; this.anotando = s; gl.drawBuffers([gl.COLOR_ATTACHMENT0, s ? gl.COLOR_ATTACHMENT1 : gl.NONE]); };
    });
  }
  /** Pede à placa os programas da cena inteira e espera sem travar a página. Onde o navegador não sabe esperar, eles ficam prontos aos poucos, no ensaio. */
  async compilar(render: T.WebGLRenderer, cena: T.Scene, cam: T.Camera): Promise<void> {
    this.preparar(render, cena, true); if (!render.extensions.has('KHR_parallel_shader_compile')) return;
    render.setRenderTarget(this.mundo); const pronto = render.compileAsync(cena, cam); render.setRenderTarget(null); await pronto;
  }
  /** Desenha sem mostrar: só para a placa conhecer o que vem aí. */
  ensaiar(render: T.WebGLRenderer, cena: T.Scene, cam: T.OrthographicCamera): void {
    render.getDrawingBufferSize(this.tela); this.pintar(render, cena, cam, this.tela.x, this.tela.y, this.escala(this.tela.y)); render.setRenderTarget(null);
  }
  descartar(): void { for (const x of [this.mundo, this.desenho, this.tinta, this.ampliar, this.quadro.geometry]) x.dispose(); }
}
