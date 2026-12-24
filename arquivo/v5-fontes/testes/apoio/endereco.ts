// Imprime o endereço de uma rodada da ladeira. Uso: node testes/apoio/endereco.ts <semente> [perfil] [demonstracao] [t]
import { escreverEndereco } from '../../src/jogo/endereco.ts';
import { rodadaPadrao } from '../../src/jogo/partida.ts';
import type { Ensaio } from '../../src/sim/ensaio.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
const [s = '1', perfil = 'rapido', ensaio, t = '0'] = process.argv.slice(2);
console.log(escreverEndereco({ ...rodadaPadrao('ladeira', +s), ajustes: doPerfil(perfil as Perfil['id']), ensaio: (ensaio || null) as Ensaio | null }, +t));
