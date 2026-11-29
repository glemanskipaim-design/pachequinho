// O que o site serve: usado pelo servidor local (servidor.mjs) e pelo build do GitHub Pages (tools/montar-site.mjs).
// Caminhos relativos à raiz do projeto, com barra normal.
export const PUBLICOS = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'css',
  'js',
  'banco',
  'audio',
  'icones',
  'node_modules/@electric-sql/pglite/dist',
];

// Arquivos do PGlite que o navegador não usa (mapas, tipos, CommonJS, extensões opcionais).
export const IGNORAR = /\.(map|cjs|d\.ts|d\.cts|tar\.gz)$/;

export function ehPublico(relativo) {
  const r = relativo.split('\\').join('/');
  if (IGNORAR.test(r)) return false;
  return PUBLICOS.some((p) => r === p || r.startsWith(`${p}/`));
}
