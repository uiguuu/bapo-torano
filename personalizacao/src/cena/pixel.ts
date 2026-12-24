import * as T from 'three';
import { AMPLIAR, TELA_CHEIA, TINTA } from '../original/cena/pixel/sombreadores.ts';

/** Como no jogo: 360 linhas em 1080p, cada pixel ocupa 3 × 3. */
const LINHAS = 360, SOLIDOS = 1;
/**
 * Diz de quem é cada pixel. É o programa do jogo com um atributo a mais: as peças têm menos cópias que moradores, então a posição no lote não serve
 * para saber de quem são. O número vem escrito em cada cópia, no atributo dono, e assim não aparece linha entre o corpo e a roupa.
 */
const QUEM = {
  vertice: `
    uniform float uBase, uPorDono; attribute float dono; flat out float vQuem;
    void main() {
      vec4 p = vec4(position, 1.0); float n = 0.0;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = floor(float(gl_InstanceID) / uPorDono);
      #endif
      vQuem = uBase > 0.0 ? uBase + n : uBase < 0.0 ? dono : 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * p;
    }`,
  fragmento: `flat in float vQuem; void main() { gl_FragColor = vec4(mod(vQuem, 256.0) / 255.0, floor(vQuem / 256.0) / 255.0, vQuem > 0.0 ? 1.0 : 0.0, 1.0); }`,
};

/** O pixel art do jogo, com os mesmos programas de tinta e de ampliação, para uma câmera que não anda. */
export class Pixel {
  private cam = new T.OrthographicCamera(); private olho = new T.OrthographicCamera(); private folha = new T.Scene(); private quadro = new T.Mesh(new T.PlaneGeometry(2, 2)); private tela = new T.Vector2();
  private luz: T.WebGLRenderTarget; private quem: T.WebGLRenderTarget; private desenho: T.WebGLRenderTarget; private prontas = new WeakSet<T.Object3D>();
  private dono = new T.ShaderMaterial({ vertexShader: QUEM.vertice, fragmentShader: QUEM.fragmento, uniforms: { uBase: { value: 0 }, uPorDono: { value: 1 } }, side: T.DoubleSide });
  private tinta = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: TINTA, uniforms: { tCor: { value: null }, tQuem: { value: null }, tFundo: { value: null }, uAlcance: { value: 1 }, uTons: { value: 11 } }, depthTest: false, depthWrite: false });
  private ampliar = new T.ShaderMaterial({ vertexShader: TELA_CHEIA, fragmentShader: AMPLIAR, uniforms: { tDesenho: { value: null }, uMeio: { value: new T.Vector2() }, uDesloca: { value: new T.Vector2() }, uEscala: { value: 1 } }, depthTest: false, depthWrite: false });

  constructor() {
    const nitido = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false };
    this.luz = new T.WebGLRenderTarget(1, 1, { ...nitido, type: T.HalfFloatType }); this.quem = new T.WebGLRenderTarget(1, 1, { ...nitido, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) }); this.desenho = new T.WebGLRenderTarget(1, 1, { ...nitido, depthBuffer: false });
    this.quadro.frustumCulled = false; this.folha.add(this.quadro);
    Object.assign(this.tinta.uniforms.tCor, { value: this.luz.texture }); this.tinta.uniforms.tQuem.value = this.quem.texture; this.tinta.uniforms.tFundo.value = this.quem.depthTexture; this.ampliar.uniforms.tDesenho.value = this.desenho.texture;
  }

  desenhar(render: T.WebGLRenderer, cena: T.Scene, cam: T.OrthographicCamera): void {
    render.getDrawingBufferSize(this.tela); const { x: w, y: h } = this.tela, n = Math.max(1, Math.round(h / LINHAS)), lw = Math.ceil(w / n), lh = Math.ceil(h / n), c = this.cam;
    for (const t of [this.luz, this.quem, this.desenho]) t.setSize(lw, lh);
    // Cobre os mesmos metros, com o que sobra do arredondamento para fora da tela.
    const mx = (cam.left + cam.right) / 2, my = (cam.top + cam.bottom) / 2, mw = ((cam.right - cam.left) / 2) * ((lw * n) / w), mh = ((cam.top - cam.bottom) / 2) * ((lh * n) / h);
    Object.assign(c, { left: mx - mw, right: mx + mw, top: my + mh, bottom: my - mh, near: cam.near, far: cam.far, zoom: cam.zoom }); c.updateProjectionMatrix(); c.position.copy(cam.position); c.quaternion.copy(cam.quaternion);
    this.preparar(cena); c.layers.enableAll();
    render.setRenderTarget(this.luz); render.clear(); render.render(cena, c);
    const sombras = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false; cena.overrideMaterial = this.dono; c.layers.set(SOLIDOS);
    const fundo = cena.background; cena.background = null; render.setRenderTarget(this.quem); render.clear(); render.render(cena, c); cena.background = fundo;
    cena.overrideMaterial = null; render.shadowMap.autoUpdate = sombras;
    this.tinta.uniforms.uAlcance.value = cam.far - cam.near; this.ampliar.uniforms.uEscala.value = n; (this.ampliar.uniforms.uMeio.value as T.Vector2).set(w / 2, h / 2);
    this.folhear(render, this.tinta, this.desenho); this.folhear(render, this.ampliar, null);
  }
  private folhear(render: T.WebGLRenderer, material: T.ShaderMaterial, alvo: T.WebGLRenderTarget | null): void { this.quadro.material = material; render.setRenderTarget(alvo); render.render(this.folha, this.olho); }
  private preparar(cena: T.Scene): void {
    cena.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || this.prontas.has(o) || !(o.castShadow || o.receiveShadow)) return; this.prontas.add(o); o.layers.enable(SOLIDOS);
      const d = (o.userData.dono as { base: number; porDono: number } | undefined) ?? { base: 0, porDono: 1 };
      o.onBeforeRender = (_r, _c, _k, _g, m) => { if (m !== this.dono) return; this.dono.uniforms.uBase.value = d.base; this.dono.uniforms.uPorDono.value = d.porDono; this.dono.uniformsNeedUpdate = true; };
    });
  }
}
