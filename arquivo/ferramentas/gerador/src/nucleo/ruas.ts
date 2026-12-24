import type { Giro, Ret } from '../editor-v1/modelo/tipos.ts';
import type { Acaso } from './acaso.ts';
import type { Config } from './config.ts';
import { GIRO, deitado, naFrente, type Frente, type Obra } from './obra.ts';
import { area, CALCADA, cx, cz, trechosLivres, VIA, type Planta, type Quadra } from './tracado.ts';

/** Faixa do editor: 2,6 m no sentido da rua por 6 m de travessia. */
const FAIXA = 2.6;

/** Asfalto, calçadas, largos e praças. Vem antes de tudo: é o chão. */
export function pavimentar(p: Planta, obra: Obra): void {
  for (const v of [...p.vias].sort((a, b) => a.nivel - b.nivel)) obra.rua(v.r, v.piso);
  for (const l of p.largos) obra.calcada(l.r, l.piso);
  for (const q of p.quadras) {
    const { r, lados: s, miolo: m } = q, piso = Math.max(...Object.values(s)) === 2 ? 'ondas' : 'cimento';
    if (s.fundo) obra.calcada({ ...r, z1: m.z0 }, piso);
    if (s.frente) obra.calcada({ ...r, z0: m.z1 }, piso);
    const z0 = s.fundo ? m.z0 : r.z0, z1 = s.frente ? m.z1 : r.z1;
    if (s.esquerda) obra.calcada({ x0: r.x0, x1: m.x0, z0, z1 }, piso);
    if (s.direita) obra.calcada({ x0: m.x1, x1: r.x1, z0, z1 }, piso);
  }
}

/** Faixas perto de cada esquina e no meio de trecho comprido. Guarda a chegada nas duas calçadas. */
export function pintarFaixas(p: Planta, obra: Obra): number {
  let n = 0;
  for (const v of p.vias) for (const [a, b] of trechosLivres(v, p)) {
    const tam = b - a, onde: number[] = [], borda = v.eixo === 'x' ? [v.r.x0, v.r.x1] : [v.r.z0, v.r.z1], perto = 0.7 + FAIXA / 2;
    if (tam < FAIXA + 0.8) continue;
    const pontaA = Math.abs(a - borda[0]) < 0.1 && naBeira(v.eixo, a), pontaB = Math.abs(b - borda[1]) < 0.1 && naBeira(v.eixo, b);
    if (tam < 13) onde.push((a + b) / 2);
    else { if (!pontaA) onde.push(a + perto); if (!pontaB) onde.push(b - perto); if (!onde.length) onde.push((a + b) / 2); if (tam > 52) onde.push((a + b) / 2); }
    for (const u of onde.map((x) => Math.round(x * 10) / 10)) {
      const [x, z, g] = v.eixo === 'x' ? [u, cz(v.r), 0 as Giro] : [cx(v.r), u, 1 as Giro];
      if (!obra.movel('faixa', x, z, g)) continue;
      n++; const m = FAIXA / 2 + 0.3, l = VIA / 2 + CALCADA; obra.reservar(v.eixo === 'x' ? { x0: x - m, x1: x + m, z0: z - l, z1: z + l } : { x0: x - l, x1: x + l, z0: z - m, z1: z + m });
    }
  }
  return n;
  /** Ponta que sai do mapa: ali não há esquina. */
  function naBeira(eixo: 'x' | 'z', u: number): boolean { const t = obra.terreno; return eixo === 'x' ? Math.abs(u - t.x0) < 0.1 || Math.abs(u - t.x1) < 0.1 : Math.abs(u - t.z0) < 0.1 || Math.abs(u - t.z1) < 0.1; }
}

/** Praças de quadra inteira, em três desenhos. */
export function fazerPracas(p: Planta, obra: Obra, r: Acaso): void {
  // Praça da Matriz só existe onde há igreja. As outras ganham o nome do que têm.
  const matriz = obra.lotes.find((l) => l.tipo === 'igreja' || /^igreja/i.test(l.lugar?.id ?? '')), pracas = p.quadras.filter((q) => q.praca), principal = matriz && [...pracas].sort((a, b) => longe(a) - longe(b))[0];
  function longe(q: Quadra): number { return matriz ? Math.hypot(cx(q.r) - cx(matriz.r), cz(q.r) - cz(matriz.r)) : 0; }
  for (const q of pracas) {
    const m = q.miolo, w = m.x1 - m.x0, d = m.z1 - m.z0, x = cx(m), z = cz(m), estilo = q === principal && r.chance(0.5) ? 'fonte' : r.um(['fonte', 'feira', 'bosque'] as const), nome = q === principal ? 'Praça da Matriz' : estilo === 'feira' ? 'Praça da Feira' : estilo === 'bosque' ? 'Pracinha das Árvores' : 'Praça do Chafariz';
    let id: string;
    if (estilo === 'bosque') { // caminhos em cruz sobre a grama
      id = obra.calcada({ x0: m.x0, x1: m.x1, z0: z - 1.5, z1: z + 1.5 }, 'praca'); obra.calcada({ x0: x - 1.5, x1: x + 1.5, z0: m.z0, z1: z - 1.5 }, 'praca'); obra.calcada({ x0: x - 1.5, x1: x + 1.5, z0: z + 1.5, z1: m.z1 }, 'praca');
      for (const s of [-1, 1]) for (const t of [0.3, 0.7]) { obra.movel('banco', x + s * (1.5 + t * (w / 2 - 1.5)), z - 2, 0); obra.movel('banco', x + s * (1.5 + t * (w / 2 - 1.5)), z + 2, 2); }
      for (let k = 0; k < area(m) / 16; k++) { const a = r.meio(m.x0 + 1.5, m.x1 - 1.5), b = r.meio(m.z0 + 1.5, m.z1 - 1.5); if (Math.abs(a - x) > 2.6 && Math.abs(b - z) > 3.2) obra.movel(r.chance(0.8) ? 'arvore' : 'coqueiro', a, b, 0, 0.6); }
    } else {
      id = obra.calcada(m, 'praca');
      obra.movel('fonte', x, z);
      for (const [dx, dz, g] of [[0, -3.4, 0], [0, 3.4, 2], [-3.4, 0, 1], [3.4, 0, 3]] as const) obra.movel('banco', x + dx, z + dz, g);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = x + sx * (w / 2 - 1.6), b = z + sz * (d / 2 - 1.6); obra.movel('coqueiro', a, b); obra.movel('canteiro', a - sx * 3.4, b + sz * 0.6); obra.movel('arvore', x + sx * w / 4, z + sz * d / 4, 0, 0.3); obra.movel('lixeira', a - sx * 5.6, b + sz * 0.7); }
      if (estilo === 'feira') for (let a = m.x0 + 5; a <= m.x1 - 5; a += 3.4) for (const s of [-1, 1]) obra.movel('barraca', a, z + s * Math.min(d / 2 - 3.4, 5.6), s < 0 ? 0 : 2, 0.5);
      else for (let a = m.x0 + 8; a <= m.x1 - 8; a += 6) for (const s of [-1, 1]) obra.movel(r.chance(0.5) ? 'arvore' : 'banco', a, z + s * (d / 2 - 1.2), s < 0 ? 0 : 2, 0.4);
    }
    obra.lotes.push({ tipo: 'praca', nome, r: m, item: id, lotacao: Math.floor(area(m) / 6) });
  }
  for (const l of p.largos) {
    const x = cx(l.r), z = cz(l.r), empe = l.eixo === 'z', tam = empe ? l.r.z1 - l.r.z0 : l.r.x1 - l.r.x0;
    if (l.tipo === 'largo') { obra.movel(r.um(['arvore', 'coqueiro']), x, z); obra.movel('banco', x - 1.9, z, 1); obra.movel('banco', x + 1.9, z, 3); }
    else for (let u = -tam / 2 + 2.5, k = 0; u <= tam / 2 - 2.5; u += 3.2, k++) {
      const qual = l.tipo === 'canteiro' ? (['arvore', 'canteiro', 'poste', 'canteiro'] as const)[k % 4] : (['arvore', 'banco', 'poste', 'canteiro', 'barraca'] as const)[k % 5];
      obra.movel(qual, empe ? x : x + u, empe ? z + u : z, empe ? 1 : 0);
    }
  }
}

const curva = (f: Frente, u: number, v: number): [number, number] => { const q = naFrente(f, u, u, -v, -v); return [q.x0, q.z0]; };
const testada = (q: Quadra, lado: keyof typeof GIRO): Frente => ({ quadra: q, lado, giro: GIRO[lado], nivel: 1, de: deitado(lado) ? q.miolo.x0 : q.miolo.z0, ate: deitado(lado) ? q.miolo.x1 : q.miolo.z1 });

/** Postes, árvores e bancos na beira da calçada, sempre deixando passagem do lado das casas. */
export function mobiliarCalcadas(c: Config, p: Planta, obra: Obra, r: Acaso): void {
  let pontos = Math.max(1, Math.round((c.largura * c.profundidade) / 6000)), bancas = Math.max(1, Math.round((c.largura * c.profundidade) / 9000)), orelhoes = 1 + Math.floor((c.largura * c.profundidade) / 8000);
  const lados = r.baralho(p.quadras.flatMap((q) => (Object.keys(GIRO) as (keyof typeof GIRO)[]).filter((l) => q.lados[l]).map((l) => ({ f: testada(q, l), nivel: q.lados[l] }))));
  for (const { f, nivel } of lados.sort((a, b) => b.nivel - a.nivel)) {
    const meio = (f.de + f.ate) / 2;
    if (nivel === 2 && pontos > 0 && f.ate - f.de > 12 && obra.movel('ponto', ...curva(f, meio + r.meio(-4, 4), 2.25), f.giro)) pontos--;
    if (nivel === 2 && bancas > 0 && f.quadra.praca && obra.movel('banca', ...curva(f, f.de + 3, 2.1), f.giro)) bancas--;
    const passo = c.densidade === 'baixa' ? 7 : 5.5; let k = r.inteiro(0, 1);
    for (let u = f.de + r.meio(0.5, 2); u < f.ate; u += passo, k++) {
      if (k % 2 === 0) { obra.movel('poste', ...curva(f, u, 2.7), f.giro); continue; }
      const s = r.num();
      if (s < 0.62) obra.movel('arvore', ...curva(f, u, 2.1), 0); else if (s < 0.76) obra.movel('banco', ...curva(f, u, 2.5), ((f.giro + 2) % 4) as Giro);
      else if (s < 0.9) obra.movel('lixeira', ...curva(f, u, 2.6), f.giro); else if (orelhoes > 0 && obra.movel('orelhao', ...curva(f, u, 2.4), f.giro)) orelhoes--; else obra.movel('canteiro', ...curva(f, u, 2.5), f.giro);
    }
  }
}

/** Carros parados junto ao meio-fio, na mão certa e longe de faixa, esquina e garagem. */
export function estacionar(c: Config, p: Planta, obra: Obra, r: Acaso): void {
  const quanto = { baixa: 0.22, media: 0.34, alta: 0.46 }[c.densidade];
  for (const v of p.vias) for (const [a, b] of trechosLivres(v, p)) for (const lado of [-1, 1]) for (let u = a + 4.6; u < b - 4.6; u += 5) {
    if (!r.chance(quanto)) continue;
    const desvio = lado * (VIA / 2 - 1.1), qual = r.chance(0.8) ? 'carro' : 'perua';
    if (v.eixo === 'x') obra.movel(qual, u, cz(v.r) + desvio, lado > 0 ? 0 : 2, 0.3); else obra.movel(qual, cx(v.r) + desvio, u, lado > 0 ? 1 : 3, 0.3);
  }
}

/** Árvores nos fundos e nos lotes vazios. */
export function plantar(c: Config, p: Planta, obra: Obra, r: Acaso): void {
  const verde = (m: Ret, n: number, folga: number) => { for (let k = 0; k < n; k++) if (m.x1 - m.x0 > 2.4 && m.z1 - m.z0 > 2.4) obra.movel(r.chance(0.8) ? 'arvore' : 'coqueiro', r.meio(m.x0 + 1.2, m.x1 - 1.2), r.meio(m.z0 + 1.2, m.z1 - 1.2), 0, folga); };
  for (const q of obra.quintais) verde(q, 2, 0.3);
  for (const q of p.quadras) if (!q.praca) verde(q.miolo, Math.floor(area(q.miolo) / { baixa: 45, media: 70, alta: 100 }[c.densidade]), 1);
}
