/** Rodadas da ladeira em que uma cena conhecida acontece, para as capturas e a conferência de códigos. Gerado por testes/escolher.ts. */
export interface Escolhida { titulo: string; repare: string; codigo: string }
export const ESCOLHIDAS: readonly Escolhida[] = [
  { titulo: 'Briga lotada', repare: 'Entre 0:24 e 0:28, dez a doze pessoas brigam juntas no bar, e a câmera fica quieta.',
    codigo: 'BAPO-7.0#mapa=ladeira&rodada=17&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&t=22&conf=feafaa09' },
  { titulo: 'Dois amigos pegam um carro', repare: 'Em 0:13 duas pessoas da mesma turma entram, uma de cada lado, e saem dirigindo em 0:14.',
    codigo: 'BAPO-7.0#mapa=ladeira&rodada=2&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&t=10&conf=c7212a95' },
  { titulo: 'Dos botijões ao carro', repare: 'Em 1:14 três botijões explodem quase juntos, e o carro ao lado vai logo atrás.',
    codigo: 'BAPO-7.0#mapa=ladeira&rodada=136&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&t=71&conf=a4aebf64' },
  { titulo: 'Fugiu de carro', repare: 'Em 0:39 alguém larga a briga e corre para um carro vazio. Quem vinha atrás fica para trás, e outra pessoa ainda pula de carona.',
    codigo: 'BAPO-7.0#mapa=ladeira&rodada=7&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&t=38&conf=cf9ec6f7' },
  { titulo: 'Capotou, e quem dirigia voou', repare: 'Em 0:23 o carro desvia de um pedestre, acerta a lixeira e capota. Quem dirigia é jogado para fora e quem estava de carona vai rolando junto.',
    codigo: 'BAPO-7.0#mapa=ladeira&rodada=116&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&t=20&conf=e4e7f835' },
];
