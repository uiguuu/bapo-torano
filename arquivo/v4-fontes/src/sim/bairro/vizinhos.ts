import type { Ficha } from '../elenco.ts';
import type { Temperamento } from '../tipos.ts';

/** Quem mora em volta do boteco. Nomes inventados, todos diferentes entre si e dos frequentadores do bar. */
const NOMES: Record<Temperamento, string> = {
  esquentado: 'Baiano Pimentinha, Cida Panela, Dudu Fumaça, Edilene Faísca, Fefê Trovoada, Gerson Buzina, Helinho Curto, Iara Maçarico, Jonas Estopim, Karina Pólvora, Lucão Freada, Marta Marimbondo, Neide Fervura, Olavo Rojão, Paulão Britadeira, Quitéria Brasa, Raimundo Vulcão, Sheila Tomada, Tadeu Marreta, Ubaldo Espoleta, Valquíria Chispa, Wando Panelada, Xico Ferrugem, Yolanda Tempero, Zoraide Sirene, Beto Escapamento, Creusa Furacão, Dirce Pipoco, Evaldo Bigorna, Geralda Tacho, Ivo Rabugem, Jussara Labareda, Leleco Turbina',
  valente: 'Adão Guindaste, Bruna Cadeado, Caju Muralha, Dona Firmina, Eliseu Trator, Fátima Rochedo, Guto Alicerce, Hilda Bronze, Ismael Tijolo, Joana Escudo, Kátia Âncora, Lourival Porteira, Mirtes Leoa, Nivaldo Poste, Odete Concreto, Pedrão Tora',
  medroso: 'Abel Fininho, Betinho Susto, Clarice Neblina, Dioclécio Pluma, Eunice Sombra, Fabinho Vareta, Graça Suspiro, Horácio Casulo, Inês Pantufa, Jairo Biombo, Laurinha Cortina, Manoel Tatu, Nair Algodão, Osvaldo Gelatina, Patrícia Penumbra, Romeu Caramujo',
  curioso: 'Alzira Binóculo, Bento Fofoca, Carmem Janela, Dito Lupa, Elza Radinho, Flávio Antena, Guiomar Varanda, Humberto Manchete, Ivone Megafone, Jurandir Coruja, Lindalva Notícia, Mauro Periscópio, Nadir Buraquinho, Otacílio Pergunta, Penha Portão, Ronaldo Espia',
  tranquilo: 'Amaro Rede, Benedita Chazinho, Cacau Domingo, Djalma Brisa, Esmeralda Maré, Firmino Varal, Glória Jardim, Heitor Preguiça, Irene Crochê, Jacira Sabiá, Lázaro Sombrinha, Moacir Dominó, Nelson Pamonha, Olga Hortelã, Plínio Sossego, Rosa Quindim, Sebastião Cochilo, Teresinha Fubá, Ulisses Regador, Vicente Pijama, Wilma Tricô, Zélia Camomila, Aparecida Broa, Chico Balanço, Durval Lagoa, Etelvina Melado, Genésio Capim, Ilda Marmita, Joaquim Canoa, Leonor Manjericão',
  apaziguador: 'Anísio Bandeira, Berenice Abraço, Cícero Calmaria, Doralice Ponte, Emílio Conselho, Francisca Trégua, Gilberto Paz, Honório Aperto, Isaura Acordo, João do Meio, Lúcia Pombinha, Marcílio Juízo, Norma Sensata, Orlando Sossega, Pérola Conversa',
};

/** Espalha os temperamentos para cada pedaço da lista ter um pouco de todos. Força e agilidade variam de forma fixa por nome. */
function montar(): Ficha[] {
  const listas = Object.entries(NOMES).map(([t, s]) => ({ temperamento: t as Temperamento, nomes: s.split(', ') })), total = listas.reduce((s, l) => s + l.nomes.length, 0);
  return listas.flatMap(({ temperamento, nomes }) => nomes.map((nome, i) => ({ nome, temperamento, ordem: (i + 0.5) / nomes.length })))
    .sort((a, b) => a.ordem - b.ordem || (a.nome < b.nome ? -1 : 1))
    .map(({ nome, temperamento }, i): Ficha => ({ nome, temperamento, forca: 0.34 + ((i * 37) % 47) / 100, agilidade: 0.55 + ((i * 53) % 43) / 100 }))
    .slice(0, total);
}
export const VIZINHOS: readonly Ficha[] = montar();
