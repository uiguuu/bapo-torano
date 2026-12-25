import type { Ficha } from './elenco.ts';
import type { Mundo } from './mundo.ts';
import { CORPO } from './parametros.ts';
import { novaBagunca } from './regras/bagunca.ts';
import { semRodas } from './rodas/rodado.ts';
import { aPe } from './volante/lugares.ts';
import type { Papel, Pessoa, Temperamento } from './tipos.ts';
import { lim } from './util.ts';

const PERFIL: Record<Temperamento, { pavio: number; coragem: number; curiosidade: number }> = {
  esquentado: { pavio: 0.9, coragem: 0.72, curiosidade: 0.35 },
  valente: { pavio: 0.6, coragem: 0.92, curiosidade: 0.4 },
  medroso: { pavio: 0.25, coragem: 0.14, curiosidade: 0.25 },
  curioso: { pavio: 0.45, coragem: 0.5, curiosidade: 0.95 },
  tranquilo: { pavio: 0.16, coragem: 0.55, curiosidade: 0.12 },
  apaziguador: { pavio: 0.3, coragem: 0.75, curiosidade: 0.3 },
};

/** Onde e como alguém começa a rodada. */
export interface Vaga { papel: Papel; salao: number; mesa: number; cadeira: number; x: number; z: number; dir: number }

/** Monta um morador no começo da rodada. A ordem dos sorteios faz parte da semente: não troque os campos de lugar. */
export function criarPessoa(m: Mundo, id: number, nome: string, f: Ficha, { papel, salao, mesa, cadeira, x, z, dir }: Vaga): Pessoa {
  const r = m.rng, aj = m.ajustes, b = PERFIL[f.temperamento];
  // O humor do dia muda um pouco cada pessoa de uma rodada pra outra.
  const humor = () => r.sino() * 0.16;
  return {
    id, nome, temperamento: f.temperamento, papel, salao, regiao: Math.max(0, salao), parada: -1,
    pavio: lim((b.pavio + humor()) * aj.agressividade, 0.03, 1),
    coragem: lim((b.coragem + humor()) * aj.coragem, 0.03, 1),
    curiosidade: lim(b.curiosidade + humor(), 0, 1),
    forca: lim(f.forca + r.sino() * 0.1, 0.15, 1),
    agilidade: lim(f.agilidade + r.sino() * 0.15, 0.1, 1),
    mira: r.entre(0.25, 0.9),
    x, z, px: x, pz: z, y: m.chao(x, z), py: m.chao(x, z),
    vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, dir, dirAlvo: dir, pdir: dir, raio: CORPO.raio, queda: 0, rola: 0,
    estado: papel === 'cliente' ? 'sentado' : 'parado', tEstado: 0, dur: 0,
    vida: 100, folego: 100, raiva: 0, disposicao: lim((0.55 + b.pavio * 0.45 + r.sino() * 0.15) * aj.agressividade, 0.15, 1.6),
    apagoes: 0, trauma: 0, feridas: new Map(),
    grupo: mesa >= 0 ? mesa : papel === 'dono' || papel === 'garcom' ? -1_000_000 - salao : -1 - id,
    alvo: -1, causa: 'golpe', rancor: new Map(), ofensa: null, empurradoPor: -1, tEmpurrao: -9,
    mesa, cadeira, sentadoEm: cadeira,
    gesto: 'nada', tGesto: 0, tRotina: r.entre(0.3, 6), passoRotina: 0, destX: x, destZ: z, destDir: dir,
    aoChegar: 'ficar', rodas: semRodas(), carona: aPe(), olhando: -1,
    item: -1, quer: -1, balas: 0, carregando: -1, carregadoPor: -1, lancado: false, acao: 'soco',
    rota: [], iRota: 0, tRota: 0, rx: 1e9, rz: 1e9, tPreso: 0, desvio: 0, mx: 0, mz: 0, emperros: 0,
    marcoX: 1e9, marcoZ: 1e9, tMarco: 0, tCambaleou: -9,
    tAbaixar: -1, tDefender: -1, tDecisao: -9, tPerseguindo: 0, tFuga: 0, tAcidente: -9, tVirar: -9, tMotivo: -99,
    combo: 0, tEsquiva: -9, tSalto: -9, tSaiu: -99, tCaido: -9,
    envolvido: false, afetado: false, curioso: false, geracao: 0, causadoPor: -1,
    nivel: 1, experiencia: 0, bagunca: novaBagunca(),
  };
}
