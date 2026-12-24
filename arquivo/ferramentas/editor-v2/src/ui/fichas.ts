import type { Editor } from '../app/editor.ts';
import type { Loja } from '../app/loja.ts';
import { ajustarPortas, MENOR_VAO, porNaParede, trocarVaos, vaoOcupado, vaos, type Que } from '../modelo/acoes.ts';
import { alturasDe, andarDe, andaresDe, ateDe, lanceDe, NOME_DA_FORMA, NOME_DO_ANDAR } from '../modelo/alturas.ts';
import { comprimento, nomeDoItem } from '../modelo/geometria.ts';
import { janelasDe } from '../modelo/janelas.ts';
import { INCLINACAO, LIMITES, PAREDE, prender } from '../modelo/limites.ts';
import { comPontos, moverPonto, pontosNoMapa } from '../modelo/manchas.ts';
import type { Cruzamento, Edificio, Instancia, Item, Janela, Lado, Ligacao, Movel, Resistencia, Trecho, Vao, Via } from '../modelo/tipos.ts';
import { escolha, frase, marcar, numero, secao, type Campo } from './campos.ts';
import { botao, el } from './dom.ts';

/** Fichas do que só existe no formato 2: pisos, paredes, escadas, curvas. O inspetor junta com os campos comuns. */
export interface Mesa { loja: Loja; editor: Editor; avisar: (t: string) => void; passo: number; /** Redesenha a ficha quando muda o que ela mostra, e não o mapa. */ refazer: () => void }
export const LADO: Record<Lado, string> = { frente: 'Frente', direita: 'Lado direito', fundo: 'Fundo', esquerda: 'Lado esquerdo' };
const n = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }), RESISTENCIA = [['fraca', 'Fraca'], ['media', 'Média'], ['forte', 'Forte']] as const;
export const PISOS_DE_RUA = [['asfalto', 'Asfalto'], ['paralelepipedo', 'Paralelepípedo'], ['terra', 'Terra']] as const, PISOS_DE_CALCADA = [['ondas', 'Pedra portuguesa'], ['cimento', 'Cimento'], ['praca', 'Praça']] as const;
const ler = <T extends Item>(m: Mesa, id: string) => () => m.loja.mapa.itens.find((i) => i.id === id) as T;
/** Tira a chave quando o valor é o de sempre: o arquivo só leva o que foi escolhido. */
const sem = <T extends object>(o: T, k: string): T => { const c = { ...o } as Record<string, unknown>; delete c[k]; return c as T; };
const com = <T extends object>(o: T, k: string, v: unknown): T => (v === undefined ? sem(o, k) : { ...o, [k]: v });
const pisosAte = (de: number, ate: number, nome = NOME_DO_ANDAR) => Array.from({ length: Math.max(1, ate - de + 1) }, (_, k) => [String(de + k), nome(de + k)] as const);

/** Térreo que segue o terreno ou fica numa altura escolhida. */
function cotas(m: Mesa, i: Edificio | Instancia): Campo[] {
  const eu = ler<typeof i>(m, i.id), altura = () => alturasDe(m.loja.mapa).de(eu());
  return [escolha('Térreo', [['segue', 'Segue o terreno'], ['fixo', 'Altura escolhida']], () => (eu().cota === undefined ? 'segue' : 'fixo'), (v) => { const y = altura(); m.editor.mudar('Mudar altura do térreo', (x) => com(x, 'cota', v === 'segue' ? undefined : y), i.id); }),
    i.cota === undefined ? frase(() => (alturasDe(m.loja.mapa).plano ? '' : `O térreo está a ${n(altura())} m, na altura da primeira entrada.`)) : numero('Altura dele', () => eu().cota ?? 0, (v) => m.editor.mudar('Mudar altura do térreo', (x) => ({ ...x, cota: v }) as Item, i.id), LIMITES.cota, { passo: 0.25, avisar: m.avisar })];
}
export function doEdificio(m: Mesa, i: Edificio): { campos: Campo[]; resto: HTMLElement[] } {
  const eu = ler<Edificio>(m, i.id), { loja, editor } = m, relevo = !!loja.mapa.terreno.relevo;
  const campos = [secao('Andares'), numero('Quantos', () => andaresDe(eu()), (v) => editor.mudarPisos('Mudar andares', (x) => ajustarPortas(com(x as Edificio, 'andares', Math.round(v) > 1 ? Math.round(v) : undefined)), i.id), LIMITES.andares, { passo: 1, unidade: '', avisar: m.avisar }), ...cotas(m, i)];
  const lista = (que: Que, titulo: string, vazio: string, ferramenta: 'entrada' | 'janela' | 'quebra', nome: string, tecla: string, ic: 'entrada' | 'janela' | 'quebra', ...mais: (HTMLElement | false)[]) => {
    const xs = que === 'janelas' ? i.janelas ?? [] : i[que] ?? [], linhas = xs.map((p, k) => el('button', { type: 'button', className: 'linha', aoClick: () => { loja.verAndar(p.andar ?? 0); loja.escolher([i.id], { item: i.id, indice: k, ...(que !== 'portas' && { que }) }); } }, `${p.andar ? `${NOME_DO_ANDAR(p.andar)}, ` : ''}${LADO[p.lado].toLowerCase()}, ${n(p.largura)} m`));
    return el('div', { className: 'portas' }, linhas.length > 6 ? el('details', { className: 'ficha-lista' }, el('summary', {}, `${titulo} (${linhas.length})`), ...linhas) : el('h3', {}, titulo), ...(linhas.length > 6 ? [] : linhas), !linhas.length && el('p', { className: 'nota' }, vazio), el('div', { className: 'acoes' }, botao(ic, nome, () => loja.usar({ tipo: ferramenta }), { atalho: tecla }), ...mais));
  };
  const resto = [lista('portas', 'Entradas', 'Nenhuma ainda.', 'entrada', 'Pôr entrada', 'P', 'entrada'),
    lista('janelas', 'Janelas', i.janelas ? 'Nenhuma.' : 'Automáticas, uma a cada trecho de parede livre.', 'janela', 'Pôr janela', 'J', 'janela',
      i.janelas ? botao(null, 'Voltar às automáticas', () => editor.mudar('Janelas automáticas', (x) => sem(x, 'janelas'), i.id), { classe: 'discreto' }) : botao(null, 'Mexer uma a uma', () => editor.mudar('Escolher janelas', (x) => ({ ...x, janelas: janelasDe(x as Edificio) }) as Item, i.id), { classe: 'discreto' }),
      (!i.janelas || i.janelas.length > 0) && botao(null, 'Sem janelas', () => editor.mudar('Tirar janelas', (x) => ({ ...x, janelas: [] }) as Item, i.id), { classe: 'discreto' })),
    lista('quebras', 'Paredes destrutíveis', 'Nenhum trecho marcado.', 'quebra', 'Marcar trecho', 'Q', 'quebra')];
  if (relevo) resto.push(el('div', { className: 'acoes' }, botao('relevo', 'Assentar o terreno', () => editor.assentar(i.id))));
  return { campos, resto };
}
/** Piso de um móvel ou módulo. Só oferece os que existem no lugar. */
export function doPiso(m: Mesa, i: Movel | Instancia): Campo[] {
  const a = alturasDe(m.loja.mapa), p = a.plataformaEm(i.x, i.z, 0), campos: Campo[] = [];
  if (p && p.item.id !== i.id && p.pisos > 1) campos.push(escolha('Piso', pisosAte(0, p.pisos - 1), () => String(andarDe(ler(m, i.id)())), (v) => { m.editor.mudar('Mudar de piso', (x) => com(x, 'andar', +v || undefined), i.id); m.loja.verAndar(+v); }));
  if (i.tipo === 'modulo' && !i.andar && (m.loja.mapa.terreno.relevo || i.cota !== undefined)) campos.push(...cotas(m, i));
  return campos;
}

export function daParede(m: Mesa, e: Edificio, que: Que, indice: number): { titulo: string; sub: string; campos: Campo[]; resto: HTMLElement[] } {
  const { loja, editor } = m, id = e.id, casa = ler<Edificio>(m, id), eu = () => (vaos(casa(), que)[indice] ?? vaos(e, que)[indice]) as Vao & Partial<Janela & Trecho>;
  const NOME = { portas: ['Entrada', 'uma entrada', 'Mover entrada', 'Mudar entrada', 'entrada ou janela'], janelas: ['Janela', 'uma janela', 'Mover janela', 'Mudar janela', 'janela ou entrada'], quebras: ['Parede destrutível', 'uma marca', 'Mover marca', 'Mudar marca', 'marca'] }[que];
  const por = (nome: string, v: Vao) => editor.mudar(nome, (x) => trocarVaos(x as Edificio, que, vaos(x as Edificio, que).map((q, k) => (k === indice ? v : q))), id);
  const tentar = (d: Partial<Vao>, nome: string) => {
    const v = { ...eu(), ...d }, p = porNaParede(casa(), v.lado, v.posicao, v.largura, v.andar, MENOR_VAO[que]);
    if (!p) m.avisar(`Esta parede é curta demais para ${NOME[1]}.`); else if (vaoOcupado(casa(), que, p, indice)) m.avisar(`Já existe outra ${NOME[4]} neste trecho da parede.`); else por(nome, { ...sem(eu(), 'andar'), ...p });
  };
  const meio = comprimento(e, eu().lado) / 2, pisos = andaresDe(casa()), teto = () => casa().altura - 0.05;
  const campos: Campo[] = [escolha('Parede', (Object.keys(LADO) as Lado[]).map((l) => [l, LADO[l]] as const), () => eu().lado, (l) => { tentar({ lado: l, posicao: 0 }, NOME[2]); m.refazer(); })];
  if (pisos > 1) campos.push(escolha('Piso', pisosAte(0, pisos - 1), () => String(eu().andar ?? 0), (v) => { tentar({ andar: +v }, NOME[2]); const porta = loja.porta; loja.verAndar(eu().andar ?? 0); loja.escolher([id], porta); }));
  campos.push(numero('Do meio', () => eu().posicao, (v) => tentar({ posicao: v }, NOME[2]), [-meio, meio], { passo: 0.25, avisar: m.avisar }),
    numero('Largura', () => eu().largura, (v) => { if (que === 'portas') loja.ajustar({ larguraDaPorta: v }); tentar({ largura: v }, NOME[3]); }, que === 'portas' ? LIMITES.porta : que === 'janelas' ? LIMITES.janela : LIMITES.quebra, { passo: 0.1, avisar: m.avisar }));
  if (que === 'janelas') campos.push(
    numero('Altura', () => eu().altura!, (v) => por(NOME[3], { ...eu(), altura: Math.min(v, teto() - eu().peitoril!) } as Vao), [LIMITES.alturaDaJanela[0], Math.min(LIMITES.alturaDaJanela[1], teto())], { passo: 0.1, avisar: m.avisar }),
    numero('Peitoril', () => eu().peitoril!, (v) => por(NOME[3], { ...eu(), peitoril: Math.min(v, teto() - eu().altura!) } as Vao), LIMITES.peitoril, { passo: 0.05, avisar: m.avisar }),
    escolha<Resistencia | 'nao'>('Vidro', [['nao', 'Não quebra'], ...RESISTENCIA], () => eu().quebra ?? 'nao', (v) => por('Mudar vidro', com(eu(), 'quebra', v === 'nao' ? undefined : v))));
  if (que === 'quebras') campos.push(escolha<Resistencia>('Resistência', RESISTENCIA, () => eu().quebra ?? 'media', (v) => por('Mudar resistência', { ...eu(), quebra: v } as Vao)));
  const resto = que === 'quebras' ? [botao(null, 'Marcar a parede toda', () => tentar({ posicao: 0, largura: comprimento(casa(), eu().lado) - PAREDE * 2 }, NOME[3]))] : [];
  return { titulo: NOME[0], sub: `De ${nomeDoItem(e, loja.mapa)}. ${que === 'quebras' ? 'Só uma marca no arquivo: nada quebra aqui no editor.' : 'Arraste na planta para levar a outra parede.'}`, campos, resto };
}

export function daLigacao(m: Mesa, i: Ligacao): { campos: Campo[]; resto: HTMLElement[] } {
  const eu = ler<Ligacao>(m, i.id), { editor, loja } = m, muda = (nome: string, f: (l: Ligacao) => Ligacao) => editor.mudar(nome, (x) => f(x as Ligacao), i.id), mapa = () => loja.mapa, topo = Math.max(loja.pisos - 1, ateDe(i), andarDe(i));
  const medida = (k: 'largura' | 'profundidade', nome: string) => numero(nome, () => eu()[k], (v) => muda('Mudar tamanho', (l) => ({ ...l, [k]: v })), LIMITES.ligacao, { passo: 0.25, avisar: m.avisar });
  const conta = () => {
    const k = lanceDe(eu(), mapa()), s = Math.abs(k.sobe), v = k.sobe < 0 ? 'Desce' : 'Sobe'; if (s < 0.1) return 'Não vence altura nenhuma aqui.';
    if (eu().forma === 'elevador') return `${v} ${n(s)} m. Entra pela frente${ateDe(eu()) !== andarDe(eu()) && alturasDe(mapa()).plataformaEm(eu().x, eu().z) ? '.' : ' e sai pelo fundo.'}`;
    return eu().forma === 'escada' ? `${v} ${n(s)} m em ${n(k.corre)} m, com ${k.degraus} degraus de ${n(Math.round((s / k.degraus) * 1000) / 10)} cm.` : `${v} ${n(s)} m em ${n(k.corre)} m: ${n(Math.round(k.inclinacao * 1000) / 10)}% de inclinação. ${k.inclinacao <= INCLINACAO.acessivel + 1e-4 ? 'Dentro dos 8,33% da NBR 9050.' : 'Passa dos 8,33% que a NBR 9050 pede para cadeira de rodas.'}`;
  };
  const campos: Campo[] = [escolha('Tipo', (['escada', 'rampa', 'elevador'] as const).map((f) => [f, NOME_DA_FORMA[f]] as const), () => eu().forma, (v) => muda('Mudar tipo', (l) => ({ ...(v === 'elevador' ? sem(l, 'patamar') : l), forma: v }))), medida('largura', 'Largura'), medida('profundidade', 'Comprimento'),
    escolha('Começa', pisosAte(0, topo, (k) => (k ? NOME_DO_ANDAR(k) : 'No térreo')), () => String(andarDe(eu())), (v) => muda('Mudar pisos', (l) => { const c = com(l, 'andar', +v || undefined); return ateDe(l) <= +v ? sem(c, 'ate') : { ...c, ate: ateDe(l) }; })),
    escolha('Chega', pisosAte(0, topo, (k) => (k ? NOME_DO_ANDAR(k) : 'No térreo')), () => String(ateDe(eu())), (v) => { if (+v < andarDe(eu())) m.avisar('O topo não pode ficar num piso abaixo do pé.'); else muda('Mudar pisos', (l) => com(l, 'ate', +v === andarDe(l) ? undefined : +v)); }),
    escolha('Altura', [['auto', 'Até o piso do topo'], ['fixa', 'Escolhida']], () => (eu().altura === undefined ? 'auto' : 'fixa'), (v) => { const { sobe } = lanceDe(eu(), mapa()); muda('Mudar altura', (l) => com(l, 'altura', v === 'auto' ? undefined : prender(Math.round(sobe * 100) / 100, LIMITES.alturaDaLigacao))); })];
  if (i.altura !== undefined) campos.push(numero('Sobe', () => eu().altura ?? 0, (v) => muda('Mudar altura', (l) => ({ ...l, altura: v })), LIMITES.alturaDaLigacao, { passo: 0.1, avisar: m.avisar }));
  if (i.forma !== 'elevador') campos.push(numero('Patamar', () => eu().patamar ?? 0, (v) => muda('Mudar patamar', (l) => com(l, 'patamar', Math.min(v, l.profundidade - 0.5) > 0 ? Math.min(v, l.profundidade - 0.5) : undefined)), LIMITES.patamar, { passo: 0.25, avisar: m.avisar }));
  campos.push(frase(conta));
  const acessivel = () => { const k = lanceDe(eu(), mapa()), d = Math.ceil(Math.abs(k.sobe) * 12 * 10) / 10 + (eu().patamar ?? 0); if (d > LIMITES.ligacao[1]) m.avisar(`Seriam ${n(d)} m, mais que os ${LIMITES.ligacao[1]} m de uma rampa só. Divida em duas, com um patamar no meio, ou use elevador.`); else muda('Rampa acessível', (l) => ({ ...l, profundidade: Math.max(d, LIMITES.ligacao[0]) })); };
  return { campos, resto: i.forma === 'rampa' ? [el('div', { className: 'acoes' }, botao(null, 'Comprimento para cadeira de rodas', acessivel))] : [] };
}

const pontoDaVez = new Map<string, number>();
export function daVia(m: Mesa, i: Via): { campos: Campo[]; resto: HTMLElement[] } {
  const eu = ler<Via>(m, i.id), muda = (nome: string, f: (v: Via) => Via) => m.editor.mudar(nome, (x) => f(x as Via), i.id), k = () => Math.min(pontoDaVez.get(i.id) ?? 0, eu().pontos.length - 1), no = () => pontosNoMapa(eu())[k()];
  const mover = (x: number, z: number) => { const p = moverPonto(eu(), k(), x, z); if (p === eu()) m.avisar('Este ponto ficaria em cima do vizinho.'); else muda('Mudar curva', () => p); };
  const campos: Campo[] = [escolha<Via['classe']>('Tipo', [['rua', 'Rua'], ['calcada', 'Calçada']], () => eu().classe, (v) => muda('Mudar tipo', (a) => ({ ...a, classe: v, piso: v === 'rua' ? 'asfalto' : 'ondas', calcada: v === 'rua' ? a.calcada : 0 }))),
    escolha<string>('Piso', i.classe === 'rua' ? PISOS_DE_RUA : PISOS_DE_CALCADA, () => eu().piso, (v) => muda('Mudar piso', (a) => ({ ...a, piso: v as Via['piso'] }))), numero('Largura', () => eu().largura, (v) => muda('Mudar largura', (a) => ({ ...a, largura: v })), LIMITES.via, { passo: 0.5, avisar: m.avisar })];
  if (i.classe === 'rua') campos.push(numero('Calçadas', () => eu().calcada, (v) => muda('Mudar calçadas', (a) => ({ ...a, calcada: v })), LIMITES.calcadaDaVia, { passo: 0.5, avisar: m.avisar }));
  campos.push(secao('Pontos da curva'), escolha('Ponto', i.pontos.map((_, j) => [String(j), `${j + 1} de ${i.pontos.length}`] as const), () => String(k()), (v) => { pontoDaVez.set(i.id, +v); m.refazer(); }), numero('X', () => no()[0], (v) => mover(v, no()[1]), LIMITES.coordenada, { passo: m.passo, avisar: m.avisar }), numero('Z', () => no()[1], (v) => mover(no()[0], v), LIMITES.coordenada, { passo: m.passo, avisar: m.avisar }));
  const acrescentar = () => { const p = pontosNoMapa(eu()), j = Math.min(k(), p.length - 2), meio = [Math.round(((p[j][0] + p[j + 1][0]) / 2) * 100) / 100, Math.round(((p[j][1] + p[j + 1][1]) / 2) * 100) / 100] as const; if (p.length >= LIMITES.pontosDaVia) { m.avisar(`Cada curva tem até ${LIMITES.pontosDaVia} pontos.`); return; } pontoDaVez.set(i.id, j + 1); muda('Pôr ponto', (v) => comPontos(v, [...p.slice(0, j + 1), meio, ...p.slice(j + 1)])); };
  const tirar = () => { const p = pontosNoMapa(eu()); if (p.length < 3) { m.avisar('A curva precisa de pelo menos dois pontos.'); return; } const j = k(); pontoDaVez.set(i.id, Math.max(0, j - 1)); muda('Tirar ponto', (v) => comPontos(v, p.filter((_, q) => q !== j))); };
  return { campos, resto: [el('div', { className: 'acoes' }, botao('mais', 'Pôr ponto depois', acrescentar), botao('menos', 'Tirar este ponto', tirar))] };
}
export function doCruzamento(m: Mesa, i: Cruzamento): Campo[] {
  const eu = ler<Cruzamento>(m, i.id), muda = (nome: string, d: Partial<Cruzamento>) => m.editor.mudar(nome, (x) => ({ ...x, ...d }) as Item, i.id), LADOS = Object.keys(LADO) as Lado[];
  return [escolha<Cruzamento['piso']>('Piso', PISOS_DE_RUA, () => eu().piso, (v) => muda('Mudar piso', { piso: v })), numero('Largura', () => eu().largura, (v) => muda('Mudar largura', { largura: v }), LIMITES.cruzamento, { passo: 0.5, avisar: m.avisar }), numero('Calçadas', () => eu().calcada, (v) => muda('Mudar calçadas', { calcada: v }), LIMITES.calcadaDaVia, { passo: 0.5, avisar: m.avisar }), numero('Esquina', () => eu().raio, (v) => muda('Mudar esquina', { raio: v }), LIMITES.raio, { passo: 0.25, avisar: m.avisar }),
    marcar('Faixas de pedestre', () => eu().faixas, (v) => muda('Mudar faixas', { faixas: v })), secao('A rua segue para'),
    ...LADOS.map((l) => marcar(LADO[l], () => eu().bracos.includes(l), (v) => { const b = LADOS.filter((q) => (q === l ? v : eu().bracos.includes(q))); if (b.length > 1) muda('Mudar saídas', { bracos: b }); else m.avisar('O cruzamento precisa de pelo menos duas saídas.'); }))];
}
