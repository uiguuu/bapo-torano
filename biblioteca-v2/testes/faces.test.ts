import { test } from 'node:test';
import { AVULSOS, MODULOS, semProblemas } from './comum.ts';
import { facesQuePiscam } from './faces.ts';

test('nenhuma face pisca', () => semProblemas([...MODULOS.modulos, ...AVULSOS.modulos].flatMap((m) => facesQuePiscam(m).map((t) => `${m.id}: ${t}`)), 'coplanares'));
