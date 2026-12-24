// Linha do tempo de uma rodada. Uso: node testes/apoio/linha.ts <semente> <perfil> [tipos separados por vírgula] [rotas novas: novas]
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { DT } from '../../src/sim/parametros.ts';
import { doPerfil, type Perfil } from '../../src/sim/perfis.ts';
const [s = '8', perfil = 'rapido', tipos = 'incidente,golpe,vidro,vazou,explodiu,morreu,fim', rotas] = process.argv.slice(2), quer = new Set(tipos.split(','));
const m = criarMundo({ ...rodadaPadrao('quarteirao', +s), ajustes: doPerfil(perfil as Perfil['id']), rotas: rotas === 'novas' ? 'novas' : 'natural' });
for (let i = 0; i < 700 / DT && m.fase !== 'fim'; i++) { m.passo(); for (const e of m.drenar()) if (quer.has(e.tipo)) console.log(e.t.toFixed(2), e.tipo, `a${e.a} b${e.b}`, `(${e.x.toFixed(1)}, ${e.z.toFixed(1)})`, `r${e.regiao}`, e.causa ?? e.dano ?? ''); }
console.log('envolvidos', m.registro.length, 'mortos', m.mortes.length, 'vidros', m.contagem.vidros, 'explosões', m.contagem.explosoes);
