import type { Foto, PoseDeFoto } from '../../cena/retrato.ts';
import { AMARELO, CREME, PRETO, selo, VERMELHO } from '../tinta/materiais.ts';
import { bayer, caixa, degrade, envelhecer, escrever, medir, moldeDe, nova, pintar, por, type Tela } from '../tinta/pincel.ts';
import { quebrarNome, quebrarTexto } from './quebra.ts';

export type Fotografo = (f: Foto) => HTMLCanvasElement;
export interface DadosDoCartaz {
  chamada: string;
  /** Um nome, ou dois num empate. */ nomes: string[];
  /** 0 quando ninguém venceu. */ nivel: number;
  poses: PoseDeFoto[];
  tituloDoTexto: string;
  texto: string;
}
const tipo = (t: string, cor: string, o: { altura?: number; largura?: number; corpo?: number; espaco?: number }) =>
  escrever(t.toLocaleUpperCase('pt-BR'), cor, o);

/** Nome em tipo de madeira, esticado até a margem. Nome curto não vira um borrão largo: a letra tem um limite de largura. */
function nomeDeMadeira(p: Tela, linhas: string[], y0: number, altura: number): void {
  const w = p.canvas.width,
    util = w - 20,
    vao = 5,
    pesos = linhas.map(
      (l) => Math.min(1.5, 12 / Math.max(6, l.length)) * (linhas.length === 2 && linhas[0].length < linhas[1].length * 0.6 && l === linhas[0] ? 0.78 : 1)
    ),
    soma = pesos.reduce((a, b) => a + b, 0);
  let y = y0;
  linhas.forEach((l, k) => {
    const h = Math.max(8, Math.floor(((altura - vao * (linhas.length - 1)) * pesos[k]) / soma)),
      t = tipo(l, PRETO, { altura: h, largura: Math.min(util, Math.max(h * 0.5, medir(l.toLocaleUpperCase('pt-BR'), h * 1.38) * 2.3)) }),
      x = (w - t.canvas.width) / 2;
    pintar(p, moldeDe(t).gordo(2), x - 2, y - 2, CREME);
    por(p, t, x, y);
    y += h + vao;
  });
}

/** O cartaz de quem venceu. */
export function cartaz(w: number, h: number, d: DadosDoCartaz, foto: Fotografo): Tela {
  const p = nova(w, h),
    s = Math.min(w / 244, h / 306),
    topo = Math.round(Math.max(20, 33 * s));
  caixa(p, 0, 0, w, h, CREME);
  // de baixo para cima: o texto manda na altura da tira branca, e o resto se ajeita
  let corpo = Math.max(10, Math.round(16 * s)),
    linhas = quebrarTexto(d.texto.toLocaleUpperCase('pt-BR'), w - 22, (t) => medir(t, corpo, 0.6));
  while (linhas.length > (h > 220 ? 3 : 2) && corpo > 9) {
    corpo--;
    linhas = quebrarTexto(d.texto.toLocaleUpperCase('pt-BR'), w - 22, (t) => medir(t, corpo, 0.6));
  }
  const passo = Math.round(corpo * 0.9),
    tira = Math.round(corpo * 1.16) + passo * linhas.length + Math.round(5 * s) + 4,
    yTira = h - 4 - tira;
  const nomes = d.nomes.length > 1 ? d.nomes.map((n) => [n]).flat() : quebrarNome(d.nomes[0], 13),
    altNome = Math.round((nomes.length > 1 ? 77 : 58) * Math.min(s * 1.05, h / 306)),
    yNome = yTira - altNome - Math.round(5 * s);
  const papel = degrade(['#39b7a6', '#a9d45a', '#ffe23f', '#ffd02e', '#ff9a2e', '#f4553c'], 18, yTira, 0.9),
    cx = w / 2,
    cy = topo + (yNome - topo) * 0.52;
  caixa(p, 4, 4, w - 8, yTira - 4, (x, y) => {
    const raio = Math.floor(((Math.atan2(y - cy, x - cx) + Math.PI) / (Math.PI * 2)) * 28) % 2;
    return raio && y < yNome + 4 ? (bayer(x, y) < 0.62 ? '#fff6b0' : papel(x, y)) : papel(x, y);
  });
  const alto = yNome - topo - 5 + Math.round(20 * s),
    fw = Math.floor((w - 8) / d.poses.length),
    ppm = Math.min(alto * 1.107, fw * (d.poses.length > 1 ? 0.86 : 0.75));
  d.poses.forEach((pose, k) =>
    p.drawImage(
      foto({
        pose,
        nivel: d.nivel,
        giro: d.poses.length > 1 ? (k ? -0.3 : 0.3) : 0.12,
        w: fw,
        h: alto,
        ppm,
        y: (pose === 'comemorando' ? 1.62 : 1.36) - alto / 2 / ppm
      }),
      4 + k * fw,
      topo + 5
    )
  );
  caixa(p, 4, 4, w - 8, topo, PRETO);
  const c = tipo(d.chamada, AMARELO, { altura: Math.round(topo * 0.64), largura: Math.min(w - 34 * s, d.chamada.length * 14.2 * s) });
  por(p, c, (w - c.canvas.width) / 2, 4 + (topo - c.canvas.height) / 2);
  nomeDeMadeira(p, nomes, yNome, altNome);
  caixa(p, 4, yTira, w - 8, tira, CREME);
  const t = tipo(d.tituloDoTexto, VERMELHO, { corpo: corpo + 1 });
  por(p, t, (w - t.canvas.width) / 2, yTira + 2);
  linhas.forEach((l, k) => {
    const g = tipo(l, PRETO, { corpo, espaco: 0.6 }),
      sobe = /[ÁÂÃÀÉÊÍÓÔÕÚ]/.test(l) ? Math.round(corpo * 0.2) : 0;
    por(p, g, (w - g.canvas.width) / 2, yTira + Math.round(corpo * 1.16) + 3 + k * passo - sobe);
  });
  return envelhecer(p, 3, 0.8);
}
export const seloDoCartaz = (w: number, h: number, nivel: number): Tela => selo(Math.round(33 * Math.max(0.62, Math.min(w / 244, h / 306))), nivel, 'NÍVEL');

/** Figurinha e alfabeto que a letra do cartaz não tem: não dá para esticar sem deformar. */
const OUTRA_LETRA = /[^\p{Script=Latin}\d\s\p{P}\p{Mn}+=<>|~^$`]/u;
const PAPEIS = [
  ['#ffe23f', '#ffc22e'],
  ['#8fd6e8', '#58b4d4'],
  ['#c8e06a', '#9cc94a'],
  ['#ffc9a0', '#ff9d6b']
];
export interface DadosDaTira {
  lugar: string;
  nome: string;
  nivel: number;
  pose: PoseDeFoto;
  giro: number;
}
/** A tira de quem ficou logo atrás. folga é o que o selo tapa na direita. */
export function tira(w: number, h: number, k: number, d: DadosDaTira, foto: Fotografo, folga: number): Tela {
  const p = nova(w, h),
    s = h / 70,
    preto = Math.round(Math.min(38, 38 * Math.max(s, 0.72))),
    cor = PAPEIS[k % 4],
    rosto = Math.round(Math.min(60, (h - 6) * 0.94));
  caixa(p, 0, 0, w, h, CREME);
  caixa(p, 3, 3, w - 6, h - 6, degrade(cor, 0, h, 1));
  caixa(p, 3, 3, preto, h - 6, PRETO);
  const l = tipo(d.lugar, cor[0], { altura: Math.min(30, Math.round(30 * Math.max(s, 0.6))), largura: preto - 9 });
  por(p, l, 3 + (preto - l.canvas.width) / 2, (h - l.canvas.height) / 2);
  const f = foto({ pose: d.pose, nivel: d.nivel, giro: d.giro, w: rosto + 16, h: h - 6, ppm: (h - 6) * 1.15, y: 0.98 });
  p.drawImage(f, 8, 0, rosto, h - 6, 3 + preto, 3, rosto, h - 6);
  const x = preto + rosto + 7,
    util = w - x - folga,
    duas = quebrarNome(d.nome, util < 74 ? 9 : 10),
    alta = (l: string[], teto: number) => Math.min(teto, ...l.map((n) => (util / Math.max(1, medir(n.toLocaleUpperCase('pt-BR'), 100))) * 110)),
    linhas = alta([d.nome], Math.min(20, h * 0.5)) > alta(duas, (h - 17) / 2) ? [d.nome] : duas,
    vao = Math.max(3, Math.round(7 * s)),
    cabe = (h - 14 - vao * (linhas.length - 1)) / linhas.length;
  let y = 0;
  const partes: Tela[] = [];
  for (const n of linhas) {
    const t = n.toLocaleUpperCase('pt-BR'),
      marca = /[ÁÂÃÀÉÊÍÓÔÕÚÇ]/.test(t),
      teto = Math.min(cabe, linhas.length > 1 ? 20 * Math.max(s, 0.6) : 26 * s),
      a = Math.round(Math.min(teto * (marca ? 1 : 0.82), (util * 1.6) / medir(t, marca ? 1.12 : 1.38)));
    if (OUTRA_LETRA.test(t)) {
      const c = teto * 1.05,
        solta = tipo(n, PRETO, { corpo: c });
      partes.push(solta.canvas.width > util ? tipo(n, PRETO, { corpo: c, largura: util }) : solta);
      continue;
    }
    partes.push(tipo(n, PRETO, { altura: a, largura: Math.min(util, medir(t, a * (marca ? 1.12 : 1.38)) * 1.25) }));
  }
  const total = partes.reduce((a, t) => a + t.canvas.height, 0) + vao * (partes.length - 1);
  y = (h - total) / 2;
  for (const t of partes) {
    por(p, t, x, y);
    y += t.canvas.height + vao;
  }
  return envelhecer(p, 11 + k * 7);
}
export const raioDaTira = (h: number): number => Math.round(Math.max(13, Math.min(20, h * 0.29)));
export const seloDaTira = (h: number, nivel: number): Tela => selo(raioDaTira(h), nivel);
