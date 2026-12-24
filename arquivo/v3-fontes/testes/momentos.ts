// Lista instantes de um tipo de evento, para escolher o que fotografar.
import { Mundo } from '../src/sim/mundo.ts';
const [tipo, de, ate] = process.argv.slice(2);
for (let s = Number(de); s <= Number(ate); s++) {
  const m = new Mundo(s); let o = '';
  while (m.fase !== 'fim' && m.t < 200) { m.passo(); for (const e of m.drenar()) if (e.tipo === tipo) o += ` ${e.t.toFixed(1)}(${e.x.toFixed(0)},${e.z.toFixed(0)},${e.objeto ?? ''}${e.c >= 0 && e.c !== e.b ? ',3º' : ''})`; }
  console.log(s, 'fim', m.t.toFixed(0), o);
}
