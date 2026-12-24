// Prepara a biblioteca v1 para ir dentro do HTML: mesmos módulos e mesmas medidas, sem os campos que nem o editor nem o gerador leem.
import { readFileSync, writeFileSync } from 'node:fs';
const aqui = (p) => new URL(p, import.meta.url);
const b = JSON.parse(readFileSync(aqui('../dados/Modulos-v1.json'), 'utf8'));
const so = (o, campos) => Object.fromEntries(campos.filter((c) => c in o).map((c) => [c, o[c]]));
const modulos = b.modulos.map((m) => ({
  ...so(m, ['id', 'nome', 'categoria', 'largura', 'profundidade']),
  pecas: m.pecas.map((p) => so(p, ['tipo', 'x', 'y', 'z', 'largura', 'altura', 'profundidade', 'cor', 'solido'])),
  portas: m.portas.map((p) => so(p, ['x', 'z', 'largura', 'tipo'])),
  pontos: m.pontos.map((p) => so(p, ['x', 'z', 'uso'])),
}));
const texto = JSON.stringify({ formato: b.formato, modulos });
writeFileSync(aqui('../dados/embutida.json'), texto);
console.log(`dados/embutida.json: ${modulos.length} módulos, ${Math.round(texto.length / 1024)} KB`);
