import { cosseno, sen } from './contas.ts';
import { ELENCO } from './elenco.ts';
import type { Mundo } from './mundo.ts';
import { CORPO } from './parametros.ts';
import { DIST_CADEIRA, MESAS_POR_SALAO, type Planta, type Salao } from './planta.ts';
import type { Objeto, Papel, Pessoa, Temperamento } from './tipos.ts';
import { novaBagunca } from './regras/bagunca.ts';
import { angulo, lim } from './util.ts';

/** Coloca móveis e moradores no lugar no começo da rodada. */

const PERFIL: Record<Temperamento, { pavio: number; coragem: number; curiosidade: number }> = {
  esquentado: { pavio: 0.9, coragem: 0.72, curiosidade: 0.35 },
  valente: { pavio: 0.6, coragem: 0.92, curiosidade: 0.4 },
  medroso: { pavio: 0.25, coragem: 0.14, curiosidade: 0.25 },
  curioso: { pavio: 0.45, coragem: 0.5, curiosidade: 0.95 },
  tranquilo: { pavio: 0.16, coragem: 0.55, curiosidade: 0.12 },
  apaziguador: { pavio: 0.3, coragem: 0.75, curiosidade: 0.3 },
};

/** Ordem fixa: mesas, cadeiras e garrafas. A física de móveis conta com ela. */
export function montarMoveis(planta: Planta): Objeto[] {
  const lista: Objeto[] = [];
  const por = (o: Partial<Objeto> & Pick<Objeto, 'tipo' | 'x' | 'z' | 'raio'>) => lista.push({
    id: lista.length, y: 0, px: o.x, py: o.y ?? 0, pz: o.z, vx: 0, vy: 0, vz: 0, rot: 0, prot: o.rot ?? 0,
    tomb: 0, ptomb: 0, tombDir: 0, giro: 0, estado: 'pe', mesa: -1, ocupante: -1, reserva: -1, autor: -1, pretendido: -1,
    ativo: false, tVoo: 0, impactos: 0, x0: o.x, z0: o.z, rot0: o.rot ?? 0, ...o,
  });
  const mesas = planta.saloes.flatMap((s) => s.mesas);
  mesas.forEach((m, i) => por({ tipo: 'mesa', x: m.x, z: m.z, raio: 0.5, mesa: i }));
  mesas.forEach((m, i) => {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      por({ tipo: 'cadeira', x: m.x + sen(a) * DIST_CADEIRA, z: m.z + cosseno(a) * DIST_CADEIRA, rot: a + Math.PI, raio: 0.24, mesa: i });
    }
  });
  mesas.forEach((m, i) => {
    for (let k = 0; k < 2 + (i % 2); k++) {
      const a = k * 2.4 + i;
      por({ tipo: 'garrafa', x: m.x + sen(a) * 0.2, z: m.z + cosseno(a) * 0.2, y: 0.75, raio: 0.09, mesa: i });
    }
  });
  for (const g of planta.saloes.flatMap((s) => s.garrafasBalcao)) por({ tipo: 'garrafa', x: g.x, z: g.z, y: 1.05, raio: 0.09, mesa: -1 });
  return lista;
}

/** Divide os habitantes por igual entre os salões. No boteco, cabe o elenco inteiro. */
export function montarPessoas(m: Mundo, habitantes: number): Pessoa[] {
  const { saloes } = m.planta, lista: Pessoa[] = [];
  saloes.forEach((s, i) => {
    const n = Math.floor(habitantes / saloes.length) + (i < habitantes % saloes.length ? 1 : 0);
    if (n > ELENCO.length) throw new Error(`Cabem ${ELENCO.length} pessoas por salão, foram pedidas ${n}`);
    povoar(m, s, i, n, lista);
  });
  return lista;
}

function povoar(m: Mundo, s: Salao, salao: number, n: number, lista: Pessoa[]): void {
  const r = m.rng, aj = m.ajustes, base = lista.length, fichas = ELENCO.slice(0, n);
  const lugares: { mesa: number; cadeira: number }[] = [];
  s.mesas.forEach((mesa, i) => {
    const id = salao * MESAS_POR_SALAO + i;
    const cadeiras = r.embaralhar(m.objetos.filter((o) => o.tipo === 'cadeira' && o.mesa === id)).slice(0, mesa.lugares);
    for (const c of cadeiras) lugares.push({ mesa: id, cadeira: c.id });
  });
  const clientes = r.embaralhar(fichas.map((_, i) => i).filter((i) => !fichas[i].papel));
  const vaga = new Map<number, { papel: Papel; mesa: number; cadeira: number }>();
  clientes.forEach((id, k) => {
    if (k < lugares.length) vaga.set(id, { papel: 'cliente', ...lugares[k] });
    else vaga.set(id, { papel: k < lugares.length + 2 ? 'sinuca' : 'balcao', mesa: -1, cadeira: -1 });
  });
  let nBalcao = 0, nSinuca = 0;
  fichas.forEach((f, i) => {
    const v = vaga.get(i) ?? { papel: f.papel!, mesa: -1, cadeira: -1 };
    const id = base + i, b = PERFIL[f.temperamento];
    // O humor do dia muda um pouco cada pessoa de uma rodada pra outra.
    const humor = () => r.sino() * 0.16;
    let x = 0, z = 0, dir = 0;
    if (v.papel === 'cliente') ({ x, z, rot: dir } = m.objetos[v.cadeira]);
    else if (v.papel === 'sinuca') { ({ x, z } = s.sinuca[nSinuca++]); dir = angulo(s.mesaSinuca.x - x, s.mesaSinuca.z - z); }
    else if (v.papel === 'balcao') { ({ x, z } = s.balcao[[1, 4, 2][nBalcao++ % 3]]); dir = Math.PI; }
    else if (v.papel === 'dono') ({ x, z } = s.dono[1]);
    else if (v.papel === 'garcom') { ({ x, z } = s.balcao[5]); dir = Math.PI; }
    else { ({ x, z } = s.passeio[1]); dir = -1.2; }
    lista.push({
      id, nome: salao ? `${f.nome} ${salao + 1}` : f.nome, temperamento: f.temperamento, papel: v.papel, salao,
      pavio: lim((b.pavio + humor()) * aj.agressividade, 0.03, 1), coragem: lim((b.coragem + humor()) * aj.coragem, 0.03, 1), curiosidade: lim(b.curiosidade + humor(), 0, 1),
      forca: lim(f.forca + r.sino() * 0.1, 0.15, 1),
      agilidade: lim(f.agilidade + r.sino() * 0.15, 0.1, 1),
      mira: r.entre(0.25, 0.9),
      x, z, px: x, pz: z, y: 0, py: 0, vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, dir, dirAlvo: dir, pdir: dir, raio: CORPO.raio, queda: 0,
      estado: v.papel === 'cliente' ? 'sentado' : 'parado', tEstado: 0, dur: 0,
      vida: 100, folego: 100, raiva: 0, disposicao: lim((0.55 + b.pavio * 0.45 + r.sino() * 0.15) * aj.agressividade, 0.15, 1.6), apagoes: 0, trauma: 0, feridas: new Map(),
      grupo: v.mesa >= 0 ? v.mesa : v.papel === 'dono' || v.papel === 'garcom' ? -1_000_000 - salao : -1 - id,
      alvo: -1, causa: 'golpe', rancor: new Map(), ofensa: null, empurradoPor: -1, tEmpurrao: -9,
      mesa: v.mesa, cadeira: v.cadeira, sentadoEm: v.cadeira,
      gesto: 'nada', tGesto: 0, tRotina: r.entre(0.3, 6), passoRotina: 0, destX: x, destZ: z, destDir: dir, aoChegar: 'ficar', olhando: -1,
      item: -1, quer: -1, carregando: -1, carregadoPor: -1, lancado: false, acao: 'soco', rota: [], iRota: 0, tRota: 0, rx: 1e9, rz: 1e9, tPreso: 0, desvio: 0,
      tAbaixar: -1, tDefender: -1, tDecisao: -9, tPerseguindo: 0, tFuga: 0, tAcidente: -9, tVirar: -9, tMotivo: -99,
      envolvido: false, afetado: false, curioso: false, geracao: 0, causadoPor: -1, bagunca: novaBagunca(),
    });
    if (v.cadeira >= 0) m.objetos[v.cadeira].ocupante = id;
  });
}
