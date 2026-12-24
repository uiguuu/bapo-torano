#!/bin/sh
# Monta o catálogo e fotografa só os lugares pedidos.
npx vite build 2>&1 | grep -iE "error|warn"; node empacotar.mjs; SO=1 node testes/capturas.mjs "$@"
