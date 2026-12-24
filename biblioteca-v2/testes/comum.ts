import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Arquivo } from '../src/base/tipos.ts';

// Lê os arquivos entregues, não a memória: é o que o editor vai abrir.
const ler = (n: string): Arquivo => JSON.parse(readFileSync(new URL(`../${n}.json`, import.meta.url), 'utf8'));
export const MODULOS = ler('Modulos'), AVULSOS = ler('Elementos');
export const semProblemas = (l: string[], onde: string) => assert.equal(l.length, 0, `${onde}: ${l.length} problema(s)\n  ${l.slice(0, Number(process.env.MOSTRA ?? 12)).join('\n  ')}`);
