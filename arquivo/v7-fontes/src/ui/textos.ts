import { pontosDeDano } from '../sim/regras/bagunca.ts';
import type { Causa, CausaDano, Entrada, Feito, Morte, Pessoa } from '../sim/tipos.ts';
import { plural } from './dom.ts';

export type Pedaco = string | { quem: number };
/** Transforma "{a} derrubou {b}" em pedaços, para a interface destacar os nomes. */
export function frase(modelo: string, ids: Record<string, number>): Pedaco[] {
  return modelo.split(/(\{[abc]\})/).filter(Boolean).map((p) => (/^\{[abc]\}$/.test(p) ? { quem: ids[p[1]] } : p));
}

export const INICIO: Partial<Record<Causa, string>> = {
  esbarrao: '{a} partiu pra cima de {b}', // só nas demonstrações provocadas
  cerveja: '{a} derramou cerveja em {b}',
  sinuca: '{b} jura que {a} roubou na sinuca',
  futebol: '{a} comemorou o gol na cara de {b}',
  'puxou-cadeira': '{a} puxou a cadeira de {b}',
  conta: '{b} não gostou da conta que {a} trouxe',
};
/** {a} comprou a briga com {b}. */
export const COMPROU: Partial<Record<Causa, string>> = {
  mesa: '{a} perdeu a mesa e quer falar com {b}',
  amigo: '{a} foi defender a turma da mesa contra {b}',
  esbarrao: '{a} levou um encontrão e foi cobrar {b}',
  cadeira: '{a} levou uma cadeirada e quer pegar {b}',
  garrafa: '{a} levou uma garrafada e quer pegar {b}',
  golpe: '{a} vai revidar em {b}',
  empurrao: '{a} vai revidar em {b}',
  arremessado: '{a} foi parar longe e quer pegar {b}',
  tiro: '{a} levou um pipoco e quer pegar {b}',
  batida: '{a} desceu do carro batido e foi cobrar {b}',
  separou: '{a} se irritou com quem separou: {b}',
  rixa: '{a} aproveitou para acertar as contas com {b}',
  prejuizo: '{a} vai cobrar o prejuízo de {b}',
};
const MOTIVO: Record<Causa, string> = {
  cerveja: 'levou um banho de cerveja', sinuca: 'se sentiu passado pra trás na sinuca', futebol: 'não gostou da comemoração do gol', 'puxou-cadeira': 'teve a cadeira puxada', conta: 'não gostou da conta',
  golpe: 'levou um golpe', empurrao: 'levou um empurrão', cadeira: 'levou uma cadeirada', garrafa: 'levou uma garrafada', mesa: 'perdeu a mesa', arremessado: 'foi arremessado longe',
  esbarrao: 'levou um encontrão', amigo: 'defendeu alguém da mesa', separou: 'não gostou de ser separado da briga', rixa: 'tinha uma rixa antiga', vidro: 'atravessou o vidro', explosao: 'foi pego pela explosão', atropelado: 'foi atropelado', rodas: 'levou uma rodada em cheio', tiro: 'levou um pipoco', batida: 'estava no carro que bateu', prejuizo: 'cobrou o prejuízo',
};
export function entrada(e: Entrada, ps: Pessoa[]): string {
  const q = ps[e.quem].nome, o = ps[e.outro].nome;
  if (e.papel === 'recebeu' && e.causa === 'arremessado') return `${q} voou pelas mãos de ${o}`;
  if (e.papel === 'recebeu') return `${q} levou ${{ golpe: 'um golpe', empurrao: 'um empurrão', cadeira: 'uma cadeirada', garrafa: 'uma garrafada', mesa: 'uma mesa em cima, virada', vidro: 'um empurrão contra o vidro', explosao: 'uma explosão causada', atropelado: 'um carro por cima, por causa', rodas: 'uma rodada em cheio', tiro: 'um pipoco', batida: 'uma batida de carro por causa' }[e.causa as string] ?? 'um golpe'} ${e.causa === 'mesa' || e.causa === 'explosao' ? 'por' : 'de'} ${o}`;
  if (e.porCausaDe < 0) return `${q} atacou ${o} e causou a confusão`;
  return `${q} atacou ${o}: ${MOTIVO[e.causa]}${e.porCausaDe !== e.outro ? ` (por ${ps[e.porCausaDe].nome})` : ''}`;
}

export const juntar = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

const FEITOS: Record<Feito, [um: string, mais: string]> = {
  eliminacao: ['eliminação', 'eliminações'], nocaute: ['nocaute', 'nocautes'], mesa: ['mesa virada', 'mesas viradas'], jogado: ['pessoa jogada', 'pessoas jogadas'],
  objeto: ['arremesso certeiro', 'arremessos certeiros'], cadeia: ['queda em cadeia', 'quedas em cadeia'], armadilha: ['tombo em armadilha', 'tombos em armadilha'], queda: ['derrubada', 'derrubadas'], garrafa: ['garrafa quebrada', 'garrafas quebradas'], vidro: ['vidraça quebrada', 'vidraças quebradas'],
};
/** De onde vieram os pontos, em poucas palavras. Vazio para quem não fez nada. */
export function comoPontuou(p: Pessoa): string {
  const f = (Object.keys(FEITOS) as Feito[]).filter((k) => p.bagunca.feitos[k] > 0).map((k) => plural(p.bagunca.feitos[k], ...FEITOS[k])), d = pontosDeDano(p);
  if (d) f.push(`${d} de dano`);
  return f.join(' · ');
}

const MORTE: Record<CausaDano, [comAutor: string, semAutor: string]> = {
  golpe: ['Soco de', 'Soco'], empurrao: ['Empurrão de', 'Empurrão'], cadeira: ['Cadeirada de', 'Cadeirada'], garrafa: ['Garrafada de', 'Garrafada'], mesa: ['Mesa virada por', 'Mesa virada'],
  arremessado: ['Jogado no chão por', 'Queda do alto'], esbarrao: ['Tranco de', 'Tranco'], parede: ['Foi parar na parede por causa de', 'Bateu na parede sozinho'],
  tropeco: ['Tropeçou na cadeira largada por', 'Tropeçou e caiu mal'], escorregao: ['Escorregou na bebida derramada por', 'Escorregou e caiu mal'], vidro: ['Atravessou o vidro por causa de', 'Atravessou o vidro'], explosao: ['Explosão causada por', 'Explosão'], atropelado: ['Atropelado por causa de', 'Atropelado'], escada: ['Rolou a escada por causa de', 'Rolou a escada'], rodas: ['Atropelado por rodas soltas por', 'Atropelado por rodas soltas'], fogo: ['Queimado no incêndio causado por', 'Queimado no incêndio'], tiro: ['Pipoco de', 'Pipoco'], batida: ['Batida de carro por causa de', 'Batida de carro'],
};
/** Causa e responsável. Num acidente, diz quem já tinha machucado a pessoa, sem dar o crédito a ele. */
export function comoMorreu(x: Morte, ps: Pessoa[]): string {
  if (x.autor >= 0) return `${MORTE[x.causa][0]} ${ps[x.autor].nome}`;
  return MORTE[x.causa][1] + (x.quemMaisFeriu >= 0 ? `. Já vinha machucado por ${ps[x.quemMaisFeriu].nome}` : '');
}

export const TEMPERAMENTO = { esquentado: 'Pavio curto', valente: 'Não foge de briga', medroso: 'Prefere correr', curioso: 'Quer ver tudo de perto', tranquilo: 'Quase nada abala', apaziguador: 'Turma do deixa disso' } as const;

export function agora(p: Pessoa, ps: Pessoa[]): string {
  const alvo = p.alvo >= 0 ? ps[p.alvo].nome : '', de = p.olhando >= 0 ? ps[p.olhando].nome : '';
  switch (p.estado) {
    case 'sentado': case 'sentando': return de ? `Na mesa, de olho em ${de}` : p.gesto === 'beber' ? 'Tomando uma' : p.gesto === 'falar' ? 'Jogando conversa fora' : 'Curtindo a mesa';
    case 'parado': return de ? `De olho em ${de}` : { cliente: 'Dando um tempo', balcao: 'No balcão', sinuca: 'Jogando sinuca', garcom: 'Atendendo as mesas', dono: 'Cuidando do balcão', ambulante: 'Vendendo amendoim', morador: 'Dando uma volta', atendente: 'Trabalhando', bombeiro: 'De plantão com a mangueira' }[p.papel];
    case 'andando': return p.aoChegar === 'carro' ? 'Indo pegar um carro' : p.papel === 'bombeiro' ? 'Correndo com a mangueira' : p.aoChegar === 'sentar' ? 'Voltando pra uma cadeira' : p.aoChegar === 'arrumar' ? 'Indo arrumar a bagunça' : p.rodas.em >= 0 ? 'Circulando na cadeira de rodas' : p.rodas.empurra >= 0 ? (p.rodas.cuida >= 0 ? 'Empurrando a cadeira de um amigo' : 'Empurrando um carrinho') : 'Circulando';
    case 'arrumando': return 'Arrumando a bagunça';
    case 'reagindo': return p.ofensa ? `Encarando ${ps[p.ofensa.culpado].nome}: ${MOTIVO[p.ofensa.causa]}` : 'Sem acreditar no que viu';
    case 'discutindo': return `Batendo boca com ${alvo}`;
    case 'perseguindo': case 'preparando': case 'golpeando': return `Atrás de ${alvo}: ${MOTIVO[p.causa]}`;
    case 'buscando': case 'pegando': return `Procurando o que jogar em ${alvo}`;
    case 'mirando': return `Mirando em ${alvo}`;
    case 'agarrando': return p.carregando >= 0 ? `Com ${ps[p.carregando].nome} acima da cabeça` : `Tentando agarrar ${alvo}`;
    case 'defendendo': return 'Se protegendo com uma cadeira';
    case 'carregado': return p.carregadoPor >= 0 ? `Nas mãos de ${ps[p.carregadoPor].nome}` : 'Nas mãos de alguém';
    case 'voando': return 'Voando';
    case 'embarcado': return { fora: '', entrando: 'Entrando no carro', saindo: 'Descendo do carro', dentro: p.carona.lugar === 0 ? 'Ao volante' : 'De carona no carro' }[p.carona.fase];
    case 'virando-mesa': return 'Virando a mesa';
    case 'rondando': return `Rodeando ${alvo}`;
    case 'esquivando': return `Desviando de ${alvo}`;
    case 'brandindo': return `Correndo atrás de ${alvo} com uma cadeira`;
    case 'saltando': return `Voando de pé em ${alvo}`;
    case 'fugindo': return p.carona.quer >= 0 ? 'Fugindo para um carro' : de ? `Fugindo de ${de}` : 'Fugindo';
    case 'ofegante': return 'Recuperando o fôlego';
    case 'assistindo': return 'Só olhando a confusão';
    case 'apaziguando': return `Tentando segurar ${de}`;
    case 'segurado': return 'Preso no abraço do deixa disso';
    case 'cambaleando': return 'Cambaleando com o impacto';
    case 'abaixado': return 'Se abaixou a tempo';
    case 'caido': return 'No chão';
    case 'desmaiado': return 'Fora do ar';
    case 'acordando': return 'Voltando a si';
    case 'comemorando': return 'Comemorando';
    case 'morto': return 'Eliminado nesta rodada';
  }
}
