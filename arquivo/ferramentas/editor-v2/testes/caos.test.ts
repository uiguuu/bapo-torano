import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisar } from '../src/analise/avisos.ts';
import { Malha } from '../src/analise/malha.ts';
import { testarTrajeto } from '../src/analise/trajeto.ts';
import { Editor } from '../src/app/editor.ts';
import { Loja } from '../src/app/loja.ts';
import { cruzamentoNovo, ligacaoPara, vaoNovo } from '../src/gestos/novas.ts';
import { ajustarPortas, encaixarEm, mapaVazio, porNaParede, viaNova } from '../src/modelo/acoes.ts';
import { escreverMapa, lerTexto } from '../src/modelo/arquivo.ts';
import { mapaDeExemplo } from '../src/modelo/exemplo.ts';
import { ladeiraDeExemplo } from '../src/modelo/exemploLadeira.ts';
import { LADOS, pegada } from '../src/modelo/geometria.ts';
import { moverPonto } from '../src/modelo/manchas.ts';
import { esculpir, inclinar, redimensionar } from '../src/modelo/relevo.ts';
import type { Edificio, Giro, Item, Mapa } from '../src/modelo/tipos.ts';
import { extensoes, paraV1 } from '../src/modelo/versoes.ts';

const volta = (m: Mapa, passo = ''): void => { const c = lerTexto(escreverMapa(m, true)); assert.ok(c.tipo === 'mapa'); assert.deepEqual(c.mapa, m, passo); assert.deepEqual(c.deFora, []); };

test('a ladeira de exemplo não tem aviso, todo trajeto chega e o arquivo vai e volta', () => {
  const m = ladeiraDeExemplo(), malha = new Malha(m); assert.deepEqual(analisar(m, malha).map((a) => a.texto), []); for (const t of m.trajetos) { const r = testarTrajeto(t, malha, m); assert.ok(r.chega, r.motivo); } volta(m);
  // Subir pelo elevador público, e não pelo barranco ao lado dele.
  const r = testarTrajeto(m.trajetos[2], malha, m); assert.ok(r.metros < 24 && Math.max(...r.pontos.map((p) => p.y ?? 0)) > 5.9, `${r.metros}`);
  const { mapa, perdas } = paraV1(m); assert.ok(perdas.length > 5); assert.deepEqual(extensoes(mapa), []); volta(mapa);
});
test('nada que o editor faz vira um arquivo que ele mesmo recusa', () => {
  const vistas = new Set<string>();
  for (let semente = 1; semente <= 12; semente++) {
    let s = semente * 7919; const sorte = (n: number) => { s = (s * 48271) % 2147483647; return s % n; }, entre = (a: number, b: number) => a + ((b - a) * sorte(1000)) / 1000, um = <T>(l: readonly T[]): T => l[sorte(l.length)];
    const loja = new Loja(semente % 3 ? mapaVazio() : semente % 2 ? mapaDeExemplo() : ladeiraDeExemplo()), ed = new Editor(loja), escolhido = () => loja.mapa.itens.find((i) => loja.selecao.has(i.id)), casas = () => loja.mapa.itens.filter((i): i is Edificio => i.tipo === 'edificio');
    const acoes: Record<string, () => void> = {
      area: () => { const x = Math.round(entre(-15, 10)), z = Math.round(entre(-12, 6)); ed.porArea(um(['rua', 'calcada', 'edificio'] as const), { x0: x, x1: x + 2 + sorte(9), z0: z, z1: z + 2 + sorte(9) }); },
      ligar: () => ed.por(ligacaoPara(loja.mapa, um(['escada', 'rampa', 'elevador'] as const), { x: entre(-15, 15), z: entre(-12, 12) }, sorte(4) as Giro, sorte(4)), true),
      via: () => ed.por(viaNova(Array.from({ length: 2 + sorte(4) }, (_, k) => [k * 4 - 10, entre(-9, 9)] as const), um(['rua', 'calcada'])), true), cruzar: () => ed.por(cruzamentoNovo(entre(-9, 9), entre(-9, 9), 1), true),
      escolher: () => { if (loja.mapa.itens.length) loja.escolher([um(loja.mapa.itens).id]); }, girar: () => ed.girar(sorte(2) ? 1 : -1), duplicar: () => ed.duplicar(), empurrar: () => { ed.empurrar(entre(-3, 3), entre(-3, 3)); loja.gravar('Mover'); }, apagar: () => { if (!sorte(4)) ed.apagar(); },
      andares: () => { const c = casas(); if (c.length) { const n = 1 + sorte(5), e = um(c); ed.mudarPisos('Mudar andares', (i) => { const x = { ...i, telhado: um(['telha', 'laje', 'terraco']), altura: entre(2.4, 6) } as Edificio; if (n > 1) x.andares = n; else delete x.andares; x.altura = Math.round(x.altura * 10) / 10; return ajustarPortas(x); }, e.id); } },
      parede: () => { const c = casas(); if (!c.length) return; const e = um(c), que = um(['portas', 'janelas', 'quebras'] as const), p = porNaParede(e, um(LADOS), Math.round(entre(-9, 9)), 1.2, sorte(e.andares ?? 1)); if (p && (que === 'quebras' || !e[que]?.length)) ed.porVao(e, que, vaoNovo(que, p)); },
      medir: () => { const i = escolhido(); if (i?.tipo === 'edificio') { const r = pegada(i, loja.mapa); ed.mudar('Mudar tamanho', () => encaixarEm(i, { ...r, x1: r.x0 + entre(1, 12), z1: r.z0 + entre(1, 12) }), i.id); } },
      ponto: () => { const i = escolhido(); if (i?.tipo === 'via') ed.mudar('Mudar curva', (v) => moverPonto(v as typeof i, sorte(i.pontos.length), Math.round(entre(-9, 9)), Math.round(entre(-9, 9))), i.id); },
      movel: () => { const a = sorte(4); ed.por({ id: '', tipo: 'movel', movel: 'mesa', x: entre(-9, 9), z: entre(-9, 9), giro: 0, ...(a && { andar: a }) } as Item); },
      relevo: () => ed.mudarTerreno('Relevo', um([() => inclinar(loja.mapa.terreno, entre(1, 9), um(LADOS)), () => esculpir(loja.mapa.terreno, um(['subir', 'baixar', 'aplainar', 'alisar']), entre(-9, 9), entre(-9, 9), 5, 0.6, 1), () => redimensionar(loja.mapa.terreno, { largura: 30 + sorte(20) })])()),
      assentar: () => { const c = casas(); if (c.length) ed.assentar(um(c).id); }, desfazer: () => { if (!sorte(3)) ed.desfazer(); },
    };
    const nomes = Object.keys(acoes), feito: string[] = [];
    for (let k = 0; k < 60; k++) { const n = um(nomes); acoes[n](); feito.push(n); volta(loja.mapa, `semente ${semente}: ${feito.slice(-6).join(', ')}`); extensoes(loja.mapa).forEach((e) => vistas.add(e)); }
    analisar(loja.mapa, new Malha(loja.mapa)); volta(paraV1(loja.mapa).mapa, `semente ${semente}, para a V1`);
    while (loja.podeDesfazer) loja.desfazer(); volta(loja.mapa);
  }
  assert.deepEqual([...vistas].sort(), ['cruzamentos', 'edifícios com mais de um andar', 'escadas, rampas e elevadores', 'janelas escolhidas', 'paredes e vidros destrutíveis', 'peças em outros andares', 'relevo', 'ruas em curva', 'altura fixa de construções', 'trajetos entre andares'].sort());
});
