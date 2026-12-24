// Tira as capturas da ladeira de exemplo para conferir a olho. Uso: node testes/navegador/olhar.mjs
import { abrirEditor, FOTOS } from './abrir.mjs';
const { b, pagina, erros } = await abrirEditor(), p = await pagina(1600, 900), foto = async (n) => { await p.waitForTimeout(450); await p.screenshot({ path: `${FOTOS}${n}.png` }); };
await p.click('#novo'); await p.click('#abrir-ladeira'); await p.waitForTimeout(700); await foto('v2-1-ladeira');
await p.click('#barra-planta [data-ver=maquete]'); await p.click('[data-modo=fechadas]'); await foto('v2-2-ladeira-3d');
await p.click('[data-modo=abertas]'); await p.keyboard.press('PageUp'); await foto('v2-3-primeiro-andar'); await p.keyboard.press('i'); await foto('v2-4-so-este');
await p.click('#barra-maquete [data-ver=planta]'); await foto('v2-5-planta-do-andar');
console.log(erros); await b.close();
