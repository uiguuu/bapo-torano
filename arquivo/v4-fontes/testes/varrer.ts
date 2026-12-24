// Confere as regras rodada por rodada e lista só o que quebrou. Uso: node testes/varrer.ts [de] [ate]
import { conferir } from './regras.ts';
const [de, ate] = process.argv.slice(2).map(Number);
let falhas = 0;
for (let s = de || 1; s <= (ate || 40); s++) try { conferir(s, s); } catch (e) { falhas++; console.log((e as Error).message.split('\n')[0]); }
console.log(`${falhas} falhas`);
