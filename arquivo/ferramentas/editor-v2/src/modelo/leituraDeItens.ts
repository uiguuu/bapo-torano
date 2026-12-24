import { itemDoCatalogo } from './catalogo.ts';
import { cabeNoAndar, naParedeToda } from './janelas.ts';
import { citar, type Leitor } from './leitor.ts';
import { LIMITES } from './limites.ts';
import type { Edificio, Giro, Item, Janela, Lado, Relevo, Resistencia, Trecho, Vao } from './tipos.ts';

const LADO = ['frente', 'direita', 'fundo', 'esquerda'] as const, FORCA = ['fraca', 'media', 'forte'] as const, RUA = ['asfalto', 'paralelepipedo', 'terra'] as const, CALCADA = ['ondas', 'cimento', 'praca'] as const;

/** Uma peça do arquivo. Com v2 desligado, só valem os tipos e campos de bapo-mapa-1. Campo novo ausente continua ausente. */
export function lerItem(v: unknown, onde: string, l: Leitor, v2: boolean): Item | null {
  const o = l.objeto(v, onde); if (!o) return null;
  const tipo = l.escolha(o, 'tipo', onde, v2 ? (['rua', 'calcada', 'edificio', 'movel', 'modulo', 'ligacao', 'via', 'cruzamento'] as const) : (['rua', 'calcada', 'edificio', 'movel', 'modulo'] as const));
  const base = { id: l.texto(o, 'id', onde, LIMITES.id), x: l.numero(o, 'x', onde, LIMITES.coordenada), z: l.numero(o, 'z', onde, LIMITES.coordenada) };
  const giro = (): Giro => l.inteiro(o, 'giro', onde, [0, 3], 0, 'deveria ser 0, 1, 2 ou 3') as Giro, medida = (campo: string, faixa: readonly [number, number]) => l.numero(o, campo, onde, faixa);
  /** Campo que pode faltar: só entra na peça se veio. */
  const talvez = <K extends string>(campo: K, faixa: readonly [number, number], inteiro = false): { [k in K]?: number } => { if (!v2 || o[campo] === undefined) return {}; const n = inteiro ? l.inteiro(o, campo, onde, faixa, 0) : l.numero(o, campo, onde, faixa); return { [campo]: n } as { [k in K]?: number }; };
  const andar = () => { const a = talvez('andar', LIMITES.andar, true); return a.andar ? a : {}; };
  switch (tipo) {
    case 'rua': return { ...base, tipo, largura: medida('largura', LIMITES.area), profundidade: medida('profundidade', LIMITES.area), piso: l.escolha(o, 'piso', onde, RUA, 'asfalto') };
    case 'calcada': return { ...base, tipo, largura: medida('largura', LIMITES.area), profundidade: medida('profundidade', LIMITES.area), piso: l.escolha(o, 'piso', onde, CALCADA, 'ondas') };
    case 'movel': {
      const movel = l.texto(o, 'movel', onde, LIMITES.id);
      if (movel && !itemDoCatalogo(movel)) l.falha(`${onde}.movel`, `${citar(movel)} não existe neste editor`);
      return { ...base, tipo, giro: giro(), movel, ...andar() };
    }
    case 'modulo': return { ...base, tipo, giro: giro(), modulo: l.texto(o, 'modulo', onde, LIMITES.id), ...andar(), ...talvez('cota', LIMITES.cota) };
    case 'edificio': {
      const e: Edificio = {
        ...base, tipo, giro: giro(), largura: medida('largura', LIMITES.edificio), profundidade: medida('profundidade', LIMITES.edificio), altura: medida('altura', LIMITES.alturaEdificio),
        nome: l.texto(o, 'nome', onde, LIMITES.texto, true, ''), cor: l.cor(o, 'cor', onde, '#f0c987'), corPiso: l.cor(o, 'corPiso', onde, '#e3ab84'), telhado: l.escolha(o, 'telhado', onde, v2 ? (['telha', 'laje', 'terraco'] as const) : (['telha', 'laje'] as const), 'telha'), portas: [],
        ...talvez('andares', LIMITES.andares, true), ...talvez('cota', LIMITES.cota),
      };
      if (e.andares === 1) delete e.andares;
      const ler = <T extends Vao>(campo: string, max: number, faixa: readonly [number, number], mais: (c: Record<string, unknown>, aqui: string) => object = () => ({})) => l.lista(o, campo, onde, max, true).map((c, i) => lerVao(c, `${onde}.${campo}[${i}]`, e, l, v2, faixa, mais) as T | null).filter((p): p is T => p !== null);
      const portas = ler<Vao>('portas', LIMITES.portasPorEdificio, LIMITES.porta), saida: Edificio = { ...e, portas };
      if (v2 && o.janelas !== undefined) { saida.janelas = ler<Janela>('janelas', LIMITES.janelasPorEdificio, LIMITES.janela, (c, aqui) => ({ altura: l.numero(c, 'altura', aqui, LIMITES.alturaDaJanela), peitoril: l.numero(c, 'peitoril', aqui, LIMITES.peitoril), ...(c.quebra !== undefined && { quebra: l.escolha(c, 'quebra', aqui, FORCA) as Resistencia }) })); saida.janelas.forEach((j, i) => { if (!cabeNoAndar(e, j)) l.falha(`${onde}.janelas[${i}]`, 'passa do teto do andar'); }); }
      if (v2 && o.quebras !== undefined) { const q = ler<Trecho>('quebras', LIMITES.janelasPorEdificio, LIMITES.quebra, (c, aqui) => ({ quebra: l.escolha(c, 'quebra', aqui, FORCA) })); if (q.length) saida.quebras = q; }
      return saida;
    }
    case 'ligacao': {
      const a = l.inteiro(o, 'andar', onde, LIMITES.andar, 0), ate = l.inteiro(o, 'ate', onde, LIMITES.andar, a); if (ate < a) l.falha(`${onde}.ate`, 'deveria ser igual ou maior que andar');
      return { ...base, tipo, forma: l.escolha(o, 'forma', onde, ['escada', 'rampa', 'elevador'] as const), giro: giro(), largura: medida('largura', LIMITES.ligacao), profundidade: medida('profundidade', LIMITES.ligacao), ...(a && { andar: a }), ...(ate !== a && { ate }), ...talvez('altura', LIMITES.alturaDaLigacao), ...talvez('patamar', LIMITES.patamar) };
    }
    case 'via': {
      const classe = l.escolha(o, 'classe', onde, ['rua', 'calcada'] as const, 'rua'), pontos = l.lista(o, 'pontos', onde, LIMITES.pontosDaVia).map((p, i): readonly [number, number] => {
        const aqui = `${onde}.pontos[${i}]`; if (!Array.isArray(p) || p.length !== 2 || !p.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 500)) { l.falha(aqui, 'deveria ser um par [x, z] em metros'); return [0, 0]; } return [p[0] + 0, p[1] + 0];
      });
      if (pontos.length < 2) l.falha(`${onde}.pontos`, 'precisa de pelo menos 2 pontos'); else if (pontos.some((p, i) => i > 0 && Math.hypot(p[0] - pontos[i - 1][0], p[1] - pontos[i - 1][1]) < 0.05)) l.falha(`${onde}.pontos`, 'tem dois pontos seguidos no mesmo lugar');
      return { ...base, tipo, classe, piso: classe === 'rua' ? l.escolha(o, 'piso', onde, RUA, 'asfalto') : l.escolha(o, 'piso', onde, CALCADA, 'ondas'), largura: medida('largura', LIMITES.via), calcada: l.numero(o, 'calcada', onde, LIMITES.calcadaDaVia, 0), pontos };
    }
    case 'cruzamento': {
      const bracos = [...new Set(l.lista(o, 'bracos', onde, 8).map((b, i): Lado => { if (!LADO.includes(b as Lado)) l.falha(`${onde}.bracos[${i}]`, `deveria ser um destes: ${LADO.join(', ')}`); return b as Lado; }))]; if (bracos.length < 2) l.falha(`${onde}.bracos`, 'precisa de pelo menos 2 lados');
      return { ...base, tipo, giro: giro(), largura: medida('largura', LIMITES.cruzamento), calcada: l.numero(o, 'calcada', onde, LIMITES.calcadaDaVia, 2), raio: l.numero(o, 'raio', onde, LIMITES.raio, 1.5), piso: l.escolha(o, 'piso', onde, RUA, 'asfalto'), bracos, faixas: l.logico(o, 'faixas', onde, true) };
    }
  }
}
function lerVao(v: unknown, onde: string, e: Edificio, l: Leitor, v2: boolean, faixa: readonly [number, number], mais: (c: Record<string, unknown>, aqui: string) => object): Vao | null {
  const o = l.objeto(v, onde); if (!o) return null; const andar = v2 ? l.inteiro(o, 'andar', onde, LIMITES.andar, 0) : 0;
  const p: Vao = { lado: l.escolha(o, 'lado', onde, LADO), posicao: l.numero(o, 'posicao', onde, [-100, 100]), largura: l.numero(o, 'largura', onde, faixa), ...(andar && { andar }), ...mais(o, onde) };
  if (!naParedeToda(e, p)) l.falha(onde, 'não cabe na parede'); if (andar >= (e.andares ?? 1)) l.falha(`${onde}.andar`, `${andar} não existe: o edifício tem ${e.andares ?? 1} ${(e.andares ?? 1) === 1 ? 'piso' : 'pisos'}, contados a partir do 0`);
  return p;
}
export function lerRelevo(v: unknown, l: Leitor): Relevo | null {
  const onde = 'terreno.relevo', o = l.objeto(v, onde); if (!o) return null;
  const colunas = l.inteiro(o, 'colunas', onde, [2, LIMITES.colunas]), linhas = l.inteiro(o, 'linhas', onde, [2, LIMITES.colunas]), a = l.lista(o, 'alturas', onde, LIMITES.colunas), [min, max] = LIMITES.relevo;
  if (a.length !== linhas) l.falha(`${onde}.alturas`, `tem ${a.length} linhas; deveria ter ${linhas}`);
  const alturas = a.map((f, j) => { const certo = Array.isArray(f) && f.length === colunas && f.every((n) => typeof n === 'number' && n >= min && n <= max); if (!certo) l.falha(`${onde}.alturas[${j}]`, `deveria ter ${colunas} números de ${min} a ${max}`); return certo ? (f as number[]).map((n) => n + 0) : []; });
  return alturas.some((f) => f.some((n) => n !== 0)) ? { colunas, linhas, alturas } : null;
}
