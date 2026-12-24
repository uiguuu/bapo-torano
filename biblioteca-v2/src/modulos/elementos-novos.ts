import { Caneta } from '../base/caneta.ts';
import type { Modulo } from '../base/tipos.ts';
import * as A from '../mobiliario/agencia.ts';
import * as B from '../mobiliario/balcoes.ts';
import * as I from '../mobiliario/cinema.ts';
import * as K from '../mobiliario/cozinha.ts';
import * as E from '../mobiliario/eletro.ts';
import * as O from '../mobiliario/escritorio.ts';
import * as F from '../mobiliario/festa.ts';
import * as W from '../mobiliario/lavagem.ts';
import * as U from '../mobiliario/luta.ts';
import { cadeira } from '../mobiliario/mesas.ts';
import * as M from '../mobiliario/moveis.ts';
import * as C from '../mobiliario/obra.ts';
import * as P from '../mobiliario/pet.ts';
import * as N from '../mobiliario/piscina.ts';
import { escova } from '../mobiliario/posto.ts';
import * as R from '../mobiliario/praca.ts';
import * as Q from '../mobiliario/quarto.ts';
import * as T from '../mobiliario/rodoviaria.ts';
import * as Z from '../mobiliario/samba.ts';
import * as S from '../mobiliario/saude.ts';
import * as G from '../mobiliario/seguranca.ts';
import * as V from '../mobiliario/sorvete.ts';
import * as H from '../mobiliario/templo.ts';

/** Avulsos da versão 2. O terreno de cada um é medido sozinho, a partir das caixas e do ponto de rotina. */
type Item = [id: string, nome: string, desenhar: (c: Caneta) => void];
const NOGUEIRA = '#6b3f24', MADEIRA = '#a9683a', AZUL = '#2f63c9', VERM = '#d8352a', OURO = '#ffd23f', VERDE = '#2f9d50', TURQUESA = '#2fb8b0', ROSA = '#e8408a', ROXO = '#7a4fd0', BRANCO = '#fffdf4', ESCURO = '#23304f';
const POR_CATEGORIA: Record<string, Item[]> = {
  'Quarto e banho': [
    ['cama-de-casal', 'Cama de casal', (c) => Q.cama(c, 1.7, NOGUEIRA, '#2f4a8a', '#f0b030')], ['cama-de-solteiro', 'Cama de solteiro', (c) => Q.cama(c, 0.95, MADEIRA, '#d8603a', '#fff3dc')], ['beliche', 'Beliche', (c) => M.beliche(c, '#f2c230', TURQUESA, '#ff7a5a')], ['berco', 'Berço com móbile', (c) => M.berco(c, '#ffffff', '#a8e0f0')],
    ['criado-mudo', 'Criado-mudo com abajur', (c) => Q.criadoMudo(c, NOGUEIRA, () => O.abajur(c, 0, 0))], ['guarda-roupa', 'Guarda-roupa', (c) => Q.guardaRoupa(c, 1.6, NOGUEIRA, '#e8c898')], ['comoda-com-tv', 'Cômoda com televisão', (c) => Q.comoda(c, 1.3, NOGUEIRA, '#e8c898', () => Q.tv(c, 0.9))], ['espelho', 'Espelho de chão', (c) => M.espelho(c, '#f0b030')],
    ['luminaria-de-pe', 'Luminária de pé', (c) => M.luminariaDePe(c, '#f0b030')], ['colchoes', 'Pilha de colchões', (c) => M.colchoes(c, 3)], ['vaso-sanitario', 'Vaso sanitário', (c) => Q.privada(c)], ['chuveiro', 'Chuveiro', (c) => Q.chuveiro(c, '#8fd0f0')], ['pia', 'Pia', (c) => S.pia(c, 0.8)], ['carrinho-de-malas', 'Carrinho de malas', (c) => Q.carrinhoDeMalas(c)],
  ],
  'Cozinha e comida': [
    ['mesa-de-jantar', 'Mesa de jantar', (c) => M.mesaDeJantar(c, 2.4, NOGUEIRA, '#d8603a', '#f0b030')], ['mesa-redonda', 'Mesa redonda', (c) => F.mesaRedonda(c, '#ffffff', ROSA, '#7fe0c4', () => V.taca(c, '#ff9dba', '#6b3a1e', 0, 0))], ['fogao-industrial', 'Fogão industrial', (c) => K.fogao(c, 1.6)], ['churrasqueira', 'Churrasqueira', (c) => K.churrasqueira(c, 1.6)], ['pia-industrial', 'Pia industrial', (c) => K.piaIndustrial(c, 1.6)], ['bufe', 'Bufê por quilo', (c) => K.bufe(c, 2.8, '#2f8f63', '#efe6d6')],
    ['vitrine-de-sorvete', 'Vitrine de sorvete', (c) => V.vitrineDeSorvete(c, 2.4, '#ffffff', '#ff7fb0', ['#ff9dba', '#6b3a1e', '#fff3c4', '#8fe0b0', '#7a3a9a', '#ffb04a', '#5ac8f0', VERM])], ['maquina-de-sorvete', 'Máquina de sorvete', (c) => V.maquinaDeExpresso(c, '#ff7fb0')], ['casquinha-gigante', 'Casquinha gigante', (c) => V.casquinhaGigante(c, ['#ff7fb0', '#fff6e0'])], ['mesa-com-guarda-sol', 'Mesa com guarda-sol', (c) => V.mesinhaComGuardaSol(c, '#ff7fb0', '#ffffff', '#7fe0c4', (q) => cadeira(c, q))],
    ['pipoqueira', 'Carrinho de pipoca', (c) => I.pipoqueira(c)], ['carrinho-de-churros', 'Carrinho de churros', (c) => R.carrinhoDeChurros(c, ROSA, '#fff3d0')],
  ],
  'Loja e escritório': [
    ['escrivaninha', 'Escrivaninha com cadeira', (c) => { O.escrivaninha(c, 1.6, BRANCO, MADEIRA, () => { B.computador(c, -0.2, 0.1); O.papeis(c, 0.4, 0); }); c.em(-0.2, -0.75, 0, () => O.cadeiraDeEscritorio(c, '#d8603a')); }], ['arquivo-de-aco', 'Arquivo de aço', (c) => O.arquivoDeAco(c, 2)], ['guiches', 'Balcão com guichês', (c) => { B.balcao(c, 3, { corpo: AZUL, tampo: BRANCO, painel: '#5a86e0', pe: ESCURO }, () => { for (const x of [-0.75, 0.75]) B.computador(c, x, 0); }); A.guiches(c, 3, 2, ESCURO, OURO, ESCURO); }],
    ['caixa-eletronico', 'Caixa eletrônico', (c) => A.terminalDeSaque(c, '#1f6b52', '#b8e04a')], ['mesa-de-celulares', 'Mesa de celulares', (c) => E.mesaDeCelulares(c, 2.4, '#3a3fb0')], ['maquina-de-lavar', 'Máquina de lavar', (c) => E.maquinaDeLavar(c)], ['geladeira-de-casa', 'Geladeira de casa', (c) => E.geladeiraNova(c, '#f4f7f8')], ['ventilador', 'Ventilador', (c) => E.ventilador(c, '#ff7a2e')], ['videogame', 'Videogame com pufes', (c) => E.videogame(c, '#ff7a2e')],
    ['tapetes-enrolados', 'Tapetes enrolados', (c) => M.tapetesEnrolados(c, ['#d8603a', TURQUESA, '#f0b030', ROXO])], ['etiqueta-de-preco', 'Etiqueta de preço', (c) => M.etiqueta(c, '99')], ['mostruario-de-pisos', 'Mostruário de pisos', (c) => C.mostruarioDePisos(c, 2.4)], ['caixas-de-correio', 'Caixas de correio', (c) => R.caixasDeCorreio(c, 4, '#c8523a')],
  ],
  Saúde: [
    ['leito', 'Leito de hospital', (c) => S.leito(c, '#8fd0c8')], ['maca', 'Maca', (c) => S.maca(c, '#6fb6c4')], ['soro', 'Suporte de soro', (c) => S.soro(c)], ['monitor-cardiaco', 'Monitor cardíaco', (c) => S.monitorCardiaco(c)], ['cadeira-de-rodas', 'Cadeira de rodas', (c) => S.cadeiraDeRodas(c, AZUL)], ['biombo', 'Biombo', (c) => S.biombo(c, 1.8, '#8fd0c8')], ['armario-de-remedios', 'Armário de remédios', (c) => S.armarioDeRemedios(c, 1.4)], ['raio-x', 'Aparelho de raio X', (c) => S.raioX(c)],
  ],
  Segurança: [
    ['grade', 'Grade de cela', (c) => G.grade(c, 2)], ['catre', 'Catre', (c) => G.catre(c, 1.7)], ['detector-de-metais', 'Detector de metais', (c) => A.detectorDeMetais(c)], ['uniformes-de-bombeiro', 'Uniformes de bombeiro', (c) => G.uniformes(c, 3)], ['poste-de-descida', 'Poste de descida', (c) => G.posteDeDescida(c)], ['hidrante', 'Hidrante', (c) => G.hidrante(c)], ['barras-de-ouro', 'Barras de ouro', (c) => A.barrasDeOuro(c)], ['sacos-de-dinheiro', 'Sacos de dinheiro', (c) => A.sacosDeDinheiro(c, 3)], ['porquinho', 'Porquinho gigante', (c) => A.porquinho(c)],
  ],
  'Cultura e fé': [
    ['banco-de-igreja', 'Banco de igreja', (c) => H.bancoDeIgreja(c, 2.4, MADEIRA, NOGUEIRA)], ['altar', 'Altar', (c) => H.altar(c)], ['pulpito', 'Púlpito', (c) => H.pulpito(c, MADEIRA)], ['confessionario', 'Confessionário', (c) => H.confessionario(c, MADEIRA, '#8c2f3a')], ['velario', 'Velário', (c) => H.velario(c)], ['pia-batismal', 'Pia batismal', (c) => H.piaBatismal(c)], ['harmonio', 'Harmônio', (c) => H.harmonio(c, MADEIRA)], ['santo', 'Imagem de santo', (c) => H.santo(c, AZUL, BRANCO)],
    ['poltronas-de-cinema', 'Poltronas de cinema', (c) => I.poltronas(c, 4, '#d8353f', '#a81f30')], ['projetor', 'Projetor', (c) => I.projetor(c)], ['surdo', 'Surdo', (c) => Z.surdo(c, AZUL, BRANCO)], ['caixa-de-guerra', 'Caixa de guerra', (c) => Z.caixaDeGuerra(c, ROSA)], ['microfone', 'Microfone', (c) => Z.microfone(c)], ['fantasia', 'Fantasia no manequim', (c) => Z.fantasia(c, ROXO, TURQUESA)], ['estandarte', 'Estandarte', (c) => Z.estandarte(c, ROXO, OURO, ROSA)], ['mesa-de-costura', 'Mesa de costura', (c) => Z.mesaDeCostura(c, ROSA)], ['bau-de-fantasias', 'Baú de fantasias', (c) => Z.bau(c, MADEIRA, [ROSA, OURO, TURQUESA, ROXO])],
  ],
  'Festa e lazer': [
    ['caixa-de-som', 'Caixa de som', (c) => Z.caixaDeSom(c)], ['cabine-de-dj', 'Cabine de DJ', (c) => F.cabineDeDj(c, '#3a2470', ROSA)], ['pista-de-luz', 'Pista de luz', (c) => F.pistaDeLuz(c, 4, 4, 0.8, [ROSA, '#5ac8f0', OURO, ROXO])], ['mesa-do-bolo', 'Mesa do bolo', (c) => F.mesaDoBolo(c, 2.2, '#5a2a7a', OURO)], ['presentes', 'Presentes', (c) => F.presentes(c)], ['cama-elastica', 'Cama elástica', (c) => F.camaElastica(c, ROSA)], ['piscina-de-bolinhas', 'Piscina de bolinhas', (c) => F.piscinaDeBolinhas(c, 2, 1.6)],
    ['ringue', 'Ringue de luta', (c) => U.ringue(c, 4.6, '#f4ead0', ESCURO, VERM, AZUL)], ['arquibancada', 'Arquibancada', (c) => U.arquibancada(c, 4, 3, '#6a5a78', AZUL)], ['gongo', 'Gongo', (c) => U.gongo(c)], ['cinturao', 'Cinturão de campeão', (c) => U.cinturao(c)],
    ['piscina', 'Piscina', (c) => N.piscina(c, 4, 3)], ['espreguicadeira', 'Espreguiçadeira', (c) => N.espreguicadeira(c, TURQUESA)], ['guarda-sol', 'Guarda-sol', (c) => N.guardaSol(c, VERM, BRANCO)], ['escorregador', 'Escorregador', (c) => R.escorregador(c, VERM, OURO)], ['balanco', 'Balanço', (c) => R.balanco(c, AZUL, OURO)], ['gangorra', 'Gangorra', (c) => R.gangorra(c, VERDE, VERM)], ['caixa-de-areia', 'Caixa de areia', (c) => R.caixaDeAreia(c, 2, 1.8)],
  ],
  'Obra e jardim': [
    ['monte-de-areia', 'Monte de areia', (c) => C.monte(c, '#eecb86', '#e2b968', 2, 1.6)], ['tijolos', 'Pilha de tijolos', (c) => C.pilhaDeTijolos(c, 4)], ['cimento', 'Sacos de cimento', (c) => C.sacosDeCimento(c, 3)], ['caixa-dagua', "Caixa d'água", (c) => C.caixaDagua(c)], ['betoneira', 'Betoneira', (c) => C.betoneira(c, '#f2a52a')], ['carrinho-de-mao', 'Carrinho de mão', (c) => C.carrinhoDeMao(c, VERM, '#e2b968')], ['canos', 'Canos', (c) => C.canos(c, 2.4)], ['andaime', 'Andaime', (c) => C.andaime(c, 1.9)], ['telhas', 'Pilha de telhas', (c) => C.telhas(c)], ['parede-em-obra', 'Parede em obra', (c) => C.paredeEmObra(c, 2.6)],
    ['arbusto', 'Arbusto florido', (c) => R.arbusto(c, 1.8)], ['palmeirinha', 'Palmeirinha', (c) => R.palmeirinha(c)], ['varal', 'Varal', (c) => W.varal(c, 2, [VERM, BRANCO, TURQUESA, OURO])],
  ],
  Bichos: [
    ['cachorro', 'Cachorro', (c) => P.cachorro(c, '#e8b06a', '#a9683a', VERM)], ['cachorro-malhado', 'Cachorro malhado', (c) => P.cachorro(c, '#fffdf4', '#3a3d45', AZUL)], ['gato', 'Gato', (c) => P.gato(c, '#f4a24a', '#c8702a')], ['aquarios', 'Parede de aquários', (c) => P.aquarios(c, 3, '#2b3a6a')], ['gaiola-de-passarinho', 'Gaiola de passarinho', (c) => P.gaiola(c, '#e9b44c', '#5fcf5a')], ['casinha-de-cachorro', 'Casinha de cachorro', (c) => P.casinha(c, '#f2c230', VERM)], ['racao', 'Sacos de ração', (c) => P.racao(c, 3, [VERM, AZUL, VERDE])], ['cercadinho', 'Cercadinho com grama', (c) => P.cercadinho(c, 2.8, 2.2, ROXO)],
    ['mesa-de-tosa', 'Mesa de tosa', (c) => P.mesaDeTosa(c, ROXO, () => P.cachorro(c, '#ffb0cf', ROSA, '#b8e04a'))], ['banheira-de-pet', 'Banheira de pet', (c) => P.banheiraDePet(c, '#2f9fd0')], ['arranhador', 'Arranhador', (c) => P.arranhador(c, ROSA)],
  ],
  'Rua e veículos': [
    ['onibus', 'Ônibus', (c) => T.onibus(c, { cor: VERM, escura: '#8f2a1f', faixa: '#f7f5ec', destino: 'CENTRO', numero: '101' })], ['ambulancia', 'Ambulância', (c) => S.ambulancia(c)], ['viatura', 'Viatura', (c) => G.viatura(c)], ['caminhao-de-bombeiros', 'Caminhão de bombeiros', (c) => G.caminhaoDeBombeiros(c)], ['carro-alegorico', 'Carro alegórico', (c) => Z.carroAlegorico(c, ROXO, ROSA, TURQUESA)], ['bicicleta', 'Bicicleta', (c) => R.bicicletaDeRua(c, TURQUESA)],
    ['assentos-de-espera', 'Assentos de espera', (c) => T.assentos(c, 4, '#1f5fa8', '#ffc72e', [1])], ['catraca', 'Catraca', (c) => T.catraca(c, '#1f5fa8')], ['totem-de-plataforma', 'Placa de plataforma', (c) => T.totemDePlataforma(c, 'A', VERM)], ['guarda-volumes', 'Guarda-volumes', (c) => T.guardaVolumes(c, 4, [AZUL, OURO, VERDE, VERM])], ['cancela', 'Cancela', (c) => R.cancela(c)], ['totem-de-ticket', 'Totem de ticket', (c) => R.totemDeTicket(c, OURO)], ['escova-de-lava-jato', 'Escova de lava-jato', (c) => escova(c, TURQUESA, ROSA)], ['lavadora-de-pressao', 'Lavadora de pressão', (c) => W.lavadora(c, OURO)], ['aspirador', 'Aspirador de posto', (c) => W.aspirador(c, VERM)],
  ],
};
/** Menor terreno centrado em que tudo cabe, em passos de 10 cm. */
const medir = (c: Caneta, eixo: 'x' | 'z', lado: 'largura' | 'profundidade') => Math.max(0.3, Math.ceil(20 * Math.max(...c.pecas.map((p) => Math.abs(p[eixo]) + p[lado] / 2), ...c.pontos.map((p) => Math.abs(p[eixo]) + 0.3)) - 0.001) / 10);
export function avulsosNovos(): Modulo[] {
  return Object.entries(POR_CATEGORIA).flatMap(([categoria, itens]) => itens.map(([id, nome, desenhar]) => { const c = new Caneta(); desenhar(c); return c.modulo({ id: `peca-${id}`, nome, largura: medir(c, 'x', 'largura'), profundidade: medir(c, 'z', 'profundidade'), categoria }); }));
}
