// Voz do Pachequinho no Guia: síntese de voz do navegador (vozes do sistema, nada baixado).
// Preferência: voz masculina pt-BR (no Windows, "Microsoft Daniel"). Para soar estranha: tom bem grave,
// um pouco lenta e com o tom oscilando de frase em frase.

const PREFERIDAS = [/daniel/i, /antonio|antônio/i, /francisco/i, /ricardo/i, /male|mascul/i];

export function suportaVoz() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function carregarVozes() {
  return new Promise((resolve) => {
    const ja = speechSynthesis.getVoices();
    if (ja.length) return resolve(ja);
    const pronto = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', pronto, { once: true });
    setTimeout(pronto, 1500);
  });
}

export async function escolherVoz() {
  const vozes = await carregarVozes();
  const pt = vozes.filter((v) => /^pt(-|_)?BR/i.test(v.lang) || /portugu/i.test(v.name));
  for (const padrao of PREFERIDAS) {
    const v = pt.find((x) => padrao.test(x.name));
    if (v) return { voz: v, masculina: true };
  }
  return { voz: pt[0] || vozes[0] || null, masculina: false };
}

// Texto do guia (HTML) → texto falável: tira tags e lê os símbolos por extenso.
const TROCAS = [
  [/\bN:N\b/g, 'N para N'], [/\b1:N\b/g, 'um para N'], [/\b1:1\b/g, 'um para um'],
  [/\b1FN\b/g, 'primeira forma normal'], [/\b2FN\b/g, 'segunda forma normal'], [/\b3FN\b/g, 'terceira forma normal'],
  [/\bBCNF\b/g, 'forma normal de Boyce-Codd'], [/\bMER\b/g, 'mêr'], [/\bSGBD\b/g, 'esse gê bê dê'],
  [/\bFK\b/g, 'chave estrangeira'], [/\bPK\b/g, 'chave primária'], [/\bDF\b/g, 'dependência funcional'],
  [/\bRF\b/g, 'requisito funcional'], [/\bRNF\b/g, 'requisito não funcional'], [/\bACID\b/g, 'ácid'],
  [/\bOLTP\b/g, 'ó éle tê pê'], [/\bOLAP\b/g, 'ó lép'], [/\bLGPD\b/g, 'éle gê pê dê'],
  [/art\. ?(\d+)º/g, 'artigo $1'],
  [/→/g, ' leva a '], [/↑/g, ''], [/↓/g, ''], [/×/g, ' versus '], [/·/g, ', '],
  [/σ/g, 'sigma'], [/π/g, 'pi'], [/⋈/g, 'junção'], [/∪/g, 'união'], [/∩/g, 'interseção'], [/ρ/g, 'rô'], [/ − /g, ' menos '],
  [/&lt;&gt;|<>/g, ' diferente de '], [/&gt;=|>=/g, ' maior ou igual a '], [/&lt;=|<=/g, ' menor ou igual a '],
  [/&gt;|>/g, ' maior que '], [/&lt;|</g, ' menor que '], [/&amp;/g, ' e '],
  [/\(([^)]{0,3})\)/g, '$1'], [/[_*`"]/g, ' '], [/\s+/g, ' '],
];

export function paraFala(html) {
  let t = String(html).replace(/<[^>]+>/g, ' ');
  for (const [de, para] of TROCAS) t = t.replace(de, para);
  return t.trim();
}

export const ABERTURAS = [
  'Senta aí. Eu vou ler pra você. Devagarinho. Do jeito que você merece.',
  'Fecha os olhos. Não. Abre. Presta atenção em mim.',
  'Shhh. Escuta o Pachequinho. Eu vou repetir quantas vezes for preciso. Quantas vezes. For. Preciso.',
  'Chega mais perto. Mais. Isso. Agora escuta.',
];

let fila = [];
let falando = false;
let audioAtual = null;
let manifesto = null;

export function parar() {
  fila = [];
  falando = false;
  if (audioAtual) { audioAtual.pause(); audioAtual = null; }
  if (suportaVoz()) speechSynthesis.cancel();
}

export function estaFalando() {
  return falando;
}

// Áudios pré-gerados (tools/gerar-vozes.ps1, voz Daniel do Windows + efeito). manifest.json: id -> hash do texto.
async function carregarManifesto() {
  if (manifesto) return manifesto;
  try {
    const r = await fetch('audio/manifest.json', { cache: 'no-cache' });
    manifesto = r.ok ? await r.json() : {};
  } catch {
    manifesto = {};
  }
  return manifesto;
}

export async function temAudio(idUnidade, quantidade) {
  const m = await carregarManifesto();
  return quantidade > 0 && Array.from({ length: quantidade }, (_, i) => `${idUnidade}-${i}`).every((id) => m[id]);
}

// Lê o Guia de uma unidade. Usa os MP3 pré-gerados; sem eles, a voz do navegador.
// aoItem(i) é chamado quando o item i (-1 = abertura) começa; aoFim() no final.
export async function lerGuia(idUnidade, itensHtml, callbacks = {}) {
  parar();
  if (await temAudio(idUnidade, itensHtml.length)) return tocarArquivos(idUnidade, itensHtml.length, callbacks);
  return falarNoNavegador(itensHtml, callbacks);
}

function tocarArquivos(idUnidade, quantidade, { aoItem = () => {}, aoFim = () => {} }) {
  const aberturas = Object.keys(manifesto).filter((k) => k.startsWith('abertura-'));
  const abertura = aberturas[Math.floor(Math.random() * aberturas.length)];
  fila = [...(abertura ? [{ i: -1, id: abertura }] : []), ...Array.from({ length: quantidade }, (_, i) => ({ i, id: `${idUnidade}-${i}` }))];
  falando = true;
  const proximo = () => {
    if (!falando || !fila.length) {
      falando = false;
      audioAtual = null;
      aoFim();
      return;
    }
    const { i, id } = fila.shift();
    const a = new Audio(`audio/${id}.mp3?v=${manifesto[id]}`);
    audioAtual = a;
    a.onplay = () => aoItem(i);
    a.onended = () => setTimeout(proximo, 350);
    a.onerror = proximo;
    a.play().catch(proximo);
  };
  proximo();
  return true;
}

async function falarNoNavegador(itensHtml, { aoItem = () => {}, aoFim = () => {} }) {
  if (!suportaVoz()) return false;
  const { voz, masculina } = await escolherVoz();
  const abertura = ABERTURAS[Math.floor(Math.random() * ABERTURAS.length)];
  fila = [{ i: -1, texto: abertura }, ...itensHtml.map((h, i) => ({ i, texto: paraFala(h) }))];
  falando = true;
  const proximo = () => {
    if (!falando || !fila.length) {
      falando = false;
      aoFim();
      return;
    }
    const { i, texto } = fila.shift();
    const u = new SpeechSynthesisUtterance(texto);
    if (voz) { u.voice = voz; u.lang = voz.lang; } else { u.lang = 'pt-BR'; }
    // grave e oscilante; se não houver voz masculina, desce ainda mais o tom
    const base = masculina ? 0.45 : 0.15;
    u.pitch = Math.max(0, base + (Math.random() * 0.3 - 0.1));
    u.rate = 0.86 + Math.random() * 0.1;
    u.volume = 1;
    u.onstart = () => aoItem(i);
    u.onend = proximo;
    u.onerror = proximo;
    speechSynthesis.speak(u);
  };
  proximo();
  return true;
}
