/** Tempo de trabalho da placa de vídeo, quando o navegador deixa medir. Sem a extensão, tudo responde null. */
interface Extensao { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export class RelogioGpu {
  readonly disponivel: boolean;
  private gl: WebGL2RenderingContext;
  private ext: Extensao | null;
  private aberta: WebGLQuery | null = null;
  private esperando: WebGLQuery[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Extensao | null;
    this.disponivel = !!this.ext;
  }
  abrir(): void {
    if (!this.ext || this.aberta || this.esperando.length > 8) return;
    this.aberta = this.gl.createQuery();
    if (this.aberta) this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.aberta);
  }
  fechar(): void {
    if (!this.ext || !this.aberta) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.esperando.push(this.aberta); this.aberta = null;
  }
  /** Milissegundos da medição mais antiga que já terminou, ou null. A resposta chega alguns quadros depois. */
  ler(): number | null {
    const q = this.esperando[0], gl = this.gl;
    if (!this.ext || !q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return null;
    this.esperando.shift();
    const ns = gl.getQueryParameter(q, gl.QUERY_RESULT) as number;
    gl.deleteQuery(q);
    return gl.getParameter(this.ext.GPU_DISJOINT_EXT) ? null : ns / 1e6; // interrompida: não vale
  }
}

export function nomeDaPlaca(gl: WebGL2RenderingContext): string {
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}
