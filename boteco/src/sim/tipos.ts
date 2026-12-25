import type { TipoObjeto } from './objetos/fichas.ts';
import type { TipoRodado, Vinculo } from './rodas/rodado.ts';
import type { Carona } from './volante/lugares.ts';

export type Temperamento = 'esquentado' | 'valente' | 'medroso' | 'curioso' | 'tranquilo' | 'apaziguador';
/** O que os braços estão preparando ou acabaram de fazer. */
export type Acao = 'soco' | 'empurrao' | 'arremesso' | 'mesa' | 'corpo' | 'tiro' | 'gancho' | 'chute' | 'contra' | 'pisao' | 'cadeirada' | 'voadora';

export type Causa =
  // origens da confusão
  | 'cerveja' | 'sinuca' | 'futebol' | 'puxou-cadeira' | 'conta'
  // consequências
  | TipoObjeto | 'golpe' | 'empurrao' | 'arremessado' | 'esbarrao' | 'amigo' | 'separou' | 'rixa'
  // ambiente
  | 'vidro' | 'explosao' | 'atropelado' | 'rodas' | 'tiro' | 'batida'
  // bolso
  | 'prejuizo';

/** O que machucou o corpo. Inclui acidentes, que não têm culpado. */
export type CausaDano = TipoObjeto
  | 'golpe' | 'empurrao' | 'arremessado' | 'esbarrao' | 'parede' | 'tropeco' | 'escorregao'
  | 'vidro' | 'explosao' | 'atropelado' | 'escada' | 'rodas' | 'fogo' | 'tiro' | 'batida';

/** Consequências que ficam na conta de quem provocou. Ver regras/bagunca.ts. */
export type Feito = 'objeto' | 'queda' | 'jogado' | 'cadeia' | 'armadilha' | 'mesa' | 'garrafa' | 'vidro' | 'nocaute' | 'eliminacao';

export interface Morte {
  t: number; quem: number; causa: CausaDano;
  /** Quem provocou a pancada final, ou -1 num acidente. */
  autor: number;
  /** Quem mais machucou esta pessoa na rodada, ou -1. */
  quemMaisFeriu: number;
  /** No tropeço, a coisa que estava no caminho. */
  tropecouEm?: TipoObjeto;
}

export type Estado =
  | 'sentado' | 'sentando' | 'parado' | 'andando' | 'arrumando'
  | 'reagindo' | 'discutindo' | 'perseguindo' | 'preparando' | 'golpeando'
  | 'buscando' | 'pegando' | 'mirando' | 'virando-mesa' | 'agarrando' | 'defendendo'
  | 'rondando' | 'esquivando' | 'brandindo' | 'saltando'
  | 'fugindo' | 'ofegante' | 'assistindo' | 'apaziguando' | 'segurado'
  | 'carregado' | 'voando'
  /** Num carro, inclusive com a porta aberta. */
  | 'embarcado'
  | 'cambaleando' | 'abaixado' | 'caido' | 'desmaiado' | 'acordando' | 'comemorando' | 'morto';

export type Gesto = 'beber' | 'falar' | 'rir' | 'vibrar' | 'tacada' | 'servir' | 'limpar' | 'nada';

/** Os seis primeiros são do bar. Morador circula pelo bairro; atendente trabalha num dos comércios. */
export type Papel = 'cliente' | 'balcao' | 'sinuca' | 'garcom' | 'dono' | 'ambulante' | 'morador' | 'atendente' | 'bombeiro';

export interface Ofensa { culpado: number; causa: Causa; g: number }

export interface Pessoa {
  id: number;
  nome: string;
  temperamento: Temperamento;
  papel: Papel;
  /** Salão de origem. Negativo para quem não é do boteco: -1 circula, -2 em diante são as equipes dos comércios. */
  salao: number;
  /** Onde está agora, para lotação e medições. */
  regiao: number;
  /** Parada da rotina que está ocupando ou para onde vai, ou -1. */
  parada: number;
  // atributos, 0 a 1
  pavio: number; coragem: number; forca: number; agilidade: number; mira: number; curiosidade: number;
  // corpo
  x: number; z: number; px: number; pz: number;
  /** Altura absoluta dos pés. Nos mapas planos só sai de 0 quem é carregado ou arremessado. */
  y: number; py: number; vy: number;
  vx: number; vz: number;           // passo voluntário
  kx: number; kz: number;           // empurrão recebido
  dir: number; dirAlvo: number; pdir: number;
  raio: number;
  /** Direção do último impacto, para o corpo cair para o lado certo. */
  queda: number;
  /** Quanto já rolou pela escada, em radianos. 0 é parado. */
  rola: number;
  // condição
  estado: Estado; tEstado: number; dur: number;
  vida: number; folego: number; raiva: number;
  /** Vontade de continuar brigando nesta rodada. Só diminui. */
  disposicao: number;
  apagoes: number;
  /** Dano pesado acumulado. Não se recupera na rodada e decide se o próximo apagão é o último. */
  trauma: number;
  /** Dano recebido, por autor. */
  feridas: Map<number, number>;
  // relações
  /** Quem divide a mesa ou o trabalho se defende. */
  grupo: number;
  alvo: number; causa: Causa;
  rancor: Map<number, number>;
  ofensa: Ofensa | null;
  empurradoPor: number; tEmpurrao: number;
  // casa e rotina
  mesa: number; cadeira: number; sentadoEm: number;
  gesto: Gesto; tGesto: number;
  tRotina: number; passoRotina: number;
  destX: number; destZ: number; destDir: number;
  aoChegar: 'sentar' | 'esperar' | 'incidente' | 'arrumar' | 'ficar' | 'rodas' | 'carro';
  /** Cadeira de rodas e carrinho. */
  rodas: Vinculo;
  /** Carro em que está ou para onde vai. */
  carona: Carona;
  olhando: number;
  // objeto
  item: number; quer: number;
  /** Só existe no tiroteio experimental. */
  balas: number;
  /** Pessoa que está segurando no alto, e quem está segurando esta. */
  carregando: number; carregadoPor: number;
  /** No ar porque alguém jogou, e não porque caiu das mãos de quem segurava. */
  lancado: boolean;
  acao: Acao;
  // rota
  rota: number[]; iRota: number; tRota: number; rx: number; rz: number;
  tPreso: number; desvio: number;
  /** Quanto tem saído do lugar por passo, em média. Tremer no mesmo canto dá zero. */
  mx: number; mz: number;
  /** Quando cambaleou pela última vez. */
  tCambaleou: number;
  /** Vezes que ficou preso desde que escolheu o destino. */
  emperros: number;
  /** Último lugar de onde conseguiu se afastar andando, e quando. Só nos mapas com relevo. */
  marcoX: number; marcoZ: number; tMarco: number;
  // tempos auxiliares (instante da simulação)
  tAbaixar: number; tDefender: number; tDecisao: number; tPerseguindo: number; tFuga: number; tAcidente: number; tVirar: number; tMotivo: number;
  /** Golpes que ainda faltam na sequência, e quando esquivou, saltou, saiu fora e decidiu o que fazer com um caído pela última vez. */
  combo: number; tEsquiva: number; tSalto: number; tSaiu: number; tCaido: number;
  // contagem
  envolvido: boolean; afetado: boolean; curioso: boolean;
  geracao: number; causadoPor: number;
  /** De 1 a 5, e a experiência que levou até ele. Só derrubar gente dá experiência. Ver porrada/nivel.ts. */
  nivel: number; experiencia: number;
  bagunca: { dano: number; vitimas: Set<number>; feitos: Record<Feito, number> };
}

export type { TipoObjeto };
export interface Objeto {
  id: number; tipo: TipoObjeto;
  x: number; y: number; z: number; px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  rot: number; prot: number;
  /** Giro no ar, em radianos por segundo. */
  giro: number;
  /** 0 = de pé, 1 = tombado. O desenho interpola o giro. */
  tomb: number; ptomb: number; tombDir: number;
  estado: 'pe' | 'caida' | 'mao' | 'voando' | 'quebrada';
  raio: number;
  mesa: number;                      // garrafa sobre a mesa; -1 = balcão ou solta
  ocupante: number; reserva: number;
  autor: number; pretendido: number; ativo: boolean; tVoo: number;
  impactos: number;
  x0: number; z0: number; rot0: number;
}

/** autor é quem derramou, ou -1. */
export interface Poca { x: number; y: number; z: number; r: number; t: number; autor: number; agua?: boolean }

export type TipoEvento =
  | 'gol' | 'incidente' | 'motivo' | 'comprou' | 'discussao' | 'deixa-pra-la'
  | 'golpe' | 'errou' | 'esquivou' | 'pegou' | 'arremesso' | 'impacto' | 'abaixou' | 'aterrissou'
  | 'quebrou' | 'mesa-virou' | 'poca' | 'escorregou' | 'tropecou' | 'trombada' | 'caiu' | 'bateu'
  | 'agarrou' | 'escapuliu' | 'jogou' | 'bloqueou'
  | 'ferido' | 'morreu' | 'desmaiou' | 'acordou' | 'fugiu' | 'escapou' | 'desistiu' | 'cansou'
  | 'trincou' | 'vidro' | 'vazou' | 'explodiu' | 'freou' | 'buzinou' | 'colidiu' | 'capotou' | 'atropelou'
  | 'despencou' | 'rolou' | 'degrau' | 'queda-alta' | 'caiu-no-carro'
  | 'rodas-soltou' | 'rodas-empurrou' | 'rodas-atropelou' | 'rodas-bateu' | 'rodas-tombou'
  | 'incendio' | 'queimou' | 'apagou' | 'sirene' | 'bombeiros' | 'molhou' | 'mangueira-solta'
  | 'embarcou' | 'partiu' | 'desembarcou' | 'cuspido'
  | 'creditou'
  | 'sacou' | 'tiro' | 'tiro-parou' | 'tiro-acertou'
  | 'curioso' | 'largou' | 'apaziguou' | 'soltou' | 'arrumou' | 'entrou' | 'fim';

export interface Evento {
  tipo: TipoEvento; t: number; x: number; /** Altura absoluta. */ y: number; z: number;
  a: number; b: number; c: number;    // autor, atingido, alvo pretendido
  regiao: number;
  /** Quem provocou de verdade e leva o crédito, quando se sabe. Pode não ser quem a vítima culpa. */
  credito?: number;
  causa?: Causa; dano?: CausaDano; obj?: number; forca?: number; objeto?: TipoObjeto;
  /** A explosão foi do carro. */
  carro?: boolean;
  rodado?: TipoRodado;
  /** O que foi creditado, em 'creditou'. */
  feito?: Feito;
  /** Que golpe foi, na briga da versão 6. */
  golpe?: Acao;
  /** Para onde o golpe foi, em radianos. */
  dir?: number;
}

export interface Entrada {
  t: number; quem: number; papel: 'deu' | 'recebeu'; outro: number; causa: Causa;
  /** Quem deu origem ao motivo desta pessoa e a que distância está do primeiro atrito. */
  porCausaDe: number; geracao: number;
  regiao: number;
}

export type Fase = 'rotina' | 'incidente' | 'confusao' | 'calmaria' | 'fim';
