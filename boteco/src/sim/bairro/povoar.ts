import { ELENCO } from '../elenco.ts';
import { povoar } from '../montagem.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { criarPessoa, type Vaga } from '../pessoa.ts';
import type { Pessoa } from '../tipos.ts';
import type { Bairro } from './tipos.ts';
import { VIZINHOS } from './vizinhos.ts';

export const MINIMO = 40, MAXIMO = ELENCO.length + VIZINHOS.length;
/** Frequentadores do bar e pessoas que vão e vêm ao mesmo tempo. */
const PASSANDO = 0.18;

/** O bar recebe o elenco de sempre. Os vizinhos se dividem entre balcões, mesas, paradas e gente no meio do caminho. */
export function povoarBairro(m: Mundo, b: Bairro, habitantes: number): Pessoa[] {
  const moradores = b.moradores ?? VIZINHOS, maximo = ELENCO.length + moradores.length;
  if (habitantes < MINIMO || habitantes > maximo) throw new Error(`O bairro recebe de ${MINIMO} a ${maximo} moradores, foram pedidos ${habitantes}`);
  const lista: Pessoa[] = [], r = m.rng;
  povoar(m, m.planta.saloes[0], 0, ELENCO.length, lista);
  const fichas = r.embaralhar([...moradores]).slice(0, habitantes - ELENCO.length);
  const entra = (v: Partial<Vaga> & Pick<Vaga, 'x' | 'z' | 'dir'>, parada = -1): Pessoa => {
    const f = fichas[lista.length - ELENCO.length], p = criarPessoa(m, lista.length, f.nome, f, { papel: 'morador', salao: -1, mesa: -1, cadeira: -1, ...v });
    p.regiao = b.regiaoEm(p.x, p.z); p.parada = parada; lista.push(p);
    return p;
  };
  const cabe = () => lista.length < habitantes;

  b.equipes.forEach((e, i) => {
    for (let k = 0; k < e.quantos && cabe(); k++) {
      const q = e.postos[k]; entra({ ...q, papel: 'atendente', salao: -2 - i }).grupo = -2_000_000 - i;
    }
  });
  sentarNasMesas(m, entra, cabe);

  const vagas = r.embaralhar(b.paradas.map((_, i) => i)), andando = Math.round((habitantes - lista.length) * PASSANDO);
  while (lista.length < habitantes - andando && vagas.length) { const i = vagas.pop()!, q = b.paradas[i]; entra(q, i); }
  // Quem sobra começa na calçada, a caminho de algum lugar.
  while (cabe()) {
    const a = r.um(b.calcadas), x = r.entre(a.x0, a.x1), z = r.entre(a.z0, a.z1), dir = r.sinal() * Math.PI / 2;
    if (livre(m, lista, x, z)) entra({ x, z, dir }).tRotina = r.entre(0, 1.5);
  }
  juntarAmigos(m, b, lista);
  return lista;
}

/** Cabe um corpo aqui, sem árvore, mesa ou outra pessoa? */
function livre(m: Mundo, lista: Pessoa[], x: number, z: number): boolean {
  const F = 0.4;
  return !m.planta.fixosPerto(x, z).some((f) => x > f.x0 - F && x < f.x1 + F && z > f.z0 - F && z < f.z1 + F)
    && !m.objetos.some((o) => FICHAS[o.tipo].movel && Math.abs(o.x - x) < o.raio + F && Math.abs(o.z - z) < o.raio + F)
      && !lista.some((p) => Math.abs(p.x - x) < 0.6 && Math.abs(p.z - z) < 0.6);
}

function sentarNasMesas(m: Mundo, entra: (v: Pick<Vaga, 'x' | 'z' | 'dir'> & Partial<Vaga>) => Pessoa, cabe: () => boolean): void {
  for (let mesa = m.planta.saloes[0].mesas.length; mesa < m.planta.mesas.length; mesa++) {
    const cadeiras = m.rng.embaralhar(m.objetos.filter((o) => FICHAS[o.tipo].assento && o.mesa === mesa)).slice(0, m.planta.mesas[mesa].lugares);
    for (const c of cadeiras) {
      if (!cabe()) return;
      const p = entra({ x: c.x, z: c.z, dir: c.rot, mesa, cadeira: c.id });
      p.estado = 'sentado'; c.ocupante = p.id;
    }
  }
}

/** Quem começa de papo na mesma rodinha se conhece e se defende. */
function juntarAmigos(m: Mundo, b: Bairro, lista: Pessoa[]): void {
  for (const p of lista) {
    if (p.parada < 0) continue;
    const q = b.paradas[p.parada],
      amigo = lista.find(
        (o) => o.id < p.id
          && o.parada >= 0 && b.paradas[o.parada].regiao === q.regiao && Math.abs(o.x - p.x) < 1.3
          && Math.abs(o.z - p.z) < 1.3 && m.planta.enxerga(o.x, o.z, p.x, p.z)
          && q.gestos === b.paradas[o.parada].gestos && q.gestos.includes('rir')
      );
    if (amigo) p.grupo = amigo.grupo;
  }
}
