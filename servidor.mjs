// Servidor estático local (só 127.0.0.1). O PGlite precisa ser servido por HTTP: abrir o index.html direto não funciona.
// Porta fixa para o progresso (localStorage) continuar o mesmo entre execuções.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, normalize, resolve, sep } from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ehPublico } from './js/arquivos-publicos.mjs';

const RAIZ = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORTA = Number(process.env.PORTA || 8091);
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const servidor = createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho === '/') caminho = '/index.html';
    const relativo = normalize(caminho).replace(/^[\\/]+/, '');
    const absoluto = resolve(RAIZ, relativo);
    const dentro = absoluto.startsWith(RAIZ + sep);
    const liberado = ehPublico(relativo);
    if (!dentro || !liberado || !(await stat(absoluto)).isFile()) throw new Error('404');
    const corpo = await readFile(absoluto);
    res.writeHead(200, {
      'Content-Type': TIPOS[extname(absoluto)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : corpo);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
  }
});

servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log(`A porta ${PORTA} já está em uso: o Pachequinho provavelmente já está aberto.`);
    console.log(`Abra http://127.0.0.1:${PORTA} no navegador.`);
    abrir();
    setTimeout(() => process.exit(0), 1500);
  } else {
    console.error(e);
    process.exit(1);
  }
});

function abrir() {
  if (process.env.SEM_NAVEGADOR) return;
  const url = `http://127.0.0.1:${PORTA}`;
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd);
}

servidor.listen(PORTA, '127.0.0.1', () => {
  console.log(`Pachequinho rodando em http://127.0.0.1:${PORTA}  (Ctrl+C para fechar)`);
  abrir();
});
