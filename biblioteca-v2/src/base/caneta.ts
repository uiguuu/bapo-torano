import type { Grupo, Lado, Modulo, Peca, Ponto, Porta } from './tipos.ts';

const mil = (v: number) => { const r = Math.round(v * 1000) / 1000; return r === 0 ? 0 : r; };

/** O contrato pede #RRGGBB; aqui também se escreve #fff. */
const hex = (c: string) => (c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c).toLowerCase();

/** Meias medidas das lajes: do lado reto do octógono até o outro, em passos iguais. Duas lajes dão um quadrado de cantos cortados. */
const chanfros = (n: number): [number, number][] => n < 2 ? [[0.8, 0.8]] : Array.from({ length: n }, (_, i) => { const reto = n === 2 ? 0.74 : 0.46, t = i / (n - 1); return [0.97 - t * (0.97 - reto), reto + t * (0.97 - reto)]; });

interface Lugar { x: number; y: number; z: number; giro: number }

/**
 * Desenha com caixas. Aqui a altura é sempre a da BASE da caixa; a exportação converte para o centro.
 * em() muda a origem e gira em quartos de volta, então um móvel é escrito uma vez, de frente para +Z.
 */
export class Caneta {
  readonly pecas: Peca[] = [];
  readonly portas: Porta[] = [];
  readonly passagens: Porta[] = [];
  readonly pontos: Ponto[] = [];
  private aqui: Lugar = { x: 0, y: 0, z: 0, giro: 0 };
  private grupo: Grupo = 'detalhe';
  private elemento = '';
  private lado: Lado | undefined;
  private quantos = new Map<string, number>();
  private semente = 7;

  /** Sorteio fixo: gerar de novo dá sempre o mesmo arquivo. */
  sorte(): number { this.semente = (this.semente * 48271) % 2147483647; return this.semente / 2147483647; }
  escolher<T>(l: readonly T[]): T { return l[Math.floor(this.sorte() * l.length)]; }

  private ponta(x: number, z: number): [number, number] {
    const { giro } = this.aqui;
    const [a, b] = giro === 0 ? [x, z] : giro === 1 ? [z, -x] : giro === 2 ? [-x, -z] : [-z, x];
    return [this.aqui.x + a, this.aqui.z + b];
  }

  em(x: number, z: number, giro: number, desenhar: () => void, y = 0): this {
    const antes = this.aqui, [nx, nz] = this.ponta(x, z);
    this.aqui = { x: nx, y: antes.y + y, z: nz, giro: (antes.giro + giro + 4) % 4 };
    desenhar(); this.aqui = antes; return this;
  }
  /** Tudo que for desenhado dentro pertence ao mesmo objeto. O nome de fora vale mais que o de dentro. */
  objeto(nome: string, grupo: Grupo, desenhar: () => void): this {
    if (this.elemento) { desenhar(); return this; }
    const n = (this.quantos.get(nome) ?? 0) + 1; this.quantos.set(nome, n);
    this.elemento = `${nome}-${n}`; this.grupo = grupo;
    desenhar(); this.elemento = ''; this.grupo = 'detalhe'; return this;
  }
  /** Coisas presas numa parede alta. */
  naParede(lado: Lado, desenhar: () => void): this { const a = this.lado; this.lado = lado; desenhar(); this.lado = a; return this; }

  private por(cor: string, w: number, h: number, d: number, x: number, y: number, z: number, solido: boolean, opacidade?: number): this {
    const [px, pz] = this.ponta(x, z), torto = this.aqui.giro % 2 === 1;
    const p: Peca = { tipo: 'caixa', x: mil(px), y: mil(this.aqui.y + y + h / 2), z: mil(pz), largura: mil(torto ? d : w), altura: mil(h), profundidade: mil(torto ? w : d), cor: hex(cor), solido };
    p.grupo = this.grupo; if (this.elemento) p.elemento = this.elemento;
    if (opacidade !== undefined) p.opacidade = opacidade;
    if (this.lado) p.corte = this.lado;
    this.pecas.push(p); return this;
  }
  /** Detalhe: aparece, mas não barra ninguém. */
  p(cor: string, w: number, h: number, d: number, x: number, y: number, z: number): this { return this.por(cor, w, h, d, x, y, z, false); }
  /** Sólida: barra a passagem. */
  s(cor: string, w: number, h: number, d: number, x: number, y: number, z: number): this { return this.por(cor, w, h, d, x, y, z, true); }
  vidro(w: number, h: number, d: number, x: number, y: number, z: number, cor = '#bfe3ea', opacidade = 0.34): this { return this.por(cor, w, h, d, x, y, z, false, opacidade); }

  /** Disco ou coluna de pé, com contorno de octógono: quatro lados retos e n lajes cruzadas chanfrando os cantos. */
  disco(cor: string, r: number, h: number, x: number, y: number, z: number, n = 2, solido = false): this {
    chanfros(n).forEach(([a, b], i) => this.por(cor, 2 * r * a, h, 2 * r * b, x, y, z, solido && (n === 2 || i === n >> 1)));
    return this;
  }
  /** Roda em pé com o eixo em X ou Z. yc é a altura do centro. */
  roda(cor: string, r: number, grossa: number, x: number, yc: number, z: number, eixo: 'x' | 'z', n = 3): this {
    for (const [a, b] of chanfros(n)) {
      const c = 2 * r * a, h = 2 * r * b;
      if (eixo === 'x') this.p(cor, grossa, h, c, x, yc - h / 2, z); else this.p(cor, c, h, grossa, x, yc - h / 2, z);
    }
    return this;
  }

  ponto(x: number, z: number, uso: string, nome?: string, olhar?: number, assento?: [number, number, number]): this {
    const [px, pz] = this.ponta(x, z), p: Ponto = { x: mil(px), z: mil(pz), uso };
    if (nome) p.nome = nome;
    if (olhar !== undefined) p.olhar = (((olhar + this.aqui.giro * 90) % 360) + 360) % 360;
    if (assento) { const [ax, az] = this.ponta(assento[0], assento[2]); p.assento = { x: mil(ax), y: mil(this.aqui.y + assento[1]), z: mil(az) }; }
    this.pontos.push(p); return this;
  }
  porta(p: Porta): this { const [x, z] = this.ponta(p.x, p.z); this.portas.push({ ...p, x: mil(x), z: mil(z) }); return this; }
  passagem(p: Porta): this { const [x, z] = this.ponta(p.x, p.z); this.passagens.push({ ...p, x: mil(x), z: mil(z) }); return this; }

  modulo(m: Pick<Modulo, 'id' | 'nome' | 'largura' | 'profundidade' | 'categoria' | 'descricao'>): Modulo {
    const r: Modulo = { ...m, pecas: this.pecas, portas: this.portas, pontos: this.pontos };
    if (this.passagens.length) r.passagens = this.passagens;
    return r;
  }
}
