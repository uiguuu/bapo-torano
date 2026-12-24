import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import { letreiro, mureta, pilar, type Tinta } from '../estrutura/paredes.ts';
import * as B from '../mobiliario/balcoes.ts';
import * as S from '../mobiliario/bar.ts';
import * as N from '../mobiliario/barbearia.ts';
import * as D from '../mobiliario/diversos.ts';
import * as G from '../mobiliario/ginastica.ts';
import * as M from '../mobiliario/mesas.ts';
import * as O from '../mobiliario/oficina.ts';
import * as F from '../mobiliario/padaria.ts';
import * as X from '../mobiliario/posto.ts';
import * as V from '../mobiliario/veiculos.ts';
import { avulsosNovos } from './elementos-novos.ts';

/** Peças avulsas no mesmo contrato dos módulos, para mobiliar à mão no editor. */
type Item = [id: string, nome: string, largura: number, profundidade: number, desenhar: (c: Caneta) => void];
const T: Tinta = { parede: '#f8dca4', faixa: '#c8523a', moldura: '#8c4f2b', rodape: '#6b3a22' };
const CORES = ['#d8352a', '#f2c230', '#2f63c9', '#f4f1e6', '#2f9d50', '#f08a2a'], GARRAFAS = ['#2f7a4a', '#c98a2a', '#7a3b22', '#d8dfe0', '#3f8fae', '#b03a3a'];
const MADEIRA = { corpo: '#8c4f2b', tampo: '#efe6d6', painel: '#b06a3a' };

const ESTRUTURA: Item[] = [
  ['parede-vitrine', 'Parede com vitrine', 3, 0.2, (c) => mureta(c, 3, 0, 0, T, true)],
  ['parede-baixa', 'Parede baixa', 3, 0.2, (c) => mureta(c, 3, 0, 0, { ...T, fora: T.parede }, false)],
  ['parede-alta', 'Parede alta', 3, 0.2, (c) => c.objeto('parede-alta', 'estrutura', () => c.s(T.parede, 2.98, 2.52, 0.16, 0, 0, 0).p(T.faixa, 2.99, 0.95, 0.19, 0, 0, 0).p(T.moldura, 2.99, 0.05, 0.2, 0, 0.95, 0).p(T.moldura, 3, 0.08, 0.2, 0, 2.52, 0))],
  ['pilar', 'Pilar', 0.3, 0.3, (c) => pilar(c, T.moldura, 0, 0)],
  ['letreiro', 'Letreiro aberto', 2.6, 0.4, (c) => letreiro(c, 'ABERTO', 0.4, { y: 1.2, fundo: '#c8362a', letra: '#fff3d4', borda: '#ffd45e' })],
  ['cobertura-de-posto', 'Cobertura de posto', 6, 4.2, (c) => { for (const x of [-2, 2]) c.em(x, 0, 0, () => X.coluna(c, '#f7f5ec', '#ffc72e', 3)); X.cobertura(c, 5.9, 4, 3, '#1d4f9c', '#ffc72e', '#f7f5ec'); }],
];
const MOBILIARIO: Item[] = [
  ['cadeira', 'Cadeira', 0.6, 0.6, (c) => M.cadeira(c, '#d9422f')], ['banqueta', 'Banqueta', 0.5, 0.5, (c) => M.banqueta(c, '#c8362a')], ['banco', 'Banco', 2, 0.6, (c) => M.banco(c, 1.9, '#a9683a', '#3a3d45')],
  ['mesa-com-cadeiras', 'Mesa com cadeiras', 2.4, 2.4, (c) => M.conjunto(c, { mesa: '#f3b92f', toalha: '#d9422f', cadeira: '#f3b92f' }, () => { M.garrafa(c, '#7a4318', 0, 0); M.copo(c, '#f7b733', 0.2, 0.15); })],
  ['sofa', 'Sofá', 2.2, 0.8, (c) => M.sofa(c, 2.1, '#7a3b22', '#a9582f')], ['planta', 'Planta', 0.6, 0.6, (c) => M.vaso(c, '#c4673a', 1.05)], ['lixeira', 'Lixeira', 0.5, 0.5, (c) => M.lixeira(c, '#2f8f63')], ['botijao', 'Botijão', 0.5, 0.5, (c) => M.botijao(c)],
  ['balcao', 'Balcão com caixa', 2.6, 0.8, (c) => B.balcao(c, 2.4, MADEIRA, () => { B.registradora(c, 0.8, 0); B.maquininha(c, 0.45, 0.15); })],
  ['vitrine-de-doces', 'Vitrine de doces', 2.4, 0.9, (c) => B.vitrineBaixa(c, 2.2, '#f4e3c4', '#8c4f2b', (n, y, z) => (n ? F.paes(c, 7, 2, y, z) : F.doces(c, 2, y, z, 0.24)))],
  ['geladeira', 'Geladeira de bebidas', 1.7, 0.8, (c) => B.geladeira(c, '#d8432f', '#fff3d4', 2, GARRAFAS)], ['freezer', 'Freezer de sorvete', 1.6, 0.8, (c) => B.freezer(c, 1.5, '#f4f7f7', '#e8415a', ['#f08ab0', '#6b3a1e', '#fff3c4', '#7fd0a0'])],
  ['gondola', 'Gôndola', 2.6, 0.9, (c) => B.gondola(c, 2.5, '#c8362a', CORES)], ['estante-de-paes', 'Estante de pães', 2.3, 0.5, (c) => B.estante(c, 2.2, 1.62, '#8c4f2b', '#a9683a', 4, (y, n) => F.paes(c, n ? 6 : 12, 2, y, 0.04, !n))], ['cesto', 'Cesto de pães', 0.7, 0.6, (c) => B.cesto(c, '#c98a4a', ['#d99a45', '#c98234'])],
  ['forno-de-pao', 'Forno de pão', 1.8, 1, (c) => F.fornoDePao(c)], ['forno-a-lenha', 'Forno a lenha', 2.3, 2.2, (c) => D.fornoALenha(c)],
  ['checkout', 'Caixa de mercado', 0.8, 2.2, (c) => D.checkout(c, '#1f8f5a', '#d8352a')], ['carrinho-de-compras', 'Carrinho de compras', 0.7, 1, (c) => D.carrinhoDeCompras(c, '#d8352a', CORES)], ['banca-de-frutas', 'Banca de frutas', 2.6, 1.1, (c) => D.banca(c, 2.4, '#a9683a', ['#d8352a', '#f08a2a', '#5fae3f', '#f2c230', '#7c2f8f', '#e8a23a', '#2f8f4e'])], ['corda-de-fila', 'Corda de fila', 2.6, 0.4, (c) => D.cordaDeFila(c, 2.2, '#c8362a')],
  ['esteira', 'Esteira', 1, 3, (c) => G.esteira(c, '#c8f03c')], ['bicicleta-ergometrica', 'Bicicleta ergométrica', 2, 1.4, (c) => G.bicicleta(c, '#ff6a3c')], ['supino', 'Supino', 2, 1.7, (c) => G.supino(c, '#5b3fb0', '#d8352a')], ['gaiola', 'Gaiola de agachamento', 2, 3, (c) => G.gaiola(c, '#ff6a3c', '#d8352a')], ['halteres', 'Estante de halteres', 2.6, 0.7, (c) => G.estanteDeHalteres(c, 2.4, '#5b3fb0', ['#d8352a', '#2f63c9', '#c8f03c'])], ['saco-de-pancada', 'Saco de pancada', 1, 2.2, (c) => G.sacoDePancada(c, '#23262f', '#c8f03c')], ['armarios', 'Armários', 1.8, 0.6, (c) => G.armarios(c, 1.7, ['#ff6a3c', '#c8f03c', '#7fe0d0'])],
  ['mesa-de-sinuca', 'Mesa de sinuca', 3.8, 2.8, (c) => S.sinuca(c, '#7a4022', '#1f9d58', '#5a2c18')], ['jukebox', 'Jukebox', 1, 2.2, (c) => S.jukebox(c)], ['fliperama', 'Fliperama', 0.9, 2.2, (c) => S.fliperama(c, '#5b3fb0', '#e8415a', '#1f3f8f')], ['barril', 'Barril', 0.8, 0.8, (c) => S.barril(c, '#8a4f2a', '#3a3d45')], ['engradados', 'Engradados', 0.7, 0.6, (c) => S.engradado(c, '#d8432f', 3)],
  ['cadeira-de-barbeiro', 'Cadeira de barbeiro', 0.9, 1.2, (c) => N.cadeiraDeBarbeiro(c, '#b8322a', '#e8dcc0')], ['poste-de-barbeiro', 'Poste de barbeiro', 0.5, 0.5, (c) => N.poste(c)], ['lavatorio', 'Lavatório', 0.9, 1.5, (c) => N.lavatorio(c, '#ffffff', '#17404a')],
  ['bomba', 'Bomba de combustível', 1.1, 0.8, (c) => X.bomba(c, '#1d4f9c', '#ffc72e')], ['calibrador', 'Calibrador', 0.7, 1.9, (c) => X.calibrador(c)], ['cone', 'Cone', 0.5, 0.5, (c) => X.cone(c)],
  ['elevador', 'Elevador de carro', 3, 3.2, (c) => O.elevador(c, '#f07a2a', 1.42)], ['bancada', 'Bancada de oficina', 2.4, 1, (c) => O.bancada(c, 2.2, '#27496d', '#a9683a')], ['pneus', 'Pilha de pneus', 0.8, 0.8, (c) => O.pilhaDePneus(c, 4)], ['carrinho-de-ferramentas', 'Carrinho de ferramentas', 0.9, 0.7, (c) => O.carrinhoDeFerramentas(c, '#d8352a')], ['compressor', 'Compressor', 1.3, 0.6, (c) => O.compressor(c, '#2f63c9')], ['tambor', 'Tambor de óleo', 0.7, 0.7, (c) => O.tambor(c, '#2f8f63')], ['guincho', 'Guincho de motor', 1.7, 1, (c) => O.guincho(c, '#f2c230')],
  ['carro', 'Carro', 3.8, 1.8, (c) => V.carro(c, { cor: '#d8432f', escura: '#8f2a1f' })], ['taxi', 'Táxi', 3.8, 1.8, (c) => V.carro(c, { cor: '#f2c230', escura: '#a8801a', taxi: true })], ['carro-de-viagem', 'Carro com bagagem', 3.8, 1.8, (c) => V.carro(c, { cor: '#3aa08a', escura: '#1f5f52', bagageiro: true })], ['moto-de-entrega', 'Moto de entrega', 2, 0.9, (c) => V.moto(c, '#d8352a', '#d8352a')],
];
export function avulsos(): Modulo[] {
  const fazer = (categoria: string) => ([id, nome, largura, profundidade, desenhar]: Item): Modulo => { const c = new Caneta(); desenhar(c); return c.modulo({ id: `peca-${id}`, nome, largura, profundidade, categoria }); };
  return [...ESTRUTURA.map(fazer('Estrutura')), ...MOBILIARIO.map(fazer('Mobiliário')), ...avulsosNovos()];
}
