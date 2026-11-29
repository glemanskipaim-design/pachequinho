// Registra o service worker (app offline e instalável) e guarda o pedido de instalação do navegador.
let pedidoInstalar = null;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());

export function iniciarPwa() {
  if (!('serviceWorker' in navigator)) return;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pedidoInstalar = e;
    avisar();
  });
  addEventListener('appinstalled', () => {
    pedidoInstalar = null;
    avisar();
  });
  navigator.serviceWorker.register('sw.js').then(async () => {
    const reg = await navigator.serviceWorker.ready;
    // o que esta página já carregou (PGlite, módulos, banco) vai para o cache, para abrir offline na próxima vez
    const urls = [location.href, ...performance.getEntriesByType('resource').map((r) => r.name)];
    reg.active?.postMessage({ tipo: 'guardar', urls: [...new Set(urls)] });
  }).catch(() => { /* sem SW: o app funciona igual, só não abre offline */ });
}

export const podeInstalar = () => Boolean(pedidoInstalar);
export const instalado = () => matchMedia('(display-mode: standalone)').matches;

export function aoMudarInstalacao(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export async function instalar() {
  if (!pedidoInstalar) return false;
  pedidoInstalar.prompt();
  const { outcome } = await pedidoInstalar.userChoice;
  pedidoInstalar = null;
  avisar();
  return outcome === 'accepted';
}
