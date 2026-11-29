// Exporta o texto falável dos Guias (e as aberturas) para audio/falas.json.
// Depois, tools/gerar-vozes.ps1 transforma cada item em MP3 com a voz do Windows.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SECOES } from '../js/conteudo/index.js';
import { paraFala, ABERTURAS } from '../js/voz.js';

const itens = [];
ABERTURAS.forEach((texto, i) => itens.push({ id: `abertura-${i}`, texto }));
for (const s of SECOES) {
  for (const u of s.unidades) {
    u.guia.forEach((html, i) => itens.push({ id: `${u.id}-${i}`, texto: paraFala(html) }));
  }
}
for (const it of itens) it.hash = createHash('sha1').update(it.texto).digest('hex').slice(0, 12);

mkdirSync(new URL('../audio/', import.meta.url), { recursive: true });
writeFileSync(new URL('../audio/falas.json', import.meta.url), JSON.stringify(itens, null, 1));
console.log(`${itens.length} falas exportadas para audio/falas.json`);
