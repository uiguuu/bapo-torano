#!/bin/sh
# Prova rápida de um lote: tipos, geração e testes, só com as falhas na tela.
npx tsc --noEmit & node gerar.ts | grep -E "${1:-.}"; MOSTRA=2000 node --test testes/*.test.ts 2>&1 | sed -n '/^ℹ tests/,$p' | grep -vE "^\s+at |^test at|generated|actual|expected|operator|diff|code:|!== 0|^\s*[{}]?$|ℹ (suites|cancel|skip|todo|dura)" | cut -c1-200 | awk '{k=$0; gsub(/-[0-9]+ #/," #",k); sub(/ perto de.*/,"",k); sub(/ em -?[0-9.]+/,"",k); if(!v[k]++) print}' | head -70
wait
