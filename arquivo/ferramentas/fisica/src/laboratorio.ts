import { type Ajuste, type Cena, chave, escolha, faixa, padroes, type Valores } from './cenas/cena.ts';
import { CENAS } from './cenas/lista.ts';
import { Palco } from './desenho/palco.ts';
import { DT, PADRAO } from './fisica/mundo.ts';
import { Sessao } from './fisica/sessao.ts';
import { Diagnostico } from './ui/diagnostico.ts';
import { criar, escolherUm, um } from './ui/dom.ts';
import { formulario } from './ui/formulario.ts';
import { type Ferramenta, ligarPonteiro } from './ui/ponteiro.ts';

const SUB = [1, 2, 4];
const AVANCADO: Ajuste[] = [
  faixa('semente', 'Semente do sorteio', 1, 99, 1, PADRAO.semente), faixa('limite', 'Limite de corpos soltos', 100, 1000, 50, PADRAO.limite), faixa('gravidade', 'Gravidade', 1, 20, 0.1, PADRAO.gravidade, ' m/s²'),
  escolha('sub', 'Precisão do motor', ['1 conta por passo', '2 contas por passo', '4 contas por passo'], 1), escolha('visual', 'Visual', ['Original', 'Pixel art']), chave('colisores', 'Mostrar formas de colisão'), chave('sombra', 'Sombras', 1),
];

/** O navegador compila o motor aos poucos, na primeira vez que cada parte roda. Um ensaio curto na abertura tira esse engasgo da primeira batida. */
function aquecer(): void {
  for (const id of ['parede', 'batida']) { const c = CENAS.find((x) => x.id === id)!, s = new Sessao(c, padroes(c)); s.mandar({ t: 'disparar' }); for (let i = 0; i < 45; i++) s.avancar(); s.mundo.descartar(); }
}

/** Junta simulação, desenho e controles. O relógio da tela só decide quantos passos fixos dar. */
export class Laboratorio {
  readonly palco: Palco;
  readonly diag = new Diagnostico();
  sessao!: Sessao;
  pausado = false; ritmo = 1;
  /** Nos testes, o relógio fica parado e os passos são dados à mão. */
  manual = false;
  private valores = new Map<string, Valores>();
  private avancado: Valores = Object.fromEntries(AVANCADO.map((a) => [a.id, a.valor]));
  private cena: Cena = CENAS[0];
  private ferramenta: Ferramenta = 'mover';
  private seguindo = false; private sobra = 0; private antes = 0; private tela = um<HTMLCanvasElement>('#tela');
  private marcarRitmo: (v: number) => void; private marcarMao: (v: Ferramenta) => void;

  constructor() {
    aquecer(); this.palco = new Palco(this.tela);
    CENAS.forEach((c) => { const b = criar('button', { type: 'button', textContent: c.nome }); b.dataset.cena = c.id; b.onclick = () => this.abrir(c.id); um('#cenas nav').append(b); });
    this.marcarMao = escolherUm<Ferramenta>(um('#mao'), [
      { nome: 'Pegar', v: 'mover', dica: 'Arrastar um objeto ou Bapinho (1)' }, { nome: 'Empurrar', v: 'empurrar', dica: 'Clique para dar um tranco (2)' }, { nome: 'Jogar bola', v: 'jogar', dica: 'Clique para jogar uma bola de demolição (3)' },
      { nome: 'Isqueiro', v: 'acender', dica: 'Clique em algo que queime (4)' }, { nome: 'Apagar', v: 'apagar', dica: 'Clique ou arraste sobre o fogo (5)' }, { nome: 'Explodir', v: 'explodir', dica: 'Clique para uma explosão (6)' },
    ], (v) => { this.ferramenta = v; }); this.marcarMao('mover');
    this.marcarRitmo = escolherUm(um('#ritmo'), [{ nome: '1×', v: 1, dica: 'Velocidade normal' }, { nome: '½', v: 0.5, dica: 'Metade da velocidade' }, { nome: '¼', v: 0.25, dica: 'Um quarto da velocidade' }, { nome: '⅒', v: 0.1, dica: 'Um décimo da velocidade' }], (v) => { this.ritmo = v; }); this.marcarRitmo(1);
    um('#disparar').onclick = () => this.disparar(); um('#pausar').onclick = () => this.pausar(); um('#passo').onclick = () => this.umPasso();
    um('#reiniciar').onclick = () => this.reiniciar(); um('#repetir').onclick = () => this.repetir();
    um('#girar-e').onclick = () => this.palco.camera.quarto(-1); um('#girar-d').onclick = () => this.palco.camera.quarto(1);
    um('#centrar').onclick = () => { this.seguir(false); this.palco.camera.voltar(); }; um('#seguir').onclick = () => this.seguir(!this.seguindo);
    um('#ver-diag').onclick = () => this.verDiag();
    um('#padrao').onclick = () => { this.valores.delete(this.cena.id); this.abrir(this.cena.id); };
    um('#ajustes h2').onclick = () => um('#ajustes').classList.toggle('aberto');
    formulario(um('#avancado form'), AVANCADO, this.avancado, (id, v) => { this.avancado[id] = v; if (id === 'visual') this.palco.emPixel = !!v; else if (id === 'colisores') this.palco.colisores = !!v; else if (id === 'sombra') this.palco.sombras = !!v; else this.montar(); });
    ligarPonteiro(this.tela, this.palco, { mirar: (o, d) => this.sessao.mirar(o, d), mandar: (c) => this.sessao.mandar(c), ferramenta: () => this.ferramenta, soltarCamera: () => this.seguir(false) });
    addEventListener('keydown', (e) => this.tecla(e)); addEventListener('resize', () => this.caber()); addEventListener('hashchange', () => this.doEndereco());
    new ResizeObserver(() => this.caber()).observe(um('#barra'));
    this.doEndereco(); requestAnimationFrame((t) => { this.antes = t; this.quadro(t); });
  }
  private doEndereco(): void { const id = location.hash.slice(1); if (CENAS.some((c) => c.id === id)) { if (!this.sessao || id !== this.cena.id) this.abrir(id); } else if (!this.sessao) this.abrir(CENAS[0].id); }

  abrir(id: string): void {
    this.cena = CENAS.find((c) => c.id === id)!; if (location.hash.slice(1) !== id) history.replaceState(null, '', `#${id}`);
    if (!this.valores.has(id)) this.valores.set(id, padroes(this.cena));
    for (const b of document.querySelectorAll<HTMLElement>('#cenas nav button')) b.setAttribute('aria-current', String(b.dataset.cena === id));
    um('#resumo').textContent = this.cena.resumo; um('#disparar').textContent = this.cena.evento;
    formulario(um('#ajustes > form'), this.cena.ajustes, this.valores.get(id)!, (k, v) => this.ajustar(k, v));
    this.palco.camera.situar(this.cena.foco, this.cena.altura, this.cena.olhar?.[0], this.cena.olhar?.[1]); this.caber(); this.montar();
  }
  /** Mudar um ajuste recomeça a cena, para comparar sempre do mesmo ponto. */
  ajustar(id: string, v: number): void { this.valores.get(this.cena.id)![id] = v; this.montar(); }
  private montar(): void {
    this.sessao?.mundo.descartar();
    this.sessao = new Sessao(this.cena, this.valores.get(this.cena.id)!, { semente: this.avancado.semente, limite: this.avancado.limite, gravidade: this.avancado.gravidade, subpassos: SUB[this.avancado.sub] });
    this.palco.montar(this.sessao.mundo); this.recomecou();
  }
  private recomecou(): void { this.sobra = 0; this.diag.zerar(); if (this.pausado) this.pausar(); }
  disparar(): void { if (this.pausado) this.pausar(); this.sessao.mandar({ t: 'disparar' }); }
  reiniciar(): void { this.sessao.reiniciar(); this.palco.montar(this.sessao.mundo); this.recomecou(); }
  repetir(): void { this.sessao.repetir(); this.palco.montar(this.sessao.mundo); this.recomecou(); }
  pausar(): void { this.pausado = !this.pausado; um('#pausar').textContent = this.pausado ? 'Continuar' : 'Pausar'; const a = um('#aviso'); a.hidden = !this.pausado; a.textContent = 'Pausado'; }
  umPasso(): void { if (!this.pausado) this.pausar(); this.dar(1); this.sobra = DT; }
  seguir(v: boolean): void { this.seguindo = v; um('#seguir').setAttribute('aria-pressed', String(v)); }
  verDiag(v = this.diag.raiz.hidden): void { this.diag.raiz.hidden = !v; um('#ver-diag').setAttribute('aria-pressed', String(v)); }

  private dar(n: number): void { for (let i = 0; i < n; i++) { this.sessao.avancar(); this.diag.passo(this.sessao.mundo); } }
  /** Para testes e capturas: dá n passos e desenha um quadro. */
  avancar(n: number): void { this.dar(n); this.pintar(n * DT, 1); }
  private pintar(dt: number, k: number): void {
    const t = performance.now();
    if (this.seguindo) this.palco.camera.seguir(this.sessao.viva.astro?.() ?? null);
    this.palco.atualizar(this.sessao.mundo, k, dt); this.palco.desenhar(this.manual ? 1 : Math.min(0.1, (t - this.ultimaTela) / 1000)); this.ultimaTela = t;
    this.diag.quadro(t, performance.now() - t); this.diag.mostrar(this.sessao.mundo, this.palco, t);
  }
  private ultimaTela = 0;
  private quadro(t: number): void {
    requestAnimationFrame((x) => this.quadro(x)); if (this.manual) return;
    const real = Math.min(0.1, (t - this.antes) / 1000); this.antes = t;
    let dt = 0;
    if (!this.pausado) {
      dt = real * this.ritmo; this.sobra += dt;
      // Máquina lenta: a cena anda mais devagar em vez de travar tentando alcançar.
      const n = Math.min(4, Math.floor(this.sobra / DT + 1e-6)); this.dar(n); this.sobra = Math.min(DT, this.sobra - n * DT);
    }
    this.pintar(dt, Math.max(0, Math.min(1, this.sobra / DT)));
  }
  private caber(): void {
    const w = innerWidth, h = innerHeight, b = um('#barra').offsetHeight; document.documentElement.style.setProperty('--piso', `${b + 14}px`); document.documentElement.style.setProperty('--sobre', `${b + 28}px`);
    this.palco.tamanho(w, h, Math.min(2, devicePixelRatio)); this.palco.camera.margem = w > 1000 ? { e: 230, d: 276, b: b + 14 } : { e: 0, d: 0, b: b + 10 };
  }
  private tecla(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('select')) return;
    const f: Ferramenta[] = ['mover', 'empurrar', 'jogar', 'acender', 'apagar', 'explodir'], n = Number(e.key);
    if (n >= 1 && n <= 6) { this.ferramenta = f[n - 1]; this.marcarMao(this.ferramenta); return; }
    const acao: Record<string, () => void> = { ' ': () => this.pausar(), '.': () => this.umPasso(), r: () => this.reiniciar(), t: () => this.repetir(), Enter: () => this.disparar(), q: () => this.palco.camera.quarto(-1), e: () => this.palco.camera.quarto(1), c: () => um('#centrar').click(), f: () => this.seguir(!this.seguindo), d: () => this.verDiag() };
    // Com o foco num botão ou numa caixinha, espaço e Enter são deles.
    if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).matches('button, summary, input')) return;
    const a = acao[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (a) { e.preventDefault(); a(); }
  }
}
