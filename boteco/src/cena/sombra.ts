import * as T from 'three';
import { type Luzes, MARGEM, type Trecho } from './luzes.ts';

/** Camadas que só a câmera do sol olha. Para a câmera do jogo, tudo continua na camada de sempre. */
const PARADO = 1, VIVO = 2;
/** Quadros sem se mexer para algo voltar a contar como parado. */
const SOSSEGO = 45;

/** O que se sabe de cada coisa que faz sombra: onde estava, há quantos quadros está quieta e em qual sombra guardada ela entrou. */
interface Ficha { onde: Float32Array; quieta: number; foto: number }
type Pintar = (luzes: T.Light[], cena: T.Scene, cam: T.Camera) => void;

/**
 * A sombra do que está parado fica guardada numa folha à parte. A cada quadro ela é copiada, e por cima entram só gente, móveis e o que estiver andando.
 * Ninguém precisa avisar nada: parede, carro estacionado ou árvore contam como parados enquanto não se mexem. Se algo guardado anda, some ou aparece, a folha é refeita.
 * O resultado é o mesmo de desenhar tudo de novo.
 */
export class Sombra {
  /** Desligar serve para comparar. */
  guardar = true;
  /** De quantos em quantos quadros a sombra é redesenhada. */
  cada = 1;
  /** Quantas vezes a parte parada foi refeita, para os testes. */
  refeitas = 0;
  private render: T.WebGLRenderer; private luzes: Luzes; private cena: T.Scene; private pintar: Pintar;
  private fichas = new WeakMap<T.Object3D, Ficha>();
  private copiado: Trecho = { u0: 0, u1: 0, v0: 0, v1: 0 };
  private foto = 0; private naFoto = 0; private folha = -1; private lado = 0; private quadro = 0;
  private parada: T.WebGLRenderTarget | null = null; private viva: T.WebGLRenderTarget | null = null;

  constructor(render: T.WebGLRenderer, cena: T.Scene, luzes: Luzes) {
    this.render = render; this.cena = cena; this.luzes = luzes; const s = render.shadowMap; this.pintar = s.render.bind(s);
    // O three chama isto no meio de cada desenho. As outras cenas, como a das fotos, seguem sem mudança.
    s.render = (l, c, cam) => { if (c === this.cena) this.desenhar(l, c, cam); else this.pintar(l, c, cam); };
  }

  private desenhar(luzes: T.Light[], cena: T.Scene, cam: T.Camera): void {
    const { shadow: s } = this.luzes.sol, { layers } = s.camera, lado = s.mapSize.x;
    if (!this.guardar) { layers.set(0); this.foto++; this.naFoto = 0; this.pintar(luzes, cena, cam); return; }
    const mudou = this.separar(cena) || this.folha !== this.luzes.versao || this.lado !== lado;
    if (!mudou && this.quadro++ % this.cada && this.aindaCobre()) return;
    if (mudou) {
      if (this.lado !== lado) this.descartar();
      this.folha = this.luzes.versao; this.lado = lado; this.refeitas++;
      s.map = this.parada; layers.set(PARADO); this.pintar(luzes, cena, cam); this.parada = s.map as T.WebGLRenderTarget;
    }
    const { render } = this, limpar = render.clear; s.map = this.viva; layers.set(VIVO);
    render.clear = () => this.copiar(s.map as T.WebGLRenderTarget, mudou); try { this.pintar(luzes, cena, cam); } finally { render.clear = limpar; }
    this.viva = s.map as T.WebGLRenderTarget; layers.set(0);
  }

  /** Com quadros alternados, a câmera pode andar para um pedaço que não foi copiado. A margem dá conta de um quadro de passeio; mais que isso, redesenha. */
  private aindaCobre(): boolean {
    const { aVista: a } = this.luzes, c = this.copiado, { right, top } = this.luzes.sol.shadow.camera, u = (0.9 * MARGEM) / right / 2, v = (0.9 * MARGEM) / top / 2;
    return a.u0 >= c.u0 - u && a.u1 <= c.u1 + u && a.v0 >= c.v0 - v && a.v1 <= c.v1 + v;
  }

  /** Em vez de começar do vazio, a folha começa com a sombra parada. Só vai o pedaço que aparece na tela, a não ser que tudo tenha mudado. */
  private copiar(para: T.WebGLRenderTarget, tudo: boolean): void {
    const gl = this.render.getContext() as WebGL2RenderingContext, n = para.width, a = this.luzes.aVista, quem = (t: T.WebGLRenderTarget) => (this.render.properties.get(t) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer;
    const [x0, x1, y0, y1] = tudo ? [0, n, 0, n] : [Math.floor(a.u0 * n), Math.ceil(a.u1 * n), Math.floor(a.v0 * n), Math.ceil(a.v1 * n)];
    Object.assign(this.copiado, a); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, quem(this.parada!)); gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, quem(para));
  }

  /** Reparte o que faz sombra entre parado e vivo. True quando a sombra guardada não serve mais. */
  private separar(cena: T.Scene): boolean {
    const soltas: T.Object3D[] = [], fichas: Ficha[] = []; let vistas = 0, mudou = false;
    cena.traverseVisible((o) => {
      if (!o.castShadow || !(o instanceof T.Mesh)) return;
      if (o instanceof T.InstancedMesh) { o.layers.enable(VIVO); return; }
      let f = this.fichas.get(o); if (!f) { f = { onde: new Float32Array(o.matrixWorld.elements), quieta: SOSSEGO, foto: -1 }; this.fichas.set(o, f); }
      const guardada = f.foto === this.foto, andou = passou(f.onde, o.matrixWorld.elements); f.quieta = andou ? 0 : f.quieta + 1;
      if (guardada) vistas++; if (guardada ? andou : f.quieta >= SOSSEGO) mudou = true;
      soltas.push(o); fichas.push(f);
    });
    if (!mudou && vistas === this.naFoto) return false;
    this.foto++; this.naFoto = 0;
    soltas.forEach((o, i) => { const parada = fichas[i].quieta >= SOSSEGO; o.layers.disable(parada ? VIVO : PARADO); o.layers.enable(parada ? PARADO : VIVO); if (parada) { fichas[i].foto = this.foto; this.naFoto++; } });
    return true;
  }
  descartar(): void { for (const t of [this.parada, this.viva]) { t?.depthTexture?.dispose(); t?.dispose(); } this.parada = this.viva = null; }
}

/** Compara com a posição anotada e anota a nova. */
function passou(onde: Float32Array, agora: ArrayLike<number>): boolean {
  let mudou = false; for (let i = 0; i < 16; i++) { const v = Math.fround(agora[i]); if (onde[i] !== v) { onde[i] = v; mudou = true; } } return mudou;
}
