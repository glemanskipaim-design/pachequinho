// Site publicado: só o que é público sai, o manifest aponta para ícones que existem e o SW conhece a versão do PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ehPublico } from '../js/arquivos-publicos.mjs';

const ler = (arq) => readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');

test('o que fica de fora do site', () => {
  for (const p of ['.git/config', '.claude/settings.json', 'servidor.mjs', 'package.json', 'testes/site.test.mjs',
    'tools/gerar-vozes.ps1', 'node_modules/.package-lock.json', 'node_modules/@electric-sql/pglite/package.json',
    'node_modules/@electric-sql/pglite/dist/index.js.map', 'node_modules/@electric-sql/pglite/dist/vector.tar.gz',
    'README.md', 'supabase/schema.sql', '../fora.txt']) {
    assert.equal(ehPublico(p), false, `${p} não deveria ser público`);
  }
});

test('o que o app precisa está no site', () => {
  for (const p of ['index.html', 'sw.js', 'manifest.webmanifest', 'js/app.js', 'css/app.css', 'banco/seed.sql',
    'icones/icone-192.png', 'audio/u01-0.mp3', 'node_modules/@electric-sql/pglite/dist/index.js',
    'node_modules/@electric-sql/pglite/dist/pglite.wasm', 'node_modules\\@electric-sql\\pglite\\dist\\pglite.data']) {
    assert.equal(ehPublico(p), true, `${p} deveria ser público`);
  }
});

test('manifest aponta para ícones que existem', () => {
  const m = JSON.parse(ler('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) {
    assert.ok(existsSync(new URL(`../${i.src}`, import.meta.url)), `falta ${i.src} (npm run icones)`);
    assert.ok(ehPublico(i.src));
  }
});

test('index.html só referencia arquivos públicos que existem', () => {
  const html = ler('index.html');
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    assert.ok(ehPublico(ref), `${ref} não é público`);
    assert.ok(existsSync(new URL(`../${ref}`, import.meta.url)), `${ref} não existe`);
  }
});

test('service worker usa a mesma versão do PGlite do package.json', () => {
  const versao = JSON.parse(ler('package.json')).dependencies['@electric-sql/pglite'];
  assert.match(ler('sw.js'), new RegExp(`const PGLITE = '${versao.replace(/\./g, '\\.')}'`));
});
