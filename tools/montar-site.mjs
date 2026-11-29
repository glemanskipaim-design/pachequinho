// Monta o site estático em _site/ (o que vai para o GitHub Pages): só os arquivos públicos.
import { cpSync, rmSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLICOS, ehPublico } from '../js/arquivos-publicos.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const SAIDA = join(RAIZ, '_site');

rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA);
let arquivos = 0;
for (const p of PUBLICOS) {
  cpSync(join(RAIZ, p), join(SAIDA, p), {
    recursive: true,
    filter: (origem) => {
      if (statSync(origem).isDirectory()) return true;
      const ok = ehPublico(relative(RAIZ, origem));
      if (ok) arquivos += 1;
      return ok;
    },
  });
}
writeFileSync(join(SAIDA, '.nojekyll'), '');
console.log(`_site/ montado: ${arquivos} arquivos`);
