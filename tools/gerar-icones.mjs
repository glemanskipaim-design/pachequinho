// Gera os PNG e o .ico do app a partir de icones/icone.svg, renderizando com o Chrome (ou Edge) headless.
// Uso: node tools/gerar-icones.mjs   (CHROME=<caminho> para indicar outro navegador)
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const PASTA = join(RAIZ, 'icones');
const svg = readFileSync(join(PASTA, 'icone.svg'), 'utf8');

const candidatos = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const chrome = candidatos.find((c) => existsSync(c));
if (!chrome) throw new Error('Chrome/Edge não encontrado; defina CHROME=<caminho>.');

// Versão "maskable" (Android/Windows recortam em círculo ou squircle): fundo cheio e desenho em 80% no centro.
const fundoArredondado = /<rect width="512" height="512" rx="112" fill="([^"]+)"\/>/;
const corFundo = svg.match(fundoArredondado)?.[1];
if (!corFundo) throw new Error('icone.svg mudou: não achei o retângulo de fundo.');
const miolo = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(fundoArredondado, '');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${corFundo}"/><g transform="translate(51.2 51.2) scale(.8)">${miolo}</g></svg>`;

const temp = mkdtempSync(join(tmpdir(), 'pachequinho-icones-'));
function renderizar(conteudoSvg, tamanho, saida) {
  const html = join(temp, `r${tamanho}.html`);
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">
    <img src="data:image/svg+xml;base64,${Buffer.from(conteudoSvg).toString('base64')}" width="${tamanho}" height="${tamanho}" style="display:block"></body></html>`);
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${tamanho},${tamanho}`,
    `--screenshot=${saida}`, pathToFileURL(html).href,
  ], { stdio: 'ignore' });
  return readFileSync(saida);
}

const png = {};
for (const t of [16, 32, 48, 192, 256, 512]) png[t] = renderizar(svg, t, join(PASTA, `icone-${t}.png`));
renderizar(maskable, 512, join(PASTA, 'icone-maskable-512.png'));
renderizar(maskable, 180, join(PASTA, 'icone-180.png'));
writeFileSync(join(PASTA, 'icone-maskable.svg'), maskable);

// .ico com PNG embutido (aceito desde o Windows Vista): cabeçalho + diretório + imagens.
const tamanhosIco = [16, 32, 48, 256];
const cab = Buffer.alloc(6 + 16 * tamanhosIco.length);
cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(tamanhosIco.length, 4);
let deslocamento = cab.length;
tamanhosIco.forEach((t, i) => {
  const o = 6 + 16 * i;
  cab.writeUInt8(t === 256 ? 0 : t, o); cab.writeUInt8(t === 256 ? 0 : t, o + 1);
  cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6);
  cab.writeUInt32LE(png[t].length, o + 8); cab.writeUInt32LE(deslocamento, o + 12);
  deslocamento += png[t].length;
});
writeFileSync(join(PASTA, 'icone.ico'), Buffer.concat([cab, ...tamanhosIco.map((t) => png[t])]));
// só os tamanhos usados pelo app ficam; os do .ico eram intermediários
for (const t of [16, 48, 256]) rmSync(join(PASTA, `icone-${t}.png`));
rmSync(temp, { recursive: true, force: true });
console.log('Ícones gerados em icones/');
