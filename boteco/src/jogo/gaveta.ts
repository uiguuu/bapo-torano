/** O armazenamento do navegador, ou um de mentira nos testes. */
export interface Gaveta { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void }
