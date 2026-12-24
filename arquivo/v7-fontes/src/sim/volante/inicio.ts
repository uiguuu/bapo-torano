import type { Mundo } from '../mundo.ts';
import type { Pessoa } from '../tipos.ts';
import { viaDe } from '../ambiente/faixa.ts';
import { VAGAS } from './lugares.ts';

/** Como a rua amanhece: três moradores já ao volante, um deles acompanhado, e os outros carros parados nas vagas, vazios. */
const RODANDO = [-16, -1, 13] as const;

export function ocuparCarros(m: Mundo): void {
  const r = m.rng, { pista, velocidade } = viaDe(m), vagas = r.embaralhar(VAGAS.x.map((_, i) => i));
  const serve = (p: Pessoa) => p.papel === 'morador' && p.sentadoEm < 0 && p.rodas.dona < 0 && p.rodas.cuida < 0 && p.rodas.empurra < 0 && p.rodas.em < 0 && p.estado === 'parado', fila = r.embaralhar(m.pessoas.filter(serve));
  m.carros.forEach((c, i) => {
    const x = RODANDO[i]; if (x === undefined) { const v = vagas.pop(); if (v === undefined) return; const y = m.chao(VAGAS.x[v], VAGAS.z); Object.assign(c, { estado: 'parado', vaga: v, x: VAGAS.x[v], px: VAGAS.x[v], z: VAGAS.z, pz: VAGAS.z, y, py: y }); return; }
    const p = fila.pop(); if (!p) return;
    const y = m.chao(x, pista); Object.assign(c, { estado: 'andando', x, px: x, y, py: y, vx: velocidade * 0.7, voltas: i }); sentar(m, p, i, 0);
    const amigo = i === 1 ? fila.findIndex((q) => q.grupo === p.grupo) : -1, q = i === 1 ? fila.splice(amigo >= 0 ? amigo : fila.length - 1, 1)[0] : undefined; if (q) { q.grupo = p.grupo; sentar(m, q, i, 1); }
  });
}
function sentar(m: Mundo, p: Pessoa, carro: number, lugar: number): void {
  const c = m.carros[carro]; c.lugares[lugar] = p.id; Object.assign(p.carona, { em: carro, lugar, quer: -1, fase: 'dentro' }); p.parada = -1; p.x = p.px = c.x; p.z = p.pz = c.z; p.y = p.py = c.y; m.estado(p, 'embarcado');
}
