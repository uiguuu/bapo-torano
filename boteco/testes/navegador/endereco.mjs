/**
 * Endereço de uma rodada da ladeira como ela abre. extra acrescenta ajustes ou uma demonstração, como '&demonstracao=janela'.
 * briga, espalha e motoristas são para as versões antigas, que as comparações abrem. A de agora ignora as três.
 */
export const ladeira = (semente, t = 0, extra = '') => `#mapa=ladeira&rodada=${semente}&moradores=120&letalidade=2&preparo=0.25&contagio=2.6&teimosia=3&fragilidade=2&perigos=1&transito=1&tiroteio=1&briga=1&espalha=1&motoristas=1${extra}${t > 0 ? `&t=${t}` : ''}`;
