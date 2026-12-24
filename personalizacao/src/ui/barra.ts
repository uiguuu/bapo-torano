import { ANIMACOES } from '../bapinho/animacoes.ts';
import type { Palco } from '../cena/palco.ts';
import type { Distancia } from '../cena/rua.ts';
import { cria, icone, trocarIcone, type Icone } from './dom.ts';

const VISTAS: [Distancia, string][] = [['perto', 'Perto'], ['briga', 'Média'], ['bairro', 'Bairro inteiro']];

/** Barra de baixo: animação, câmera, pixel art e a vista da rua. */
export class Barra {
  readonly raiz: HTMLElement; private palco: Palco; private escolha = cria('select', { rotulo: 'Animação' }, ...ANIMACOES.map((a) => cria('option', { attrs: { value: a.id } }, a.nome))); private pausa: HTMLButtonElement; private pixel: HTMLButtonElement; private rua: HTMLButtonElement; private vistas: HTMLButtonElement[]; aoMudar: () => void = () => {};
  constructor(palco: Palco) {
    this.palco = palco; const b = (i: Icone, rotulo: string, clique: () => void) => cria('button', { classe: 'botao so-icone', rotulo, dica: rotulo, clique }, icone(i)), chave = (texto: string, clique: () => void) => cria('button', { classe: 'botao chave', clique }, texto), passo = (n: number) => { const i = ANIMACOES.findIndex((a) => a.id === this.escolha.value); this.tocar(ANIMACOES[(i + n + ANIMACOES.length) % ANIMACOES.length].id); };
    this.escolha.addEventListener('change', () => this.tocar(this.escolha.value)); this.pausa = b('pausa', 'Pausar', () => { palco.pausado = !palco.pausado; this.atualizar(); });
    this.pixel = chave('Pixel art', () => { palco.pixel = !palco.pixel; this.atualizar(); }); this.rua = chave('Ver na rua', () => { palco.irPara(!palco.naRua); this.atualizar(); this.aoMudar(); });
    this.vistas = VISTAS.map(([id, nome]) => { const x = chave(nome, () => { palco.daRua!.distancia = id; palco.daRua!.apontar(); this.atualizar(); }); x.dataset.vista = id; return x; });
    this.raiz = cria('div', { classe: 'barra', attrs: { role: 'toolbar', 'aria-label': 'Animação e câmera' } },
      cria('div', { classe: 'grupo so-provador' }, b('antes', 'Animação anterior', () => passo(-1)), this.escolha, b('depois', 'Próxima animação', () => passo(1))), cria('div', { classe: 'grupo so-rua' }, ...this.vistas, chave('Onde ele está?', () => palco.daRua!.apontar())),
      cria('div', { classe: 'grupo' }, this.pausa), cria('div', { classe: 'grupo so-provador' }, b('esquerda', 'Girar para a esquerda', () => palco.girar(-Math.PI / 4, true)), b('direita', 'Girar para a direita', () => palco.girar(Math.PI / 4, true)), b('menos', 'Afastar', () => palco.aproximar(1 / 1.3)), b('mais', 'Aproximar', () => palco.aproximar(1.3)), chave('De frente', () => palco.deFrente())), cria('div', { classe: 'grupo' }, this.pixel, this.rua));
    this.atualizar();
  }
  tocar(id: string): void { this.escolha.value = id; this.palco.pausado = false; this.palco.tocar(id); this.atualizar(); }
  atualizar(): void {
    const p = this.palco, r = p.pausado ? 'Continuar' : 'Pausar'; trocarIcone(this.pausa, p.pausado ? 'tocar' : 'pausa'); this.pausa.setAttribute('aria-label', r); this.pausa.title = r; this.pixel.setAttribute('aria-pressed', String(p.pixel)); this.rua.setAttribute('aria-pressed', String(p.naRua)); document.body.classList.toggle('na-rua', p.naRua);
    for (const v of this.vistas) v.setAttribute('aria-pressed', String(v.dataset.vista === p.daRua?.distancia));
  }
}
