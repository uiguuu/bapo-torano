import type { Loja } from '../app/loja.ts';
import { JOGO } from '../cena/camera.ts';
import type { Modo } from '../cena/construcoes.ts';
import { Palco } from '../cena/palco.ts';
import { passagemDeEdificio } from '../modelo/geometria.ts';
import { fatorDaRoda, ouvirPonteiro, type Toque } from '../planta/ponteiro.ts';
import { botao, el, icone, id } from './dom.ts';

const MODOS: readonly [Modo, string, string][] = [['abertas', 'Abertas', 'Sem telhado e com as paredes da frente baixas'], ['fechadas', 'Fechadas', 'Com telhado e paredes inteiras'], ['cortadas', 'Cortadas', 'Tudo cortado na altura da cintura']];

/** Painel da prévia: liga botões e ponteiro à cena 3D. Se o navegador não tiver WebGL, explica e a planta segue funcionando. */
export class Maquete {
  readonly palco: Palco | null;
  constructor(loja: Loja, aoMudar: () => void) {
    const tela = id<HTMLCanvasElement>('maquete'), barra = id('barra-maquete');
    let palco: Palco | null = null; try { palco = new Palco(tela); } catch { /* segue sem 3D */ }
    this.palco = palco;
    if (!palco) { tela.hidden = true; const p = id('sem-3d'); p.hidden = false; p.textContent = 'Este navegador não abriu o 3D. A planta, os avisos e os arquivos funcionam normalmente. Ligar a aceleração de vídeo do navegador costuma resolver.'; return; }
    const cam = palco.camera, rodar = (r: number) => { cam.giro += r; cam.aplicar(); palco.virou(); this.remarcar(loja); }, modos = MODOS.map(([m, nome, dica]) => el('button', { type: 'button', title: dica, 'data-modo': m, 'aria-pressed': String(palco.modo === m), aoClick: () => { this.mudarModo(m, loja); aoMudar(); } }, nome));
    this.modos = modos;
    const andar = el('button', { type: 'button', className: 'so-icone', id: 'andar', aoClick: () => { palco.mudarAndar(!palco.andando); pintarAndar(); aoMudar(); } }), pintarAndar = () => { const t = palco.andando ? 'Parar os pedestres dos trajetos' : 'Fazer os pedestres dos trajetos andarem'; andar.replaceChildren(icone(palco.andando ? 'parar' : 'andar')); andar.title = t; andar.setAttribute('aria-label', t); }; this.pintarAndar = pintarAndar;
    barra.append(el('div', { className: 'grupo', role: 'group', 'aria-label': 'Vista da maquete' }, botao('menos', 'Afastar a maquete', () => { cam.aproximar(1 / 1.3); palco.pedir(); }, { mudo: true }), botao('mais', 'Aproximar a maquete', () => { cam.aproximar(1.3); palco.pedir(); }, { mudo: true }), botao('anti', 'Girar a maquete para a esquerda', () => rodar(-Math.PI / 8), { mudo: true }), botao('horario', 'Girar a maquete para a direita', () => rodar(Math.PI / 8), { mudo: true }), botao('jogo', 'Vista do jogo', () => this.vistaDoJogo(loja), { id: 'vista-do-jogo' })),
      el('div', { className: 'grupo', role: 'group', 'aria-label': 'Como mostrar as casas' }, el('span', { className: 'so-leitor' }, 'Casas'), ...modos), andar); pintarAndar();

    let ultimo: Toque | null = null, gira = false, andou = 0;
    ouvirPonteiro(tela, {
      baixa: (t) => { ultimo = t; andou = 0; gira = t.ev.button === 2 || t.ev.shiftKey; tela.classList.add('arrastando'); },
      move: (t) => { if (!ultimo) return; const dx = t.x - ultimo.x, dy = t.y - ultimo.y; ultimo = t; andou += Math.abs(dx) + Math.abs(dy); if (gira) { cam.rodar(dx, dy); palco.virou(); this.remarcar(loja); } else { cam.arrastar(dx, dy); palco.pedir(); } },
      solta: (t, cancelado) => { ultimo = null; tela.classList.remove('arrastando'); if (cancelado || andou > 4 || t.ev.button !== 0) return; const i = palco.acertar(t.x, t.y); if (loja.ferramenta.tipo !== 'selecionar') loja.usar({ tipo: 'selecionar' }); loja.escolher(i ? [i] : []); },
      dois: (dx, dy, f, x, y) => { cam.arrastar(dx, dy); cam.aproximar(f, x - tela.clientWidth / 2, y - tela.clientHeight / 2); palco.pedir(); },
      roda: (ev, x, y) => { cam.aproximar(fatorDaRoda(ev), x - tela.clientWidth / 2, y - tela.clientHeight / 2); palco.pedir(); },
    });
  }
  private modos: HTMLButtonElement[] = [];
  private pintarAndar: () => void = () => {};
  mudarModo(m: Modo, loja: Loja): void { this.palco?.mudarModo(m); this.modos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m))); this.remarcar(loja); }
  mudarAndar(sim: boolean): void { this.palco?.mudarAndar(sim); this.pintarAndar(); }
  vistaDoJogo(loja: Loja): void { const p = this.palco; if (!p) return; p.camera.giro = JOGO.giro; p.camera.inclina = JOGO.inclina; p.enquadrar(); this.remarcar(loja); }
  remarcar(loja: Loja): void { const p = loja.porta, e = p && loja.mapa.itens.find((i) => i.id === p.item); this.palco?.marcar(loja.selecao, e && e.tipo === 'edificio' && e.portas[p.indice] ? passagemDeEdificio(e, e.portas[p.indice], p.indice) : null); }
}
