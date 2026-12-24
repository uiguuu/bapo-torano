/** O mínimo de um arquivo TrueType: contornos retos, um mapa de letras e as medidas. */
export interface Glifo { avanco: number; /** Altura da linha de base, contada do topo da maiúscula. */ base: number; ret: { x: number; y: number; w: number; h: number }[] }
const PX = 64, EM = 16 * PX, SOBE = 14 * PX, DESCE = 5 * PX;

class Bytes {
  l: number[] = [];
  u8(v: number): this { this.l.push(v & 255); return this; }
  u16(...v: number[]): this { for (const x of v) this.l.push((x >> 8) & 255, x & 255); return this; }
  u32(...v: number[]): this { for (const x of v) this.l.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return this; }
  txt(s: string): this { for (const c of s) this.l.push(c.charCodeAt(0)); return this; }
  par(): this { while (this.l.length % 4) this.l.push(0); return this; }
}
function contornos(g: Glifo): { b: number[]; caixa: number[]; pontos: number } {
  if (!g.ret.length) return { b: [], caixa: [0, 0, 0, 0], pontos: 0 };
  const q = g.ret.map((r) => ({ x0: r.x * PX, x1: (r.x + r.w) * PX, y1: (g.base - r.y) * PX, y0: (g.base - r.y - r.h) * PX })), b = new Bytes();
  const caixa = [Math.min(...q.map((r) => r.x0)), Math.min(...q.map((r) => r.y0)), Math.max(...q.map((r) => r.x1)), Math.max(...q.map((r) => r.y1))];
  b.u16(q.length, ...caixa, ...q.map((_, i) => i * 4 + 3), 0); for (let i = 0; i < q.length * 4; i++) b.u8(1);
  const p = q.flatMap((r) => [[r.x0, r.y0], [r.x0, r.y1], [r.x1, r.y1], [r.x1, r.y0]]);
  for (const e of [0, 1]) { let antes = 0; for (const v of p) { b.u16(v[e] - antes); antes = v[e]; } }
  return { b: b.par().l, caixa, pontos: p.length };
}

export function montarFonte(nome: string, mapa: Map<number, Glifo>): Buffer {
  const vazio: Glifo = { avanco: 6, base: 11, ret: [] }, codigos = [...mapa.keys()].sort((a, b) => a - b), unicos = [vazio, ...new Set(mapa.values())], qual = (c: number) => unicos.indexOf(mapa.get(c)!);
  const c = unicos.map(contornos), glyf = c.flatMap((x) => x.b), loca = new Bytes(); let em = 0; for (const x of [...c, { b: [] }]) { loca.u32(em); em += x.b.length; }
  const hmtx = new Bytes(); unicos.forEach((g, i) => hmtx.u16(g.avanco * PX, c[i].caixa[0]));
  const larga = Math.max(...unicos.map((g) => g.avanco)) * PX, lados = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...c.map((x) => x.caixa[k])));
  // cmap formato 4: um segmento por letra, que basta para poucas letras
  const seg = codigos.length + 1, pot = 2 ** Math.floor(Math.log2(seg)), sub = new Bytes().u16(4, 16 + seg * 8, 0, seg * 2, pot * 2, Math.log2(pot), (seg - pot) * 2).u16(...codigos, 0xffff, 0, ...codigos, 0xffff, ...codigos.map((x) => qual(x) - x), 1, ...Array<number>(seg).fill(0));
  const nomes = [nome, 'Regular', nome, nome, '1.0', nome.replace(/ /g, '')], textos = nomes.map((s) => [...s].flatMap((l) => [0, l.charCodeAt(0)])), nm = new Bytes().u16(0, nomes.length, 6 + nomes.length * 12); let d = 0; textos.forEach((t, i) => { nm.u16(3, 1, 0x409, i + 1, t.length, d); d += t.length; }); nm.l.push(...textos.flat());
  const tabelas: Record<string, number[]> = {
    'OS/2': new Bytes().u16(4, 6 * PX, 400, 5, 0, 512, 512, 0, 0, 512, 512, 0, 200, 64, 256, 0).l.concat(Array(10).fill(0), Array(16).fill(0), new Bytes().txt('BAPO').u16(0x40, codigos[0], codigos.at(-1)!, SOBE, -DESCE, 0, SOBE, DESCE).u32(1, 0).u16(8 * PX, 12 * PX, 0, 32, 1).l),
    cmap: new Bytes().u16(0, 1, 3, 1).u32(12).l.concat(sub.l), gasp: new Bytes().u16(1, 1, 0xffff, 2).l, glyf,
    head: new Bytes().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(0b1011, EM).u32(0, 0, 0, 0).u16(...lados, 0, 8, 2, 1, 0).l,
    hhea: new Bytes().u32(0x10000).u16(SOBE, -DESCE, 0, larga, 0, 0, larga, 1, 0, 0, 0, 0, 0, 0, 0, unicos.length).l, hmtx: hmtx.l, loca: loca.l,
    maxp: new Bytes().u32(0x10000).u16(unicos.length, Math.max(...c.map((x) => x.pontos)), Math.max(...unicos.map((g) => g.ret.length)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0).l, name: nm.l, post: new Bytes().u32(0x30000, 0).u16(0, 0).u32(0, 0, 0, 0, 0).l,
  };
  const t = Object.entries(tabelas).sort(([a], [b]) => (a < b ? -1 : 1)), p2 = 2 ** Math.floor(Math.log2(t.length)), topo = new Bytes().u32(0x10000).u16(t.length, p2 * 16, Math.log2(p2), (t.length - p2) * 16), corpo: number[] = [], soma = (l: number[]) => { let s = 0; for (let i = 0; i < l.length; i += 4) s = (s + (((l[i] << 24) | ((l[i + 1] ?? 0) << 16) | ((l[i + 2] ?? 0) << 8) | (l[i + 3] ?? 0)) >>> 0)) >>> 0; return s; };
  let onde = 12 + t.length * 16, cabeca = 0;
  for (const [n, l] of t) { if (n === 'head') cabeca = onde; topo.txt(n).u32(soma(l), onde, l.length); const cheio = [...l]; while (cheio.length % 4) cheio.push(0); for (const v of cheio) corpo.push(v); onde += cheio.length; }
  const tudo = topo.l.concat(corpo), aj = (0xb1b0afba - soma(tudo)) >>> 0; new Bytes().u32(aj).l.forEach((v, i) => { tudo[cabeca + 8 + i] = v; }); return Buffer.from(tudo);
}
