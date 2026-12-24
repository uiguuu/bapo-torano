import type { Edificio, Giro, Lado, Ret } from '../editor-v1/modelo/tipos.ts';
import { fundoDoLote, larguraDoLote, type Acervo, type Lugar } from './acervo.ts';
import type { Acaso } from './acaso.ts';
import type { Config } from './config.ts';
import type { Cartorio } from './nomes.ts';
import { deitado, GIRO, naFrente, type Frente, type Obra } from './obra.ts';
import { cx, cz, type Planta } from './tracado.ts';

const CORES = ['#f0c987', '#e98f7a', '#9cc3d5', '#a9c99a', '#f2dfa2', '#d9a5b3', '#c7b2dd', '#f3b27a', '#8fc4b7', '#e6d3bd', '#f7e3c8', '#b9d08b'];
const PISOS = ['#e3ab84', '#c98f5f', '#ece7db', '#e8e4d8', '#d8b48a', '#cfd6cc'];
const PARTE = { pouco: 0.28, meio: 0.48, muito: 0.75 } as const;
const OCUPA = { baixa: 0.55, media: 0.82, alta: 0.98 } as const;

export interface Balanco { pedidos: string[]; foraPorTamanho: string[]; foraPorEspaco: string[] }

export function testadas(p: Planta): Frente[] {
  const s: Frente[] = [];
  for (const q of p.quadras) if (!q.praca) for (const lado of ['frente', 'fundo', 'direita', 'esquerda'] as Lado[]) {
    const nivel = q.lados[lado]; if (!nivel) continue;
    s.push({ quadra: q, lado, giro: GIRO[lado], nivel, de: deitado(lado) ? q.miolo.x0 : q.miolo.z0, ate: deitado(lado) ? q.miolo.x1 : q.miolo.z1 });
  }
  return s;
}

/** Divide as testadas entre igreja, comércio, pracinha e casas, nessa ordem, até faltar rua ou gente. */
export function lotear(c: Config, p: Planta, obra: Obra, acervo: Acervo, nomes: Cartorio, r: Acaso): Balanco {
  const frentes = testadas(p), pracas = p.quadras.filter((q) => q.praca).map((q) => q.r);
  const rua = frentes.reduce((s, f) => s + f.ate - f.de, 0) * 0.86;
  const pertoDaPraca = (f: Frente): number => { const r0 = naFrente(f, f.de, f.ate, 0, 1); return pracas.reduce((m, q) => Math.min(m, Math.max(q.x0 - r0.x1, r0.x0 - q.x1, 0) + Math.max(q.z0 - r0.z1, r0.z0 - q.z1, 0)), 99); };
  /** Comércio procura rua principal e praça; casa fica com o que sobra. */
  const peso = (f: Frente): number => (f.nivel === 2 ? 5 : 1) * (pertoDaPraca(f) < 13 ? 2 : 1);
  const vaoLateral = (): number => (c.densidade === 'alta' ? 0 : c.densidade === 'media' ? r.um([0, 0, 0.5, 1]) : r.meio(1, 2.5));

  /** Duas lotéricas coladas não têm graça: repetido só entra a certa distância do igual. */
  const longeDoIgual = (l: Lugar, distancia: number) => (q: Ret): boolean => obra.lotes.every((o) => o.lugar?.id !== l.id || Math.hypot(cx(o.r) - cx(q), cz(o.r) - cz(q)) >= distancia);
  const tentar = (l: Lugar, lista: readonly Frente[], distancia = 0): boolean => {
    const w = larguraDoLote(l), d = fundoDoLote(l), serve = longeDoIgual(l, distancia);
    for (const f of lista) {
      const extra = vaoLateral(), doFim = r.chance(0.5), lote = obra.achar(f, w + extra, d, doFim, serve) ?? obra.achar(f, w, d, doFim, serve); if (!lote) continue;
      obra.lotear(f.quadra, lote);
      if (l.simples) portinha(l, f, naLinha(f, lote, w, d)); else obra.modulo(l, f, lote);
      return true;
    }
    return false;
  };
  const porPeso = (): Frente[] => { const resto = [...frentes], s: Frente[] = []; while (resto.length) { const f = r.pesado(resto, peso); resto.splice(resto.indexOf(f), 1); s.push(f); } return s; };

  // Se a biblioteca trouxe uma igreja, vale a dela.
  const pronta = acervo.comercios.find((l) => /^igreja/i.test(l.id));
  if (pronta) { /* entra com os outros tipos, mais abaixo */ } else if (c.tracado === 'matriz' || (pracas.length && c.largura * c.profundidade >= 6000 && r.chance(0.6))) igreja();

  const aceitos = acervo.comercios.filter((l) => !c.tipos || c.tipos.includes(l.id)), saida: Balanco = { pedidos: aceitos.map((l) => l.id), foraPorTamanho: [], foraPorEspaco: [] };
  const cabe = aceitos.filter((l) => { const ok = frentes.some((f) => obra.vago(f.quadra, naFrente(f, f.de, f.de + larguraDoLote(l), 0, fundoDoLote(l))) || obra.achar(f, larguraDoLote(l), fundoDoLote(l), true)); if (!ok) saida.foraPorTamanho.push(l.nome); return ok; });
  const feitos = new Map<string, number>(); let testada = 0, lotacao = 0;
  const conta = (l: Lugar) => { feitos.set(l.id, (feitos.get(l.id) ?? 0) + 1); testada += larguraDoLote(l); lotacao += l.lotacao; };
  const meta = rua * PARTE[c.comercio], teto = rua * Math.min(0.9, PARTE[c.comercio] + 0.2), gente = c.populacao * 0.4;
  const falta = () => testada < meta || (lotacao < gente && testada < teto);
  // Primeiro um de cada tipo. Escolhido à mão entra sempre que couber; com "todos", só até a cota de rua do comércio.
  // Num terreno pequeno, um posto ou supermercado tomaria o bairro: só entra se a pessoa pedir.
  const proporcional = (l: Lugar): boolean => larguraDoLote(l) * fundoDoLote(l) <= c.largura * c.profundidade * 0.04;
  const primeiros: Lugar[] = [], vez = (l: Lugar): number => (l === pronta && pracas.length ? 0 : l.simples ? 2 : 1); let soma = 0;
  for (const l of r.baralho(cabe).sort((a, b) => vez(a) - vez(b))) if (c.tipos || (soma + larguraDoLote(l) <= teto && proporcional(l))) { primeiros.push(l); soma += larguraDoLote(l); }
  primeiros.sort((a, b) => larguraDoLote(b) * fundoDoLote(b) - larguraDoLote(a) * fundoDoLote(a));
  for (const l of primeiros) if (tentar(l, l === pronta ? [...frentes].sort((a, b) => pertoDaPraca(a) - pertoDaPraca(b) || b.nivel - a.nivel) : porPeso())) conta(l);
  // Depois repete, sempre preferindo o que ainda aparece pouco. Lugar grande demora mais para repetir.
  const grandes = Math.max(1, Math.floor((c.largura * c.profundidade) / 9000)), distancia = Math.min(34, cabe.length * 5);
  let opcoes = cabe.filter((l) => c.tipos || proporcional(l));
  while (opcoes.length && falta()) {
    const l = r.pesado(opcoes, (o) => 1 / (1 + 2 * (feitos.get(o.id) ?? 0)) ** 2 / Math.max(1, o.largura / 10));
    if ((larguraDoLote(l) * fundoDoLote(l) >= 190 && (feitos.get(l.id) ?? 0) >= grandes) || !tentar(l, porPeso(), distancia)) opcoes = opcoes.filter((o) => o !== l); else conta(l);
  }
  saida.foraPorEspaco = cabe.filter((l) => !feitos.has(l.id)).map((l) => l.nome);

  if (!pracas.length) pracinha();
  casas();
  return saida;

  /** Encosta o prédio na linha da calçada, sem a folga lateral do lote. */
  function naLinha(f: Frente, lote: { x0: number; x1: number; z0: number; z1: number }, w: number, d: number) { const u = deitado(f.lado) ? lote.x0 : lote.z0; return naFrente(f, u, u + w, 0, d); }

  function portinha(l: Lugar, f: Frente, lote: ReturnType<typeof naFrente>): void {
    const bar = l.simples === 'boteco', w = l.largura, d = l.profundidade, lado = r.um([-1, 1]);
    const e = obra.edificio('comercio', f, lote, { nome: bar ? nomes.boteco() : nomes.venda(), altura: r.um([3, 3, 3.4]), cor: r.um(CORES), corPiso: r.um(PISOS), telhado: r.um(['telha', 'laje']), porta: bar ? 0 : lado * 1.2, vao: bar ? 3 : 1.8 }, l.lotacao, l);
    if (bar) {
      obra.dentro(e, 'balcao', -0.6, -d / 2 + 1.5); obra.dentro(e, 'geladeira', w / 2 - 1, -d / 2 + 0.7); if (r.chance(0.5)) obra.dentro(e, 'jukebox', -w / 2 + 0.7, 0.2, 1);
      roda(e, 1.9 * lado, 0.7, 4); roda(e, -1.7 * lado, 1.2, 2);
    } else { obra.dentro(e, 'gondola', -1.6, -0.9); obra.dentro(e, 'gondola', 0.3, -0.9); obra.dentro(e, 'geladeira', -w / 2 + 1, -d / 2 + 0.65); obra.dentro(e, 'prateleira', 1, -d / 2 + 0.5); obra.dentro(e, 'balcao', w / 2 - 0.7, -0.6, 3); }
  }
  /** Mesa com cadeiras em volta, todas viradas para ela. */
  function roda(e: Edificio, x: number, z: number, n: number): void {
    if (!obra.dentro(e, 'mesa', x, z)) return;
    const lados = [[0, -1, 0], [0, 1, 2], [-1, 0, 1], [1, 0, 3]] as const;
    for (const [dx, dz, g] of lados.slice(0, n)) obra.dentro(e, 'cadeira', x + dx * 0.76, z + dz * 0.76, g as Giro, 0.01);
  }

  function casas(): void {
    let lotacaoDasCasas = 0;
    const quer = c.populacao * 0.32;
    for (const f of [...frentes].sort((a, b) => a.nivel - b.nivel)) for (let k = 0; k < 60; k++) {
      const cheia = lotacaoDasCasas < quer ? Math.max(OCUPA[c.densidade], 0.9) : OCUPA[c.densidade];
      if (!r.chance(cheia)) { const w = r.meio(4, 8), v = obra.achar(f, w, 6, false); if (v) { obra.lotear(f.quadra, v); obra.quintais.push(v); } }
      if (acervo.moradias.length && r.chance(0.6)) { const l = r.um(acervo.moradias); if (tentar(l, [f])) { lotacaoDasCasas += l.lotacao; continue; } }
      const recuo = c.densidade === 'alta' ? 0 : c.densidade === 'media' ? r.um([0, 0, 1.5, 2]) : r.meio(1.5, 3), vao = vaoLateral();
      const medidas: [number, number, number, number][] = [[r.meio(6, 9), r.meio(6, 8.5), recuo, vao], [6, 6, recuo, 0], [6, 6, 0, 0], [5, 5, 0, 0]];
      let pronta = false;
      for (const [w, d, rec, v] of medidas) {
        const lote = obra.achar(f, w + v, d + rec, false); if (!lote) continue;
        obra.lotear(f.quadra, lote); const u = deitado(f.lado) ? lote.x0 : lote.z0, r0 = naFrente(f, u, u + w, rec, rec + d), moradores = Math.min(6, Math.max(2, Math.floor((w * d) / 11)));
        const porta = r.um([-1, 0, 1]) * Math.max(0, w / 2 - 1.6);
        const e = obra.edificio('casa', f, r0, { nome: nomes.casa(), altura: r.um([2.8, 3, 3, 3.2]), cor: r.um(CORES), corPiso: r.um(PISOS), telhado: r.chance(0.72) ? 'telha' : 'laje', porta: Math.round(porta * 2) / 2, vao: r.um([1.2, 1.2, 1.4]) }, moradores);
        if (rec >= 1) { // caminho de cimento da porta até a calçada
          const inverte = f.lado === 'direita' || f.lado === 'fundo', meio = u + w / 2 + (inverte ? -1 : 1) * e.portas[0].posicao; const cam = naFrente(f, meio - 0.8, meio + 0.8, 0, rec); obra.calcada(cam, 'cimento'); obra.reservar(cam);
        }
        mobiliar(e); lotacaoDasCasas += moradores; pronta = true; break;
      }
      if (!pronta) break;
    }
  }
  function mobiliar(e: Edificio): void {
    const w = e.largura / 2, d = e.profundidade / 2, s = r.um([-1, 1]);
    obra.dentro(e, 'geladeira', s * (w - 0.9), -d + 0.65); if (r.chance(0.7)) obra.dentro(e, 'prateleira', -s * (w - 1.3), -d + 0.5);
    roda(e, r.um([-0.5, 0, 0.5]), -d + 2.6 > 0.4 ? 0 : -0.3, r.inteiro(2, 4)); if (r.chance(0.35)) obra.dentro(e, 'banco', s * (w - 0.6), 0.8, s > 0 ? 3 : 1);
  }

  function igreja(): void {
    const perto = [...frentes].sort((a, b) => pertoDaPraca(a) - pertoDaPraca(b) || b.nivel - a.nivel);
    for (const [w, d] of [[9, 14], [8, 11]] as const) for (const f of perto.slice(0, 8)) {
      const quadraToda = f.ate - f.de - w, u = Math.round((f.de + quadraToda / 2) * 2) / 2, r0 = naFrente(f, u, u + w, 0, d); if (!obra.vago(f.quadra, r0)) continue;
      obra.lotear(f.quadra, r0);
      const e = obra.edificio('igreja', f, r0, { nome: 'Igreja Matriz', altura: 6.5, cor: '#f7f0dc', corPiso: '#d8b48a', telhado: 'telha', porta: 0, vao: 2.4 }, Math.floor(d) * 2);
      obra.dentro(e, 'mesa', 0, -d / 2 + 1.7); for (const s of [-1, 1]) obra.dentro(e, 'canteiro', s * 2.6, -d / 2 + 0.8);
      for (let z = -d / 2 + 3.6; z < d / 2 - 2.2; z += 1.5) for (const s of [-1, 1]) obra.dentro(e, 'banco', s * (w / 4 + 0.25), z, 2);
      return;
    }
  }
  /** Bairro pequeno demais para uma quadra de praça ganha um lote de praça. */
  function pracinha(): void {
    for (const f of r.baralho(frentes)) for (const [w, d] of [[14, 9], [10, 8]] as const) {
      const v = obra.achar(f, w, d, r.chance(0.5)); if (!v) continue;
      obra.lotear(f.quadra, v); const id = obra.calcada(v, 'praca'); obra.lotes.push({ tipo: 'praca', nome: 'Pracinha', r: v, item: id, lotacao: Math.floor((w * d) / 5) });
      const no = (dx: number, dz: number): [number, number] => [cx(v) + dx, cz(v) + dz], deita = deitado(f.lado), lw = (deita ? w : d) / 2, ld = (deita ? d : w) / 2;
      obra.movel('fonte', ...no(0, 0)); obra.movel('banco', ...no(0, -2.6), 0); obra.movel('banco', ...no(0, 2.6), 2); obra.movel('arvore', ...no(-lw + 1.2, -ld + 1.2)); obra.movel('arvore', ...no(lw - 1.2, ld - 1.2)); obra.movel('coqueiro', ...no(lw - 1.3, -ld + 1.3)); obra.movel('lixeira', ...no(-lw + 0.8, ld - 0.8));
      return;
    }
  }
}
