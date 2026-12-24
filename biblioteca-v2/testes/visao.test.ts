import { test } from 'node:test';
import { MODULOS, semProblemas } from './comum.ts';
import { visto } from './visao.ts';

test('interiores abertos: a câmera do jogo vê o rosto de quem está dentro', () => semProblemas(MODULOS.modulos.flatMap((m) => [0.9, 0.9, 0.65, 0.8].flatMap((min, q) => { const v = visto(m, q, { vidroOpaco: true }); return v < min ? [`${m.id} girado ${q * 90}°: ${(v * 100).toFixed(0)}% à vista, mínimo ${min * 100}%`] : []; })), 'visão'));
