// Avatar do aluno: busto montado por partes, no mesmo traço do Pachequinho (cores chapadas, sem contorno,
// sombra feita com um tom mais escuro da mesma cor).
// Segurança: o avatar de outra pessoa chega pela nuvem. normalizar() só aceita ids do catálogo abaixo e o SVG
// é montado só com valores do catálogo; nenhum texto vindo de fora entra no SVG.

const cor = (id, nome, valor) => ({ id, nome, cor: valor });
const forma = (id, nome) => ({ id, nome });

export const CATEGORIAS = [
  { id: 'pele', nome: 'Pele', tipo: 'cor', opcoes: [
    cor('clara', 'Clara', '#fbdcc6'), cor('rosada', 'Rosada', '#f3c6a5'), cor('dourada', 'Dourada', '#e2b184'),
    cor('morena', 'Morena', '#c48a5e'), cor('escura', 'Escura', '#8f5b3a'), cor('retinta', 'Retinta', '#5f3b27'),
  ] },
  { id: 'cabelo', nome: 'Cabelo', tipo: 'forma', opcoes: [
    forma('careca', 'Careca'), forma('curto', 'Curto'), forma('comprido', 'Comprido'),
    forma('cacheado', 'Cacheado'), forma('coque', 'Coque'), forma('moicano', 'Moicano'),
  ] },
  { id: 'corCabelo', nome: 'Cor do cabelo', tipo: 'cor', opcoes: [
    cor('preto', 'Preto', '#2a2523'), cor('castanho-escuro', 'Castanho-escuro', '#4a3020'), cor('castanho', 'Castanho', '#7a4a2a'),
    cor('ruivo', 'Ruivo', '#b5532a'), cor('loiro', 'Loiro', '#dcb45c'), cor('grisalho', 'Grisalho', '#b9b9b9'),
    cor('azul', 'Azul', '#4a78c8'), cor('rosa', 'Rosa', '#e07aa8'),
  ] },
  { id: 'expressao', nome: 'Expressão', tipo: 'forma', opcoes: [
    forma('neutra', 'Neutra'), forma('feliz', 'Feliz'), forma('deboche', 'Deboche'), forma('surpresa', 'Surpresa'),
  ] },
  { id: 'oculos', nome: 'Óculos', tipo: 'forma', opcoes: [
    forma('nenhum', 'Sem óculos'), forma('redondo', 'Redondo'), forma('quadrado', 'Quadrado'), forma('escuro', 'Escuro'),
  ] },
  { id: 'barba', nome: 'Barba', tipo: 'forma', opcoes: [
    forma('nenhuma', 'Sem barba'), forma('bigode', 'Bigode'), forma('cavanhaque', 'Cavanhaque'), forma('cheia', 'Cheia'),
  ] },
  { id: 'roupa', nome: 'Roupa', tipo: 'forma', opcoes: [
    forma('camiseta', 'Camiseta'), forma('moletom', 'Moletom'), forma('camisa', 'Camisa'),
  ] },
  { id: 'corRoupa', nome: 'Cor da roupa', tipo: 'cor', opcoes: [
    cor('preto', 'Preto', '#2a2c32'), cor('verde', 'Verde', '#5aae6b'), cor('azul', 'Azul', '#5f9ed8'),
    cor('vermelho', 'Vermelho', '#d4675c'), cor('amarelo', 'Amarelo', '#ddb04f'), cor('roxo', 'Roxo', '#8a6bd1'),
    cor('branco', 'Branco', '#e4e8ee'), cor('cinza', 'Cinza', '#6b7380'),
  ] },
  { id: 'acessorio', nome: 'Acessório', tipo: 'forma', opcoes: [
    forma('nenhum', 'Nenhum'), forma('bone', 'Boné'), forma('fone', 'Fone'), forma('gorro', 'Gorro'),
  ] },
  { id: 'fundo', nome: 'Fundo', tipo: 'cor', opcoes: [
    cor('verde', 'Verde', '#3f8a50'), cor('azul', 'Azul', '#3d6f9e'), cor('amarelo', 'Amarelo', '#b98d32'),
    cor('rosa', 'Rosa', '#b0567e'), cor('roxo', 'Roxo', '#5f4a99'), cor('grafite', 'Grafite', '#2f3641'),
  ] },
];

const POR_ID = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
const PADRAO = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.opcoes[0].id]));

// Fica só com as chaves do catálogo e troca qualquer valor desconhecido pelo padrão.
export function normalizar(cfg) {
  const fonte = cfg && typeof cfg === 'object' ? cfg : {};
  const saida = {};
  for (const c of CATEGORIAS) {
    const v = fonte[c.id];
    saida[c.id] = typeof v === 'string' && c.opcoes.some((o) => o.id === v) ? v : PADRAO[c.id];
  }
  return saida;
}

export function aleatorio(rnd = Math.random) {
  const cfg = {};
  for (const c of CATEGORIAS) cfg[c.id] = c.opcoes[Math.floor(rnd() * c.opcoes.length)].id;
  // óculos e barba "nenhum" um pouco mais prováveis, para não sair tudo carregado
  if (rnd() < 0.35) cfg.barba = 'nenhuma';
  if (rnd() < 0.3) cfg.acessorio = 'nenhum';
  return cfg;
}

const valor = (cat, id) => POR_ID[cat].opcoes.find((o) => o.id === id).cor;

// Escurece um #rrggbb multiplicando os canais (f < 1) ou clareia (f > 1, limitado a 255).
function tom(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${[16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join('')}`;
}

let seq = 0;

// ---------- partes ----------

function cabeloAtras(estilo, c) {
  if (estilo === 'comprido') return `<path d="M28 50 q0 -32 32 -32 q32 0 32 32 v44 q-7 6 -14 1 v-38 h-36 v38 q-7 5 -14 -1z" fill="${tom(c, 0.82)}"/>`;
  if (estilo === 'cacheado') return `<path d="M24 64 q-4 -12 4 -20 q8 -6 14 2 v24 q-10 6 -18 -6z M96 64 q4 -12 -4 -20 q-8 -6 -14 2 v24 q10 6 18 -6z" fill="${tom(c, 0.82)}"/>`;
  return '';
}

function cabeloFrente(estilo, c, comChapeu) {
  const s = tom(c, 0.8);
  switch (estilo) {
    case 'curto':
      return comChapeu ? '' : `<path d="M29.5 52 q-1 -32 30.5 -32 q31.5 0 30.5 32 q-4 -12 -12 -15 q-12 6 -30 3 q-12 1 -19 12z" fill="${c}"/>
        <path d="M66 26 q14 2 20 14" stroke="${s}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'comprido':
      return comChapeu ? `<path d="M30 46 v12 q4 -6 6 -10z M90 46 v12 q-4 -6 -6 -10z" fill="${c}"/>` :
        `<path d="M29.5 54 q-1 -34 30.5 -34 q31.5 0 30.5 34 q-6 -16 -22 -20 q-4 10 -24 12 q-10 2 -15 8z" fill="${c}"/>
        <path d="M50 26 q10 -2 18 2" stroke="${tom(c, 1.25)}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case 'cacheado': {
      if (comChapeu) return '';
      const cachos = [[34, 40, 9], [42, 30, 10], [54, 24, 10], [66, 24, 10], [78, 30, 10], [86, 40, 9], [30, 50, 7], [90, 50, 7]];
      return `<g fill="${c}">${cachos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
        <g fill="${s}">${cachos.filter((_, i) => i % 2).map(([x, y, r]) => `<circle cx="${x + 2}" cy="${y + 3}" r="${r * 0.45}"/>`).join('')}</g>`;
    }
    case 'coque':
      return comChapeu ? '' : `<circle cx="60" cy="17" r="10" fill="${s}"/><circle cx="58" cy="15" r="4" fill="${c}"/>
        <path d="M29.5 50 q-1 -28 30.5 -28 q31.5 0 30.5 28 q-8 -14 -30.5 -14 q-22.5 0 -30.5 14z" fill="${c}"/>`;
    case 'moicano':
      return comChapeu ? '' : `<path d="M49 46 l-4 -22 l8 6 l7 -18 l7 18 l8 -6 l-4 22 q-11 -5 -22 0z" fill="${c}"/><path d="M60 14 l-4 12 l4 18" stroke="${s}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
    default:
      return '';
  }
}

function olhosEBoca(expressao) {
  const pupila = (x, y, r = 3.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a2523"/><circle cx="${x + 1.2}" cy="${y - 1.3}" r="${r * 0.36}" fill="#fff"/>`;
  const branco = (x, y, r = 6.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
  const traco = (d, cor = '#7b3b30', w = 2.8) => `<path d="${d}" stroke="${cor}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  switch (expressao) {
    case 'feliz':
      return traco('M44 57 q5 -6 10 0', '#2a2523', 3) + traco('M66 57 q5 -6 10 0', '#2a2523', 3) +
        '<path d="M52 70 q8 9 16 0 q-8 2.5 -16 0z" fill="#7b3b30"/>';
    case 'deboche':
      return `${branco(49, 56)}${branco(71, 56)}${pupila(51.5, 57)}${pupila(73.5, 57)}` + traco('M53 73 q8 2 14 -4');
    case 'surpresa':
      return `${branco(49, 56, 7.2)}${branco(71, 56, 7.2)}${pupila(49, 56, 2.8)}${pupila(71, 56, 2.8)}` +
        '<ellipse cx="60" cy="74" rx="3.4" ry="4.4" fill="#7b3b30"/>';
    default:
      return `${branco(49, 56)}${branco(71, 56)}${pupila(50, 57)}${pupila(72, 57)}` + traco('M54 71 q6 4.5 12 0');
  }
}

function palpebras(expressao, pele) {
  // "deboche": pálpebra meio fechada no olho esquerdo, desenhada depois dos olhos
  if (expressao !== 'deboche') return '';
  return `<path d="M42 49 h14 v6 q-7 -2.5 -14 0z" fill="${pele}"/><path d="M42.5 55 q6.5 -2 13 0" stroke="${tom(pele, 0.85)}" stroke-width="1.6" fill="none"/>`;
}

function sobrancelhas(expressao, c) {
  const s = (d) => `<path d="${d}" stroke="${c}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  if (expressao === 'deboche') return s('M43 46 q6 -1 11 -1') + s('M66 43 q6 -5 11 -1');
  if (expressao === 'surpresa') return s('M43 44 q5.5 -4 11 0') + s('M66 44 q5.5 -4 11 0');
  return s('M43 46.5 q5.5 -3 11 0') + s('M66 46.5 q5.5 -3 11 0');
}

function oculos(tipo) {
  const aro = '#1f1f22';
  const hastes = `<path d="M40 54 l-9 -2 M80 54 l9 -2" stroke="${aro}" stroke-width="2.4" stroke-linecap="round"/>`;
  switch (tipo) {
    case 'redondo':
      return `<circle cx="49" cy="56" r="9" fill="#e7f1fa" opacity=".25"/><circle cx="71" cy="56" r="9" fill="#e7f1fa" opacity=".25"/>
        <circle cx="49" cy="56" r="9" fill="none" stroke="${aro}" stroke-width="2.8"/><circle cx="71" cy="56" r="9" fill="none" stroke="${aro}" stroke-width="2.8"/>
        <path d="M57.5 55 q2.5 -2.5 5 0" stroke="${aro}" stroke-width="2.4" fill="none"/>${hastes}`;
    case 'quadrado':
      return `<rect x="39" y="49" width="20" height="15" rx="3.5" fill="#e7f1fa" opacity=".25"/><rect x="61" y="49" width="20" height="15" rx="3.5" fill="#e7f1fa" opacity=".25"/>
        <rect x="39" y="49" width="20" height="15" rx="3.5" fill="none" stroke="${aro}" stroke-width="2.8"/><rect x="61" y="49" width="20" height="15" rx="3.5" fill="none" stroke="${aro}" stroke-width="2.8"/>
        <path d="M59 54 h2" stroke="${aro}" stroke-width="2.4"/>${hastes}`;
    case 'escuro':
      return `<path d="M38.5 50 h21 v5 q0 9 -10 9 q-11 0 -11 -9z M60.5 50 h21 v5 q0 9 -11 9 q-10 0 -10 -9z" fill="${aro}"/>
        <path d="M42 53 l5 0 M64 53 l5 0" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>
        <path d="M59.5 51.5 h1" stroke="${aro}" stroke-width="3"/>${hastes}`;
    default:
      return '';
  }
}

function barba(tipo, c) {
  switch (tipo) {
    case 'bigode':
      return `<path d="M50 68.5 q5 -5 10 -1.5 q5 -3.5 10 1.5 q-5 1.5 -10 -0.5 q-5 2 -10 0.5z" fill="${c}"/>`;
    case 'cavanhaque':
      return `<path d="M51 68 q4.5 -4 9 -1.5 q4.5 -2.5 9 1.5 q-4.5 1 -9 -0.5 q-4.5 1.5 -9 0.5z" fill="${c}"/>
        <path d="M53 78 q7 2 14 0 q-1 8 -7 8.5 q-6 -0.5 -7 -8.5z" fill="${c}"/>`;
    case 'cheia':
      return `<path d="M30.5 56 q-1 26 21 30 q8.5 2 17 0 q22 -4 21 -30 q-4 12 -11 13 q-4 -4 -18.5 -4 q-14.5 0 -18.5 4 q-7 -1 -11 -13z" fill="${c}"/>
        <path d="M50 68 q5 -4 10 -1.5 q5 -2.5 10 1.5 q-5 1.5 -10 0 q-5 1.5 -10 0z" fill="${tom(c, 0.8)}"/>`;
    default:
      return '';
  }
}

function roupa(tipo, c, pele) {
  const s = tom(c, 0.78);
  const corpo = `<path d="M10 126 q2 -32 50 -32 q48 0 50 32z" fill="${c}"/><path d="M78 96 q30 6 32 30 h-26 q2 -18 -6 -30z" fill="${s}" opacity=".85"/>`;
  switch (tipo) {
    case 'moletom':
      return `${corpo}<path d="M38 95 q22 -10 44 0 q-4 12 -22 12 q-18 0 -22 -12z" fill="${s}"/>
        <path d="M44 96 q16 8 32 0 q-4 6 -16 6 q-12 0 -16 -6z" fill="${pele}"/>
        <path d="M53 103 v10 M67 103 v10" stroke="${tom(c, 1.35)}" stroke-width="2" stroke-linecap="round"/>`;
    case 'camisa':
      return `${corpo}<path d="M50 94 l10 12 l10 -12z" fill="${pele}"/>
        <path d="M47 92 l13 14 l-6 6 l-10 -16z M73 92 l-13 14 l6 6 l10 -16z" fill="${tom(c, 1.3)}"/>
        <circle cx="60" cy="113" r="1.4" fill="${s}"/><circle cx="60" cy="120" r="1.4" fill="${s}"/>`;
    default:
      return `${corpo}<path d="M48 94 q12 10 24 0z" fill="${pele}"/><path d="M47 94 q13 12 26 0" stroke="${s}" stroke-width="2.6" fill="none"/>`;
  }
}

function acessorio(tipo, c) {
  const s = tom(c, 0.75);
  switch (tipo) {
    case 'bone':
      return `<path d="M29 46 q0 -27 31 -27 q31 0 31 27z" fill="${c}"/><path d="M68 21 q20 6 23 25 h-10 q-2 -16 -13 -25z" fill="${s}"/>
        <path d="M29 46 h-11 q-4 0 -2 3 q2 2 6 2 h40 v-5z" fill="${s}"/><circle cx="60" cy="19.5" r="2.5" fill="${s}"/>`;
    case 'gorro':
      return `<path d="M29 46 q0 -28 31 -28 q31 0 31 28z" fill="${c}"/><rect x="27" y="40" width="66" height="10" rx="5" fill="${s}"/>
        <path d="M40 40 v-6 M50 40 v-8 M60 40 v-9 M70 40 v-8 M80 40 v-6" stroke="${s}" stroke-width="2" stroke-linecap="round" opacity=".6"/>
        <circle cx="60" cy="16" r="6" fill="${tom(c, 1.3)}"/>`;
    case 'fone':
      return `<path d="M27 58 q-2 -40 33 -40 q35 0 33 40" stroke="#2f3641" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="21" y="51" width="11" height="17" rx="5" fill="${c}"/><rect x="88" y="51" width="11" height="17" rx="5" fill="${c}"/>
        <rect x="24" y="54" width="5" height="11" rx="2.5" fill="${s}"/><rect x="91" y="54" width="5" height="11" rx="2.5" fill="${s}"/>`;
    default:
      return '';
  }
}

// ---------- montagem ----------

export function svgAvatar(cfgBruto, { tamanho = 48, classe = '' } = {}) {
  const cfg = normalizar(cfgBruto);
  const id = `av${++seq}`;
  const pele = valor('pele', cfg.pele);
  const peleSombra = tom(pele, 0.88);
  const cabelo = valor('corCabelo', cfg.corCabelo);
  const roupaCor = valor('corRoupa', cfg.corRoupa);
  const comChapeu = cfg.acessorio === 'bone' || cfg.acessorio === 'gorro';
  const corSobrancelha = cfg.cabelo === 'careca' ? tom(pele, 0.62) : tom(cabelo, 0.95);
  const corado = cfg.expressao === 'feliz' ? 0.7 : 0.4;
  return `<svg class="avatar ${classe}" viewBox="0 0 120 120" width="${tamanho}" height="${tamanho}" role="img" aria-label="Avatar">
  <defs>
    <clipPath id="${id}-c"><circle cx="60" cy="60" r="60"/></clipPath>
    <clipPath id="${id}-h"><ellipse cx="60" cy="56" rx="30" ry="31"/></clipPath>
  </defs>
  <g clip-path="url(#${id}-c)">
    <rect width="120" height="120" fill="${valor('fundo', cfg.fundo)}"/>
    <circle cx="96" cy="22" r="30" fill="#fff" opacity=".06"/>
    ${cabeloAtras(cfg.cabelo, cabelo)}
    <rect x="52" y="78" width="16" height="20" rx="6" fill="${peleSombra}"/>
    ${roupa(cfg.roupa, roupaCor, peleSombra)}
    <ellipse cx="30.5" cy="60" rx="5" ry="7" fill="${peleSombra}"/><ellipse cx="89.5" cy="60" rx="5" ry="7" fill="${peleSombra}"/>
    <ellipse cx="60" cy="56" rx="30" ry="31" fill="${pele}"/>
    <g clip-path="url(#${id}-h)">
      <ellipse cx="92" cy="62" rx="16" ry="36" fill="${peleSombra}"/>
      <ellipse cx="60" cy="90" rx="30" ry="12" fill="${peleSombra}" opacity=".7"/>
      <ellipse cx="46" cy="32" rx="10" ry="5.5" fill="#fff" opacity=".35" transform="rotate(-18 46 32)"/>
    </g>
    ${cabeloFrente(cfg.cabelo, cabelo, comChapeu)}
    ${sobrancelhas(cfg.expressao, corSobrancelha)}
    <ellipse cx="60" cy="65" rx="3.2" ry="2.4" fill="${peleSombra}"/>
    <ellipse cx="40" cy="68" rx="4.4" ry="2.8" fill="#f5a3a0" opacity="${corado}"/><ellipse cx="80" cy="68" rx="4.4" ry="2.8" fill="#f5a3a0" opacity="${corado}"/>
    ${barba(cfg.barba, cabelo)}
    ${olhosEBoca(cfg.expressao)}
    ${palpebras(cfg.expressao, pele)}
    ${oculos(cfg.oculos)}
    ${acessorio(cfg.acessorio, roupaCor)}
  </g>
</svg>`;
}
