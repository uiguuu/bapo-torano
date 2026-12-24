import { ELENCO, type Ficha } from '../elenco.ts';
import type { Temperamento } from '../tipos.ts';

/** Os moradores da vila, fora o elenco do bar. Nome e sobrenome se combinam sempre do mesmo jeito, então cada um é a mesma pessoa em toda rodada. */
const NOMES = ('Adelaide, Ademir, Adriana, Adriano, Aílton, Alcides, Alessandra, Alice, Almir, Amanda, Ana, André, Anderson, Ângela, Antônia, Antônio, Aparecida, Arnaldo, Aurora, Beatriz, Benedito, Bernadete, Breno, Bruno, Caio, Camila, Carla, Carlos, Cássia, Célio, Cida, Cláudia, Cláudio, Cleide, Cléber, Conceição, Cristiano, Cristina, Dagmar, Damião, Daniel, Danilo, Débora, Denise, Diego, Diogo, Dirceu, Donizete, Dorival, Edivaldo, Edna, Eduarda, Eduardo, Elaine, Eliana, Elias, Elvira, Emerson, Estela, Eugênia, Evandro, Everaldo, Fabiana, Fábio, Fausto, Felipe, Fernanda, Fernando, Flávia, Francisca, Francisco, Frederico, Gabriela, Genival, Geraldo, Getúlio, Gislaine, Glória, Gustavo, Haroldo, Helena, Heloísa, Hugo, Iracema, Irene, Isabel, Itamar, Ivete, Ivone, Jaime, Jandira, Janete, Jefferson, João, Joaquim, Joel, Jorge, José, Josefa, Josué, Juliana, Jurema, Karina, Kátia, Kleber, Laerte, Leandro, Leila, Leonardo, Lidiane, Lourdes, Lourival, Luan, Lúcia, Luciana, Luís, Luzia, Magali, Maicon, Manoel, Marcelo, Márcia, Marcos, Margarida, Maria, Marlene, Marlon, Matilde, Mercedes, Milton, Mônica, Natália, Neide, Nelson, Neusa, Nilton, Noêmia, Odair, Olga, Osmar, Osvaldo, Patrícia, Paula, Paulo, Pedro, Priscila, Rafael, Rafaela, Ramiro, Raquel, Regina, Reinaldo, Renata, Ricardo, Rita, Roberta, Roberto, Rogério, Ronaldo, Rosa, Rosângela, Rubens, Salete, Sandra, Sebastião, Selma, Sérgio, Severino, Silvana, Simone, Solange, Sônia, Tânia, Tatiana, Telma, Teresa, Tiago, Valdete, Valdir, Valéria, Valmir, Vanessa, Vera, Vicente, Wagner, Waldemar, Wellington, Wesley, Zenaide, Zilda, Zuleica').split(', ');
const SOBRENOMES = ('Silva, Santos, Oliveira, Souza, Lima, Pereira, Ferreira, Costa, Rodrigues, Almeida, Nascimento, Alves, Carvalho, Araújo, Ribeiro, Gomes, Martins, Rocha, Barbosa, Dias, Moreira, Cardoso, Teixeira, Correia, Mendes, Nunes, Moura, Freitas, Vieira, Batista, Campos, Monteiro, Duarte, Fonseca, Pinheiro, Machado, Ramos, Cavalcanti, Tavares, Farias, Medeiros, Peixoto, Queiroz, Brito, Siqueira, Bezerra, Guimarães').split(', ');
/** Em cada cem, quantos de cada jeito: a mesma mistura dos vizinhos da Ladeira. */
const MISTURA: [Temperamento, number][] = [['esquentado', 26], ['tranquilo', 24], ['valente', 13], ['curioso', 13], ['medroso', 13], ['apaziguador', 11]];

function montar(quantos: number): Ficha[] {
  const usados = new Set(ELENCO.map((f) => f.nome)), saldo = MISTURA.map(() => 0), saida: Ficha[] = [];
  for (let i = 0; saida.length < quantos; i++) {
    const nome = `${NOMES[(i * 61) % NOMES.length]} ${SOBRENOMES[(i * 17 + Math.floor(i / NOMES.length) * 5) % SOBRENOMES.length]}`; if (usados.has(nome)) continue;
    MISTURA.forEach(([, n], k) => { saldo[k] += n; }); const k = saldo.indexOf(Math.max(...saldo)); saldo[k] -= 100;
    usados.add(nome); saida.push({ nome, temperamento: MISTURA[k][0], forca: 0.34 + ((i * 37) % 47) / 100, agilidade: 0.55 + ((i * 53) % 43) / 100 });
  }
  return saida;
}
/** Todo mundo que pode morar na vila, fora o elenco do bar. */
export const FICHAS_DA_VILA: readonly Ficha[] = montar(1000 - ELENCO.length);
