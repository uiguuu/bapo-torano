import type { Loja } from '../app/loja.ts';
import { JOGO } from '../cena/camera.ts';
import type { Modo } from '../cena/construcoes.ts';
import { Palco } from '../cena/palco.ts';
import type { Grossura } from '../cena/pixel/pixel.ts';
import { portaEm } from '../gestos/busca.ts';
import type { Mao } from '../gestos/mao.ts';
import type { Lugar, Olho } from '../gestos/olho.ts';
import { fatorDaRoda, ouvirPonteiro, type Toque } from '../gestos/ponteiro.ts';
import { prender } from '../modelo/limites.ts';
import type { Item, Ponto } from '../modelo/tipos.ts';
import { botao, el, icone, id } from './dom.ts';
import { SobreMaquete } from './sobreMaquete.ts';

const MODOS: readonly [Modo, string, string][] = [['abertas', 'Abertas', 'Sem telhado e com as paredes da frente baixas'], ['fechadas', 'Fechadas', 'Com telhado e paredes inteiras'], ['cortadas', 'Cortadas', 'Tudo cortado na altura da cintura']];
const DESENHOS = [['liso', 'Liso'], ['fino', 'Pixel fino'], ['medio', 'Pixel médio'], ['grosso', 'Pixel grosso']] as const;

/** Painel da prévia: liga botões e ponteiro à cena 3D. Aceita os mesmos gestos da planta. Sem WebGL, explica e a planta segue funcionando. */
export class Maquete implements Olho {
  readonly nome = 'maquete';
  readonly palco: Palco | null = null; readonly sobre: SobreMaquete | null = null;
  private tela = id<HTMLCanvasElement>('maquete'); private loja: Loja;
  private modos: HTMLButtonElement[] = []; private pintarAndar: () => void = () => {}; private desenho: HTMLSelectElement | null = null;

  constructor(loja: Loja, mao: Mao, aoMudar: () => void) {
    this.loja = loja; const { tela } = this, barra = id('barra-maquete');
    try { this.palco = new Palco(tela); } catch { /* segue sem 3D */ }
    const { palco } = this;
    if (!palco) { tela.hidden = true; const p = id('sem-3d'); p.hidden = false; p.textContent = 'Este navegador não abriu o 3D. A planta, os avisos e os arquivos funcionam normalmente. Ligar a aceleração de vídeo do navegador costuma resolver.'; return; }
    const sobre = new SobreMaquete(id<HTMLCanvasElement>('sobre-maquete'), palco, loja, mao), cam = palco.camera, rodar = (r: number) => { cam.giro += r; cam.aplicar(); palco.virou(); }; this.sobre = sobre; palco.aoDesenhar = () => sobre.desenhar();
    this.modos = MODOS.map(([m, nome, dica]) => el('button', { type: 'button', title: dica, 'data-modo': m, 'aria-pressed': String(palco.modo === m), aoClick: () => { this.mudarModo(m); aoMudar(); } }, nome));
    const andar = el('button', { type: 'button', className: 'so-icone', id: 'andar', aoClick: () => { palco.mudarAndar(!palco.andando); this.pintarAndar(); aoMudar(); } });
    this.pintarAndar = () => { const t = palco.andando ? 'Parar os pedestres dos trajetos' : 'Fazer os pedestres dos trajetos andarem'; andar.replaceChildren(icone(palco.andando ? 'parar' : 'andar')); andar.title = t; andar.setAttribute('aria-label', t); };
    const desenho = (this.desenho = el('select', { id: 'desenho', title: 'Pixel art igual ao do jogo. Só a cena muda; botões e medidas continuam nítidos.', aoChange: () => { this.mudarDesenho(desenho.value); aoMudar(); } }, ...DESENHOS.map(([v, t]) => el('option', { value: v }, t))));
    barra.append(el('div', { className: 'grupo', role: 'group', 'aria-label': 'Vista da maquete' }, botao('menos', 'Afastar a maquete', () => { cam.aproximar(1 / 1.3); palco.pedir(); }, { mudo: true }), botao('mais', 'Aproximar a maquete', () => { cam.aproximar(1.3); palco.pedir(); }, { mudo: true }), botao('anti', 'Girar a maquete para a esquerda', () => rodar(-Math.PI / 8), { mudo: true }), botao('horario', 'Girar a maquete para a direita', () => rodar(Math.PI / 8), { mudo: true }), botao('jogo', 'Vista do jogo', () => this.vistaDoJogo(), { id: 'vista-do-jogo' })),
      el('div', { className: 'grupo', role: 'group', 'aria-label': 'Como mostrar as casas' }, el('span', { className: 'so-leitor' }, 'Casas'), ...this.modos), el('label', {}, 'Desenho', desenho), andar); this.pintarAndar();

    let gira: Toque | null = null, andou = 0;
    ouvirPonteiro(tela, {
      baixa: (t) => { tela.focus({ preventScroll: true }); andou = 0; if (t.ev.button === 2 || (t.ev.shiftKey && t.ev.button === 0)) gira = t; else mao.baixa(t, this); },
      move: (t) => { if (!gira) { mao.move(t, this); return; } const dx = t.x - gira.x, dy = t.y - gira.y; andou += Math.abs(dx) + Math.abs(dy); gira = t; cam.rodar(dx, dy); palco.virou(); },
      // Shift sem arrastar soma a peça à escolha, como na planta.
      solta: (t, cancelado) => { if (!gira) { mao.solta(t, cancelado, this); return; } gira = null; if (!cancelado && andou <= 4 && t.ev.button === 0) { mao.baixa(t, this); mao.solta(t, false, this); } },
      paira: (t) => mao.paira(t, this),
      dois: (dx, dy, f, x, y) => { cam.arrastar(dx, dy); cam.aproximar(f, x - tela.clientWidth / 2, y - tela.clientHeight / 2); palco.pedir(); },
      roda: (ev, x, y) => { cam.aproximar(fatorDaRoda(ev), x - tela.clientWidth / 2, y - tela.clientHeight / 2); palco.pedir(); },
    });
    tela.addEventListener('keydown', (ev) => mao.tecla(ev, this)); tela.addEventListener('keyup', (ev) => mao.soltarTecla(ev)); tela.addEventListener('blur', () => mao.sair());
    loja.ouvir(['mapa', 'selecao', 'ajustes'], () => palco.pedir()); loja.ouvir(['andar'], () => palco.verAndar(loja.andar, loja.so));
  }

  // ——— o que a mão pergunta ———
  private memoria: { chave: string; toque: ReturnType<Palco['tocar']> } | null = null;
  /** Um movimento do mouse pergunta a mesma coisa várias vezes; o raio só sai uma. */
  private tocar(px: number, py: number) { const c = this.palco!.camera, chave = `${px},${py},${c.giro},${c.inclina},${c.altura},${c.alvo.x},${c.alvo.z},${this.palco!.quadros}`; if (this.memoria?.chave !== chave) this.memoria = { chave, toque: this.palco!.tocar(px, py) }; return this.memoria.toque; }
  get escala(): number { return this.tela.clientHeight / this.palco!.camera.altura; }
  paraMapa(px: number, py: number, y?: number): [number, number] { return this.palco!.noChao(px, py, y); }
  naTela(x: number, z: number, andar?: number): [number, number] { return this.palco!.projetar(x, this.palco!.piso(x, z, andar), z); }
  lugarSob(px: number, py: number): Lugar { const p = this.palco!, { id: q, x, y, z } = this.tocar(px, py), i = q ? this.loja.mapa.itens.find((k) => k.id === q) : null, liso = p.plano && !p.andar;
    // Com as casas fechadas dá para tocar qualquer piso: vale o da parede tocada.
    const andar = i?.tipo === 'edificio' ? prender(Math.floor((y - p.baseDe(i) + 0.01) / i.altura), [0, (i.andares ?? 1) - 1]) : undefined; return { x, y: liso ? y : Math.max(0, y - p.piso(x, z)), z, ...(andar !== undefined && { andar }) }; }
  itemSob(px: number, py: number): Item | null { const { id: q } = this.tocar(px, py); return q ? this.loja.mapa.itens.find((i) => i.id === q) ?? null : null; }
  portaSob(px: number, py: number) { const t = this.tocar(px, py), p = portaEm(this.loja.mapa, t.x, t.z, 4 / this.escala, this.lugarSob(px, py).andar ?? this.loja.andar); return p && (t.id === p.item || t.id === null || this.itemSob(px, py)?.tipo === 'calcada') ? p : null; }
  deslizar(dx: number, dy: number): void { this.palco!.camera.arrastar(dx, dy); }
  meio(): Ponto { const { x, z } = this.palco!.camera.alvo; return { x, z }; }
  rumo(dx: number, dz: number): readonly [number, number] { const g = -Math.round(this.palco!.camera.giro / (Math.PI / 2)) * (Math.PI / 2), c = Math.round(Math.cos(g)), s = Math.round(Math.sin(g)); return [dx * c - dz * s + 0, dx * s + dz * c + 0]; }
  mostrar(x: number, z: number): void { const [px, py] = this.naTela(x, z), w = this.tela.clientWidth, h = this.tela.clientHeight, b = 40; this.palco!.camera.arrastar(px < b ? b - px : px > w - b ? w - b - px : 0, py < b ? b - py : py > h - b ? h - b - py : 0); }
  cursor(c: string): void { this.tela.style.cursor = c; }

  // ——— botões ———
  mudarModo(m: Modo): void { this.palco?.mudarModo(m); this.modos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m))); }
  mudarAndar(sim: boolean): void { this.palco?.mudarAndar(sim); this.pintarAndar(); }
  mudarDesenho(v: string): void { if (!this.palco || !DESENHOS.some(([d]) => d === v)) return; this.palco.grossura = v === 'liso' ? null : (v as Grossura); this.desenho!.value = v; }
  vistaDoJogo(): void { const p = this.palco; if (!p) return; p.camera.giro = JOGO.giro; p.camera.inclina = JOGO.inclina; p.enquadrar(); }
  tamanho(w: number, h: number): void { this.sobre?.tamanho(w, h); this.palco?.tamanho(w, h); this.palco?.pedir(); }
}
