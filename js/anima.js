// Sistema de movimento do Pachequinho.
// Princípios tirados da engenharia reversa do duolingo.com (CSS/JS públicos): duas curvas
// (saída longa e mola com overshoot), durações de 150 a 400 ms, deslocamento curto com
// overshoot na entrada, pop com mola e respeito a prefers-reduced-motion. Nada de arte deles.

export const EASE_SAIDA = 'cubic-bezier(.22,1,.36,1)';
export const EASE_MOLA = 'cubic-bezier(.35,1.8,.35,.83)';
export const EASE_ENTRA = 'cubic-bezier(.55,0,1,.45)';

export function reduzMovimento() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animar(el, quadros, opcoes) {
  if (!el || reduzMovimento() || !el.animate) return Promise.resolve();
  return el.animate(quadros, opcoes).finished.catch(() => {});
}

// Entrada com overshoot: aos 80% passa ~4% do destino e assenta (padrão observado).
export function entrarDeLado(el, distancia = 60, duracao = 400) {
  const passa = -distancia * 0.04;
  return animar(el, [
    { opacity: 0, transform: `translateX(${distancia}px)` },
    { opacity: 1, transform: `translateX(${passa}px)`, offset: 0.8, easing: 'ease-in' },
    { opacity: 1, transform: 'translateX(0)' },
  ], { duration: duracao, easing: 'ease-out' });
}

export function sairDeLado(el, distancia = 60, duracao = 180) {
  return animar(el, [
    { opacity: 1, transform: 'translateX(0)' },
    { opacity: 0, transform: `translateX(${-distancia}px)` },
  ], { duration: duracao, easing: EASE_ENTRA, fill: 'forwards' });
}

export function subir(el, duracao = 320) {
  return animar(el, [
    { transform: 'translateY(100%)' },
    { transform: 'translateY(0)' },
  ], { duration: duracao, easing: EASE_SAIDA });
}

export function pop(el, { de = 0, duracao = 380, atraso = 0 } = {}) {
  return animar(el, [
    { opacity: de === 0 ? 0 : 1, transform: `scale(${de})` },
    { opacity: 1, transform: 'scale(1)' },
  ], { duration: duracao, easing: EASE_MOLA, delay: atraso, fill: 'backwards' });
}

export function batida(el, escala = 1.08, duracao = 420) {
  return animar(el, [
    { transform: 'scale(1)' },
    { transform: `scale(${escala})`, offset: 0.4 },
    { transform: `scale(${escala})`, offset: 0.6 },
    { transform: 'scale(1)' },
  ], { duration: duracao, easing: 'ease-in-out' });
}

export function tremor(el) {
  return animar(el, [
    { transform: 'translateX(0)' },
    { transform: 'translateX(-7px)' },
    { transform: 'translateX(6px)' },
    { transform: 'translateX(-4px)' },
    { transform: 'translateX(2px)' },
    { transform: 'translateX(0)' },
  ], { duration: 380, easing: 'ease-out' });
}

// Troca o conteúdo de um container: o atual sai pela esquerda, o novo entra pela direita.
export async function trocar(container, renderizarNovo, { distancia = 60 } = {}) {
  if (container.firstElementChild) await sairDeLado(container, distancia * 0.6);
  // a saída usa fill: forwards; sem cancelar, o conteúdo novo ficaria invisível depois da entrada
  container.getAnimations?.().forEach((a) => a.cancel());
  renderizarNovo();
  return entrarDeLado(container, distancia);
}

export { animar };

// Entrada escalonada: fade + 18 px para cima, um elemento depois do outro.
export function cascata(elementos, { passo = 45, duracao = 420, inicio = 0 } = {}) {
  const lista = [...elementos];
  return Promise.all(lista.map((el, i) => animar(el, [
    { opacity: 0, transform: 'translateY(18px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], { duration: duracao, delay: inicio + Math.min(i, 12) * passo, easing: EASE_SAIDA, fill: 'backwards' })));
}

// FLIP: mede a posição, aplica a mudança no DOM, mede de novo e anima a diferença.
// `pegar()` devolve os elementos a acompanhar; cada um precisa de data-flip estável.
export function flip(pegar, mudar, duracao = 300) {
  const antes = new Map(pegar().map((el) => [el.dataset.flip, el.getBoundingClientRect()]));
  mudar();
  if (reduzMovimento()) return;
  for (const el of pegar()) {
    const r0 = antes.get(el.dataset.flip);
    if (!r0) continue;
    const r1 = el.getBoundingClientRect();
    const dx = r0.left - r1.left;
    const dy = r0.top - r1.top;
    if (!dx && !dy) continue;
    el.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: 'translate(0, 0)' },
    ], { duration: duracao, easing: EASE_SAIDA });
  }
}

export function contarAte(el, alvo, { duracao = 900, prefixo = '', sufixo = '', atraso = 0 } = {}) {
  if (reduzMovimento()) { el.textContent = `${prefixo}${alvo}${sufixo}`; return; }
  el.textContent = `${prefixo}0${sufixo}`;
  const inicio = performance.now() + atraso;
  const passo = (agora) => {
    const t = Math.min(1, Math.max(0, (agora - inicio) / duracao));
    const suave = 1 - Math.pow(1 - t, 4); // saída longa
    el.textContent = `${prefixo}${Math.round(alvo * suave)}${sufixo}`;
    if (t < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

const CORES_CONFETE = ['#5aae6b', '#ddb04f', '#5f9ed8', '#d4675c', '#b56fb0', '#e4e8ee'];

export function confete(alvo, quantidade = 28) {
  if (reduzMovimento()) return;
  const caixa = document.createElement('div');
  caixa.className = 'confete-caixa';
  alvo.append(caixa);
  for (let i = 0; i < quantidade; i++) {
    const p = document.createElement('i');
    const tamanho = 5 + Math.random() * 6;
    p.style.cssText = `width:${tamanho}px;height:${tamanho * (Math.random() > 0.5 ? 1 : 0.45)}px;background:${CORES_CONFETE[i % CORES_CONFETE.length]};`;
    caixa.append(p);
    const angulo = (Math.random() * 140 + 200) * (Math.PI / 180); // para cima, aberto
    const forca = 140 + Math.random() * 160;
    const dx = Math.cos(angulo) * forca;
    const dy = Math.sin(angulo) * forca;
    p.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx * 1.3}px, ${dy + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)', delay: Math.random() * 120 });
  }
  setTimeout(() => caixa.remove(), 2200);
}
