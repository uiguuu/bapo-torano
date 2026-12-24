import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { MORADOR, type Modulo } from '../src/base/tipos.ts';
import { usosConhecidos } from '../src/catalogo/usos.ts';
import { avulsos, estabelecimentos } from '../src/modulos/todos.ts';
import { AVULSOS, MODULOS, semProblemas } from './comum.ts';
import { daBorda, planta } from '../src/base/rotas.ts';

const DA_V1 = ['padaria', 'supermercado', 'academia', 'posto', 'bar-sinuca', 'oficina', 'farmacia', 'barbearia', 'loterica', 'pizzaria'];
const DA_V2 = ['hospital', 'delegacia', 'bombeiros', 'construcao', 'restaurante', 'hotel', 'igreja', 'cinema', 'escola-de-samba', 'condominio', 'estacionamento', 'lava-jato', 'banco', 'salao-de-festas', 'arena-de-luta', 'eletronicos', 'pet-shop', 'sorveteria', 'loja-de-moveis', 'terminal-de-onibus'];
/** Impressão digital dos dez lugares e das 56 peças da versão 1: mapas já feitos continuam iguais. */
const V1 = { Modulos: '86d048c2ee5e0e70', Elementos: '507f9148af29e7dc' }, digital = (l: Modulo[]) => createHash('sha256').update(JSON.stringify(l)).digest('hex').slice(0, 16);
const EPS = 0.002;

test('Modulos.json está em dia com as receitas', () => assert.deepEqual(MODULOS.modulos, JSON.parse(JSON.stringify(estabelecimentos()))));
test('Elementos.json está em dia com as receitas', () => assert.deepEqual(AVULSOS.modulos, JSON.parse(JSON.stringify(avulsos()))));
test('os 30 lugares estão no arquivo, com os da versão 1 na frente e sem mudar uma caixa', () => {
  assert.deepEqual(MODULOS.modulos.map((m) => m.id).sort(), [...DA_V1, ...DA_V2].sort()); assert.deepEqual(MODULOS.modulos.slice(0, 10).map((m) => m.id), DA_V1);
  assert.equal(digital(MODULOS.modulos.slice(0, 10)), V1.Modulos); assert.equal(digital(AVULSOS.modulos.slice(0, 56)), V1.Elementos);
});
test('todo uso tem nome no catálogo e todo módulo tem categoria', () => semProblemas([...MODULOS.modulos, ...AVULSOS.modulos].flatMap((m) => [...(m.categoria ? [] : [`${m.id} sem categoria`]), ...m.pontos.filter((p) => !usosConhecidos.includes(p.uso)).map((p) => `${m.id}: uso ${p.uso}`)]), 'usos'));

for (const [nome, arq] of [['Modulos', MODULOS], ['Elementos', AVULSOS]] as const) test(`${nome}.json segue o contrato`, () => {
  assert.equal(arq.formato, 'bapo-modulos-1'); const ids = new Set<string>(), erros: string[] = [];
  for (const m of arq.modulos) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.id) || ids.has(m.id)) erros.push(`id ${m.id}`); ids.add(m.id);
    if (!m.nome || !(m.largura > 0) || !(m.profundidade > 0) || !m.pecas.length || !Array.isArray(m.portas) || !Array.isArray(m.pontos)) erros.push(`cabeçalho ${m.id}`);
    for (const p of m.pecas) {
      if (p.tipo !== 'caixa' || !/^#[0-9a-f]{6}$/.test(p.cor) || typeof p.solido !== 'boolean') erros.push(`${m.id} ${p.elemento}: tipo, cor ou solido`);
      if (![p.x, p.y, p.z, p.largura, p.altura, p.profundidade].every(Number.isFinite) || Math.min(p.largura, p.altura, p.profundidade) <= 0) erros.push(`${m.id} ${p.elemento}: medida`);
      if (Math.abs(p.x) + p.largura / 2 > m.largura / 2 + EPS || Math.abs(p.z) + p.profundidade / 2 > m.profundidade / 2 + EPS) erros.push(`${m.id} ${p.elemento} ${p.cor}: sai do módulo em ${p.x}, ${p.z}`);
      if (p.y - p.altura / 2 < -EPS || p.y + p.altura / 2 > 3.6) erros.push(`${m.id} ${p.elemento}: altura ${p.y}`);
      if (p.solido && p.y - p.altura / 2 > MORADOR.altura) erros.push(`${m.id} ${p.elemento}: sólida acima da cabeça`);
    }
    for (const p of m.pontos) if (!p.uso || Math.abs(p.x) > m.largura / 2 || Math.abs(p.z) > m.profundidade / 2) erros.push(`${m.id}: ponto ${p.nome} fora`);
  }
  semProblemas(erros, nome);
});

for (const m of MODULOS.modulos) test(`${m.nome}: escala, entradas e rotas`, () => {
  const de = (nome: string) => m.pecas.filter((p) => p.elemento?.replace(/-\d+$/, '') === nome), topo = (ps: Modulo['pecas']) => Math.max(...ps.map((p) => p.y + p.altura / 2)), erros: string[] = [];
  // escala com o morador de 1,38 m
  const faixa = (elemento: string, min: number, max: number) => { const solidas = de(elemento).filter((p) => p.solido); if (solidas.length && (topo(solidas) < min || topo(solidas) > max)) erros.push(`${elemento}: superfície a ${topo(solidas).toFixed(2)} m`); };
  faixa('cadeira', 0.38, 0.5); faixa('mesa', 0.6, 0.85); faixa('balcao', 0.78, 1.0); faixa('banqueta', 0.55, 0.8); faixa('mureta', 0.9, 1.15);
  if (de('parede-fundo').length && topo(de('parede-fundo')) < MORADOR.altura * 1.6) erros.push('parede alta baixa demais');

  // entradas: vão do tamanho anunciado, livre de parede e de móvel
  assert.ok(m.portas.length > 0);
  for (const p of [...m.portas, ...(m.passagens ?? [])]) {
    if (p.largura < 1.4) erros.push(`porta em ${p.x} estreita`);
    const de90 = p.lado === 'direita' || p.lado === 'esquerda';
    for (let fundo = 0.02; fundo <= 1.0; fundo += 0.07) { const [cx, cz] = daBorda(p, m, fundo); for (const s of m.pecas) if (s.solido) { const lado = de90 ? Math.abs(s.z - cz) - s.profundidade / 2 : Math.abs(s.x - cx) - s.largura / 2, frente = de90 ? Math.abs(s.x - cx) - s.largura / 2 : Math.abs(s.z - cz) - s.profundidade / 2; if (lado < p.largura / 2 - 0.02 && frente < 0) erros.push(`porta em ${p.x}: ${s.elemento} no vão, a ${fundo.toFixed(2)} m`); } }
  }
  // rotas: todo ponto cabe no lugar e dá para ir da primeira porta até ele, com folga de 7 cm além do corpo
  const justa = planta(m), larga = planta(m, 0.33);
  for (const p of m.pontos) { if (!justa.livre(p.x, p.z)) erros.push(`ponto "${p.nome}" (${p.x}, ${p.z}) encosta em algo`); else if (!justa.chega(p.x, p.z)) erros.push(`ponto "${p.nome}" (${p.x}, ${p.z}) sem caminho`); }
  for (const p of m.portas) { const [x, z] = daBorda(p, m, 0.6); if (!larga.chega(x, z)) erros.push(`porta em ${p.x} sem ligação folgada com a primeira`); }
  for (const p of m.passagens ?? []) if (!larga.chega(p.x, p.z)) erros.push(`passagem em ${p.x} sem ligação`);
  const usos = new Set(m.pontos.map((p) => p.uso)); if (m.pontos.length < 10 || usos.size < 4) erros.push(`só ${m.pontos.length} pontos e ${usos.size} usos`);
  if (justa.area < m.largura * m.profundidade * 0.2) erros.push(`circulação de só ${justa.area.toFixed(1)} m²`);
  semProblemas(erros, m.nome);
});
test('orçamento de caixas', () => semProblemas(MODULOS.modulos.filter((m) => m.pecas.length > 1200).map((m) => `${m.id}: ${m.pecas.length}`), 'caixas'));
test('a prova de rota enxerga bloqueio: um muro atravessado corta os pontos do fundo', () => {
  for (const m of MODULOS.modulos) {
    const muro = { tipo: 'caixa' as const, x: 0, y: 0.5, z: 0, largura: m.largura, altura: 1, profundidade: 0.2, cor: '#000000', solido: true }, antes = planta(m), depois = planta({ ...m, pecas: [...m.pecas, muro] });
    const aoFundo = m.pontos.filter((p) => p.z < -0.5 && antes.chega(p.x, p.z)); assert.ok(aoFundo.length > 0, m.id);
    const lateral = [...m.portas, ...(m.passagens ?? [])].some((p) => p.z < -0.2); if (!lateral) assert.ok(aoFundo.every((p) => !depois.chega(p.x, p.z)), `${m.id}: o muro não cortou nada`);
    assert.ok(depois.area < antes.area * 0.95, `${m.id}: a área livre não caiu`);
  }
});
