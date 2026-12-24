import { cosseno, sen } from './contas.ts';
import { ELENCO } from './elenco.ts';
import type { Mundo } from './mundo.ts';
import { DIST_CADEIRA, MESAS_POR_SALAO, type Planta, type Salao } from './planta.ts';
import { criarPessoa } from './pessoa.ts';
import type { Objeto, Papel, Pessoa } from './tipos.ts';
import { angulo } from './util.ts';

/** Coloca móveis e moradores no lugar no começo da rodada. */

/** Ordem fixa: mesas, cadeiras e garrafas. A física de móveis conta com ela. */
export function montarMoveis(planta: Planta): Objeto[] {
  const lista: Objeto[] = [];
  const por = (o: Partial<Objeto> & Pick<Objeto, 'tipo' | 'x' | 'z' | 'raio'>) => lista.push({
    id: lista.length, y: 0, px: o.x, py: o.y ?? 0, pz: o.z, vx: 0, vy: 0, vz: 0, rot: 0, prot: o.rot ?? 0,
    tomb: 0, ptomb: 0, tombDir: 0, giro: 0, estado: 'pe', mesa: -1, ocupante: -1, reserva: -1, autor: -1, pretendido: -1,
    ativo: false, tVoo: 0, impactos: 0, x0: o.x, z0: o.z, rot0: o.rot ?? 0, ...o,
  });
  const { mesas } = planta;
  const piso = (x: number, z: number) => planta.relevo?.altura(x, z) ?? 0;
  mesas.forEach((m, i) => por({ tipo: 'mesa', x: m.x, y: piso(m.x, m.z), z: m.z, raio: 0.5, mesa: i }));
  mesas.forEach((m, i) => {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      por({ tipo: 'cadeira', y: piso(m.x, m.z), x: m.x + sen(a) * DIST_CADEIRA, z: m.z + cosseno(a) * DIST_CADEIRA, rot: a + Math.PI, raio: 0.24, mesa: i });
    }
  });
  mesas.forEach((m, i) => {
    for (let k = 0; k < (m.garrafas ?? 2 + (i % 2)); k++) {
      const a = k * 2.4 + i;
      por({ tipo: 'garrafa', x: m.x + sen(a) * 0.2, z: m.z + cosseno(a) * 0.2, y: piso(m.x, m.z) + 0.75, raio: 0.09, mesa: i });
    }
  });
  for (const g of planta.garrafas) por({ tipo: 'garrafa', x: g.x, z: g.z, y: piso(g.x, g.z) + 1.05, raio: 0.09, mesa: -1 });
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

export function povoar(m: Mundo, s: Salao, salao: number, n: number, lista: Pessoa[]): void {
  const r = m.rng, base = lista.length, fichas = ELENCO.slice(0, n);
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
    const id = base + i;
    let x = 0, z = 0, dir = 0;
    if (v.papel === 'cliente') ({ x, z, rot: dir } = m.objetos[v.cadeira]);
    else if (v.papel === 'sinuca') { ({ x, z } = s.sinuca[nSinuca++]); dir = angulo(s.mesaSinuca.x - x, s.mesaSinuca.z - z); }
    else if (v.papel === 'balcao') { ({ x, z } = s.balcao[[1, 4, 2][nBalcao++ % 3]]); dir = Math.PI; }
    else if (v.papel === 'dono') ({ x, z } = s.dono[1]);
    else if (v.papel === 'garcom') { ({ x, z } = s.balcao[5]); dir = Math.PI; }
    else { ({ x, z } = s.passeio[1]); dir = -1.2; }
    lista.push(criarPessoa(m, id, salao ? `${f.nome} ${salao + 1}` : f.nome, f, { ...v, salao, x, z, dir }));
    if (v.cadeira >= 0) m.objetos[v.cadeira].ocupante = id;
  });
}
