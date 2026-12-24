import type { Caneta } from '../base/caneta.ts';
import { escrever, larguraTexto } from './letras.ts';
import { PISO } from './piso.ts';

export interface Tinta { parede: string; faixa: string; moldura: string; rodape: string; fora?: string }
export interface Vao { x: number; largura: number }
export interface Sala {
  L: number; P: number; tinta: Tinta;
  portas: Vao[];
  /** Fachada de vidro ou mureta cheia. */
  vitrine?: boolean;
  /** Portas nas laterais, na posição z. */
  laterais?: { lado: 'direita' | 'esquerda'; z: number; largura: number }[];
  alto?: number;
  /** Quanto a parede alta do fundo avança pelas laterais. */
  volta?: number;
  /** Loja dentro de um terreno maior: as portas dela viram passagens internas. */
  interna?: boolean;
}
export const GROSSA = 0.2, BAIXA = 1.05, ALTA = 2.6;

/** Parede baixa ao longo de X, no centro da linha z. Corte de maquete: dá para ver por cima. */
export function mureta(c: Caneta, w: number, x: number, z: number, t: Tinta, vidro: boolean): void {
  c.objeto(vidro ? 'vitrine' : 'mureta', 'estrutura', () => {
    if (!vidro) { c.s(t.fora ?? t.parede, w, BAIXA - 0.07, 0.16, x, 0, z).p(t.faixa, w - 0.012, 0.42, 0.19, x, 0, z).p(t.moldura, w, 0.07, GROSSA, x, BAIXA - 0.07, z); return; }
    c.s(t.faixa, w, 0.4, 0.16, x, 0, z).p(t.rodape, w - 0.012, 0.1, GROSSA, x, 0, z).p(t.moldura, w, 0.06, GROSSA, x, 0.4, z).p(t.moldura, w, 0.07, 0.12, x, BAIXA - 0.07, z).vidro(w, BAIXA - 0.53, 0.03, x, 0.46, z);
    const n = Math.max(1, Math.round(w / 1.7));
    for (let i = 1; i < n; i++) c.p(t.moldura, 0.07, BAIXA - 0.53, 0.09, x - w / 2 + (i * w) / n, 0.46, z);
  });
}
export function pilar(c: Caneta, cor: string, x: number, z: number, h = 1.25, lado = 0.24): void {
  c.objeto('pilar', 'estrutura', () => c.s(cor, lado, h, lado, x, 0, z));
}

/** Quatro paredes com vãos de verdade: fundo alto, laterais e fachada baixas. */
export function sala(c: Caneta, s: Sala): void {
  const { L, P, tinta: t } = s, alto = s.alto ?? ALTA, volta = s.volta ?? 0.9, meio = GROSSA / 2, zf = P / 2 - meio, xl = L / 2 - meio;
  // fundo
  // a metade de baixo fica sempre; a de cima pode ser recortada quando a câmera olha por trás
  c.objeto('parede-fundo', 'estrutura', () => {
    c.s(t.parede, L - 0.04, 0.99, 0.16, 0, 0, -zf).p(t.faixa, L - 0.02, 0.95, 0.19, 0, 0, -zf).p(t.moldura, L - 0.02, 0.05, GROSSA, 0, 0.95, -zf).p(t.rodape, L, 0.12, GROSSA, 0, 0, -zf);
    c.naParede('fundo', () => c.p(t.parede, L - 0.04, alto - 1.07, 0.16, 0, 0.99, -zf).p(t.moldura, L, 0.08, GROSSA, 0, alto - 0.08, -zf));
  });
  // laterais
  for (const [lado, sx] of [['direita', 1], ['esquerda', -1]] as const) {
    const vaos = (s.laterais ?? []).filter((v) => v.lado === lado).sort((a, b) => a.z - b.z);
    c.objeto(`volta-${lado}`, 'estrutura', () => c.naParede('fundo', () => c.p(t.parede, 0.16, alto - BAIXA - 0.08, volta, sx * xl, BAIXA, -P / 2 + GROSSA + volta / 2 - 0.02).p(t.moldura, GROSSA, 0.08, volta, sx * xl, alto - 0.08, -P / 2 + GROSSA + volta / 2)));
    let z0 = -P / 2 + GROSSA - 0.03;
    const trecho = (z1: number) => { const w = z1 - z0; if (w > 0.05) c.em(sx * xl, (z0 + z1) / 2, 1, () => mureta(c, w, 0, 0, { ...t, fora: t.parede }, false)); };
    for (const v of vaos) {
      trecho(v.z - v.largura / 2 - 0.23); z0 = v.z + v.largura / 2 + 0.23;
      for (const k of [-1, 1]) pilar(c, t.moldura, sx * (L / 2 - 0.12), v.z + k * (v.largura / 2 + 0.12));
      soleira(c, t.rodape, sx * xl, v.z, GROSSA, v.largura);
      c.porta({ x: sx * (L / 2), z: v.z, largura: v.largura, lado, tipo: v.largura > 2.6 ? 'veiculo' : 'pedestre' });
    }
    trecho(P / 2 - 0.24);
  }
  // fachada
  let x0 = -L / 2 + 0.24;
  for (const v of [...s.portas].sort((a, b) => a.x - b.x)) {
    const x1 = v.x - v.largura / 2; if (x1 - x0 > 0.3) mureta(c, x1 - 0.24 - x0, (x0 + x1 - 0.24) / 2, zf, t, s.vitrine ?? true);
    for (const k of [-1, 1]) pilar(c, t.moldura, v.x + k * (v.largura / 2 + 0.12), P / 2 - 0.12);
    soleira(c, t.rodape, v.x, zf, v.largura, GROSSA);
    c[s.interna ? 'passagem' : 'porta']({ x: v.x, z: P / 2, largura: v.largura, lado: 'frente', tipo: v.largura > 2.6 ? 'veiculo' : 'pedestre' });
    x0 = v.x + v.largura / 2 + 0.24;
  }
  const fim = L / 2 - 0.24; if (fim - x0 > 0.3) mureta(c, fim - x0, (x0 + fim) / 2, zf, t, s.vitrine ?? true);
  for (const k of [-1, 1]) pilar(c, t.moldura, k * (L / 2 - 0.12), P / 2 - 0.12, 1.2);
}
export function soleira(c: Caneta, cor: string, x: number, z: number, w: number, d: number): void {
  c.objeto('soleira', 'estrutura', () => c.p(cor, w, 0.02, d - 0.03, x, 0.03, z));
}
/** Folha de vidro aberta para dentro, encostada na ombreira. */
export function folhasAbertas(c: Caneta, cor: string, v: Vao, P: number): void {
  for (const k of [-1, 1]) c.em(v.x + k * (v.largura / 2 + 0.06), P / 2 - 0.24 - 0.36, 1, () => c.objeto('folha-de-porta', 'estrutura', () => {
    c.p(cor, 0.72, 0.07, 0.05, 0, 0.05, 0).p(cor, 0.72, 0.07, 0.05, 0, 1.05, 0).p(cor, 0.07, 1.0, 0.045, -0.32, 0.1, 0).p(cor, 0.07, 1.0, 0.045, 0.32, 0.1, 0).vidro(0.58, 0.93, 0.02, 0, 0.12, 0);
  }));
}

export interface Placa { x?: number; y?: number; altura?: number; fundo: string; letra: string; borda: string; folga?: number }
/** Letreiro em cima da parede do fundo, virado para a câmera. */
export function letreiro(c: Caneta, texto: string, P: number, o: Placa): void {
  const h = o.altura ?? 0.36, w = larguraTexto(texto, h) + (o.folga ?? 0.5), y = o.y ?? 2.34, x = o.x ?? 0, z = -P / 2 + 0.24;
  c.objeto('letreiro', 'estrutura', () => c.naParede('fundo', () => {
    c.p(o.borda, w + 0.12, h + 0.36, 0.1, x, y, z).p(o.fundo, w, h + 0.24, 0.12, x, y + 0.06, z); escrever(c, texto, o.letra, h, x, y + 0.18, z + 0.07, 0.03);
    // costas da placa, para quem gira o módulo
    c.p(o.borda, w * 0.6, h * 0.4, 0.02, x, y + 0.18 + h * 0.3, z - 0.06);
  }));
}
/** Divisória baixa de dentro: em pé ao longo de X, ou de Z com deitada. Sempre abaixo do rosto do morador. */
export function divisoria(c: Caneta, t: Tinta, w: number, x: number, z: number, aoFundo = false, vidro = false): void { c.em(x, z, aoFundo ? 1 : 0, () => mureta(c, w, 0, 0, { ...t, fora: t.parede }, vidro)); }
/** Vão de dentro com dois pilares e soleira, registrado como passagem. */
export function vao(c: Caneta, t: Tinta, x: number, z: number, largura: number, aoFundo = false): void {
  c.em(x, z, aoFundo ? 1 : 0, () => { for (const k of [-1, 1]) pilar(c, t.moldura, k * (largura / 2 + 0.12), 0, 1.2); soleira(c, t.rodape, 0, 0, largura, GROSSA); }); c.passagem({ x, z, largura, lado: aoFundo ? 'direita' : 'frente', tipo: 'pedestre' });
}
/** Nome pequeno na mureta da fachada, do lado de fora. */
export function nomeNaFachada(c: Caneta, texto: string, cor: string, x: number, P: number, altura = 0.2): void {
  c.objeto('nome-fachada', 'estrutura', () => escrever(c, texto, cor, altura, x, 0.15, P / 2 - 0.01, 0.02));
}
/** Toldinho listrado preso na parede do fundo: três degraus finos que descem. */
export function toldo(c: Caneta, w: number, x: number, y: number, P: number, a: string, b: string, faixa = 0.32): void {
  const n = Math.round(w / faixa) | 1, l = w / n;
  c.objeto('toldo', 'estrutura', () => c.naParede('fundo', () => {
    for (let i = 0; i < n; i++) { const cor = i % 2 ? b : a, px = x - w / 2 + (i + 0.5) * l; c.p(cor, l, 0.05, 0.3, px, y, -P / 2 + 0.35).p(cor, l, 0.05, 0.24, px, y - 0.05, -P / 2 + 0.6).p(cor, l, 0.14, 0.03, px, y - 0.17, -P / 2 + 0.72); }
  }));
}
/** Quadro, cartaz ou tela na parede do fundo. */
export function quadro(c: Caneta, w: number, h: number, x: number, y: number, P: number, moldura: string, fundo: string, dentro?: (z: number) => void): void {
  c.objeto('quadro', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.2; c.p(moldura, w, h, 0.05, x, y, z + 0.01).p(fundo, w - 0.1, h - 0.1, 0.02, x, y + 0.05, z + 0.04); dentro?.(z + 0.055); }));
}
export { PISO };
