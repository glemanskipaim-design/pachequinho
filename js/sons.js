// Sons do Pachequinho, sintetizados com Web Audio (nenhum arquivo baixado).
// Estilo "sininho": seno + um harmônico suave, ataque rápido e decaimento exponencial.

let ctx = null;
let mestre = null;
let ligado = true;

export function configurarSom(ativo) {
  ligado = ativo;
}

function contexto() {
  if (!ligado) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    mestre = ctx.createGain();
    mestre.gain.value = 0.32;
    mestre.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Uma nota de sino: fundamental + oitava baixinha, envelope curto.
function sino(freq, inicio, duracao = 0.35, volume = 0.5) {
  const c = ctx;
  const t = c.currentTime + inicio;
  for (const [mult, vol, tipo] of [[1, 1, 'sine'], [2, 0.28, 'sine'], [3, 0.08, 'triangle']]) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq * mult, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume * vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    osc.connect(g).connect(mestre);
    osc.start(t);
    osc.stop(t + duracao + 0.05);
  }
}

const NOTA = { C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };

export function acerto() {
  if (!contexto()) return;
  sino(NOTA.A5, 0, 0.28, 0.45);
  sino(NOTA.E6, 0.085, 0.5, 0.5);
}

export function erro() {
  if (!contexto()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const filtro = ctx.createBiquadFilter();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(110, t + 0.28);
  filtro.type = 'lowpass';
  filtro.frequency.value = 900;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  osc.connect(filtro).connect(g).connect(mestre);
  osc.start(t);
  osc.stop(t + 0.4);
}

export function combo() {
  if (!contexto()) return;
  [NOTA.E6, NOTA.G6, NOTA.C6 * 2].forEach((f, i) => sino(f, i * 0.06, 0.3, 0.28));
}

export function fim(boa = true) {
  if (!contexto()) return;
  const notas = boa ? [NOTA.C5, NOTA.E5, NOTA.G5, NOTA.C6] : [NOTA.C5, NOTA.E5, NOTA.G5];
  notas.forEach((f, i) => sino(f, i * 0.11, i === notas.length - 1 ? 0.9 : 0.4, 0.45));
}

export function toque() {
  if (!contexto()) return;
  sino(1760, 0, 0.07, 0.1);
}
