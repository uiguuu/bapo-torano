import type { PoseDeFoto } from '../../cena/retrato.ts';
import type { Mundo } from '../../sim/mundo.ts';
import { classificar, type Colocado, type Placar } from '../../sim/placar.ts';
import type { Feito } from '../../sim/tipos.ts';
import { $, botao, el, plural } from '../dom.ts';
import { comeco, listasCompletas, manchete } from '../resumo.ts';
import { calcada, muro, pe, pincelada, preco } from '../tinta/materiais.ts';
import { entortar, nova, por } from '../tinta/pincel.ts';
import { cartaz, type DadosDaTira, type DadosDoCartaz, type Fotografo, raioDaTira, seloDaTira, seloDoCartaz, tira } from './cartaz.ts';
import { type Grade, situar, vestir } from './grade.ts';

interface Acoes { outra: () => void; fechou: () => void; selecionar: (id: number) => void; foto: Fotografo }
const TIRAS = 4;
/** A cara de cada um sai do que ele mais fez na rodada. */
const JEITO: Partial<Record<Feito, PoseDeFoto>> = { objeto: 'garrafa', garrafa: 'garrafa', eliminacao: 'socando', nocaute: 'socando', queda: 'socando', jogado: 'socando', mesa: 'escudo', armadilha: 'escudo', cadeia: 'parado', vidro: 'garrafa' };
const GIROS: Partial<Record<PoseDeFoto, number>> = { garrafa: 0, socando: 0.25, escudo: 0.45 };
/** Se a cara já apareceu numa tira de cima, vale a segunda coisa que ele mais fez. Sem nada diferente para mostrar, ele só posa, cada um olhando para um lado. */
function posar(quem: Colocado[]): Pick<DadosDaTira, 'pose' | 'giro'>[] {
  const usadas = new Set<PoseDeFoto>(['parado']);
  return quem.map((c, k) => { const f = c.pessoa.bagunca.feitos, pose = (Object.keys(f) as Feito[]).filter((x) => f[x] > 0).sort((a, b) => f[b] - f[a]).map((x) => JEITO[x] ?? 'parado').find((x) => !usadas.has(x)) ?? 'parado'; usadas.add(pose); return { pose, giro: GIROS[pose] ?? [-0.45, 0.4, -0.15, 0.5][k] }; });
}

/** O que vai escrito no cartaz grande. */
function dadosDoCartaz(m: Mundo, p: Placar): DadosDoCartaz {
  const { titulo, texto } = manchete(p), v = p.vencedores, motivo = comeco(m); if (!v.length) return { chamada: 'Fim da rodada', nomes: [titulo], pontos: 0, poses: [m.pessoas.length > m.mortes.length ? 'parado' : 'apagado'], tituloDoTexto: 'Como acabou', texto };
  const nomes = v.length === 1 ? [v[0].pessoa.nome] : v.length === 2 ? v.map((c) => c.pessoa.nome) : [v[0].pessoa.nome, `e mais ${v.length - 1}`];
  return { chamada: v.length > 1 ? 'Deu empate' : 'Venceu a rodada', nomes, pontos: v[0].pontos, poses: v.length > 1 ? ['comemorando', 'comemorando'] : ['comemorando'], tituloDoTexto: motivo ? 'Como começou' : 'Como acabou', texto: motivo || texto };
}

/** O fim da rodada: um muro com o cartaz de quem venceu e as tiras de quem veio atrás. As peças são sempre as mesmas; a cada rodada só a pintura muda. */
export class Resultado {
  private a: Acoes;
  private grade: Grade | null = null;
  private dados: { cartaz: DadosDoCartaz; tiras: DadosDaTira[] } | null = null;
  private tiras: { li: HTMLElement; b: HTMLButtonElement; id: number }[];
  private muroPronto = '';
  private campeao = -1;
  constructor(a: Acoes) {
    this.a = a; const ver = (id: number) => { if (id >= 0) { this.fechar(); a.selecionar(id); } };
    this.tiras = Array.from({ length: TIRAS }, (_, k) => { const li = el('li'), b = botao('', () => ver(this.tiras[k].id), 'peca'); li.append(b); $('podio').append(li); return { li, b, id: -1 }; });
    $('campeao').onclick = () => ver(this.campeao); $('mais-uma').onclick = a.outra; $('ver-bairro').onclick = () => { this.fechar(); $('placar').focus(); };
  }
  get aberto(): boolean { return !$('resumo').hidden; }
  fechar(): void { if (this.aberto) this.a.fechou(); $('resumo').hidden = true; $<HTMLDetailsElement>('completo').open = false; document.body.classList.remove('no-resultado'); }

  mostrar(m: Mundo): void {
    const p = classificar(m.pessoas, m.mortes), { titulo, texto } = manchete(p), motivo = comeco(m), v = p.vencedores.length; this.campeao = p.vencedores[0]?.pessoa.id ?? -1;
    const outros = p.ranking.slice(v || 0, (v || 0) + TIRAS), poses = posar(outros); this.dados = { cartaz: dadosDoCartaz(m, p), tiras: outros.map((c, k) => ({ lugar: `${c.posicao}º`, nome: c.pessoa.nome, pontos: c.pontos, ...poses[k] })) };
    // o texto de verdade, para leitor de tela, busca e cópia; a pintura repete o que está aqui
    $('resumo-t').textContent = titulo; $('chamada').textContent = v > 1 ? 'Ninguém desempatou' : v ? 'Vencedor da rodada' : ''; $('chamada').hidden = !v;
    $('explica').textContent = texto; $('comeco').textContent = motivo ? `Como começou: ${motivo}.` : ''; $('campeao').hidden = !v;
    this.tiras.forEach((t, k) => { const c = outros[k]; t.li.hidden = !c; t.id = c?.pessoa.id ?? -1; for (const s of [...t.b.querySelectorAll('span')]) s.remove(); if (c) t.b.append(el('span', 'posicao oculto', `${c.posicao}º `), el('span', 'nome oculto', c.pessoa.nome), el('span', 'pontos oculto', `, ${plural(c.pontos, 'ponto', 'pontos')}`)); });
    $('folha').replaceChildren(...listasCompletas(m, p, (id) => { this.fechar(); this.a.selecionar(id); })); $('folha').scrollTop = 0;
    $('resumo').hidden = false; document.body.classList.add('no-resultado'); $('mural').scrollTop = 0; this.pintar();
  }
  redesenhar(g: Grade): void { this.grade = g; if (this.aberto) this.pintar(); }

  private pintar(): void {
    const { grade: g, dados: d } = this; if (!g || !d) return; const { n, W, H, emPe, monitor, fim: s } = g, q = (v: number) => Math.round(v * s);
    const x0 = monitor ? Math.round((W - q(640)) / 2) : 0, fim = W - x0, base = monitor ? H - Math.round((H - q(360)) * 0.22) : H; // no computador, tudo fica no meio da janela, em pé na calçada
    const mw = emPe ? W : q(484), topo = emPe ? 11 : (monitor ? base - q(360) : 0) + q(20), piso = base - (emPe ? 0 : q(16)), chave = [n, W, H, monitor].join();
    if (chave !== this.muroPronto) {
      this.muroPronto = chave; const f = nova(W, H); por(f, muro(mw, H, topo, piso, !emPe, monitor), x0, 0); if (!emPe) por(f, calcada(W, H - piso), 0, piso);
      if (!emPe) for (const x of [q(14), q(142) - q(22)]) pe(f, fim - q(148) + x, base - q(130), q(130) - 6);
      vestir($('resumo'), f, n);
    }
    const quantas = d.tiras.length, ah = emPe && n > 1 ? 30 : n === 1 ? 24 : 19, embaixo = emPe ? 50 + ah : 0, alto = H - embaixo - (topo + 8), th = emPe ? 37 : 0;
    const cw = emPe ? W - 10 : q(244), ch = emPe ? Math.round(Math.min(cw * (quantas ? 1.45 : 1.8), Math.max(158, alto - quantas * (th + 2) - 6))) : piso - topo - q(18), cx = emPe ? 4 : x0 + q(10), cy = emPe ? 1 : topo + q(11);
    situar($('mural'), n, 0, emPe ? topo + 8 : 0, W, emPe ? alto : H); $('mural').style.setProperty('--altura', `${(emPe ? ch + 4 + quantas * (th + 2) + 8 : H) * n}px`);
    situar($('cartaz'), n, cx, cy, cw, ch); situar($('campeao'), n, cx, cy, cw, ch); vestir($('cartaz'), entortar(cartaz(cw, ch, d.cartaz, this.a.foto), emPe ? -1 : -2, emPe ? 3 : 4), n);
    const e = $('selo'), pts = d.cartaz.pontos; e.hidden = !pts; if (pts) { const p = seloDoCartaz(cw, ch, pts); const [, dois] = d.cartaz.poses; situar(e, n, dois ? cx + Math.round((cw - p.canvas.width) / 2) : cx + cw - p.canvas.width + (emPe ? 0 : q(6)), cy + Math.round(emPe ? 20 : 29 * s), p.canvas.width, p.canvas.height); vestir(e, p, n); }
    const y0 = emPe ? ch + 6 : topo + q(12), passo = emPe ? th + 2 : (piso - y0 - q(3)) / TIRAS, h = emPe ? th : Math.round(Math.min(passo - q(7), 78 * s)), r = raioDaTira(h);
    const bw = emPe ? W - 12 : q(142), bx = emPe ? 6 : fim - bw - q(4), tw = emPe ? W - 14 : Math.min(q(214), bx - x0 - 2 - q(267) - r - 2); // o selo passa da tira, mas para antes da placa
    d.tiras.forEach((t, k) => {
      const dx = emPe ? 0 : q([0, 5, -2, 4][k]), x = emPe ? 4 : x0 + q(262) + dx, y = Math.round(y0 + k * passo + (passo - h) / 2), papel = entortar(tira(tw, h, k, t, this.a.foto, emPe ? 2 * r + 2 : r + 9), emPe ? 0 : [2, -2, 1, -2][k], emPe ? 2 : 3), z = seloDaTira(h, t.pontos), dz = tw - r - 3 - (emPe ? r - 6 : 0), tudo = nova(Math.max(papel.canvas.width, dz + z.canvas.width), papel.canvas.height + 2);
      por(tudo, papel, 0, 0); por(tudo, z, dz, (h - z.canvas.height) / 2 + 1); const { b } = this.tiras[k]; situar(b, n, x, y, tw, h); vestir(b, tudo, n);
    });
    const bh = emPe ? 38 : q(92), by = emPe ? H - bh - 5 : base - q(122), o = preco(bw, bh); pincelada(o, emPe ? ['Outra rodada'] : ['Outra', 'rodada'], emPe ? 7 : q(10), bh - (emPe ? 14 : q(20)));
    situar($('mais-uma'), n, bx, by, bw, bh); vestir($('mais-uma'), entortar(o, 0, 4), n);
    const metade = Math.round((bw - 4) * 0.45); situar($('ver-bairro'), n, bx, emPe ? by - ah - 4 : by - ah - q(9), emPe ? metade : bw, ah); situar($('abrir-completo'), n, emPe ? bx + metade + 4 : bx, emPe ? by - ah - 4 : by - 2 * ah - q(13), emPe ? bw - metade - 4 : bw, ah);
    const ft = topo + (emPe ? 4 : q(12)); situar($('papelao'), n, emPe ? 3 : x0 + q(12), ft, emPe ? W - 6 : mw - q(26), (emPe ? by - ah - 8 : piso - q(6)) - ft);
  }
}
