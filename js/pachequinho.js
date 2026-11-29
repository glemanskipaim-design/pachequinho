// Pachequinho: o mascote. Careca, óculos, camisa preta, pancinha, pele clara.
// Desenho no espírito das curvas do Duo (sem copiar o personagem): silhueta única e arredondada,
// cabeça grande, cores chapadas sem contorno, sombra feita por uma forma mais escura do mesmo tom,
// olhos grandes com brilho. svg(humor): neutro, feliz, festa, triste, pensando, surpreso, carinho, deboche.
// Personalidade: irônico, debocha de você e, quando ajuda, ajuda jogando na cara, com um carinho meio assustador.

const COR = {
  pele: '#fbdcc6',
  peleSombra: '#efc0a3',
  peleBrilho: '#fff3ea',
  bochecha: '#f5a3a0',
  camisa: '#2a2c32',
  camisaSombra: '#1b1c20',
  camisaLuz: '#3a3d45',
  sapato: '#141518',
  aro: '#1f1f22',
  lente: '#e7f1fa',
  olho: '#2a2523',
  boca: '#7b3b30',
  lingua: '#e9837a',
  sobrancelha: '#9a7660',
};

let seq = 0; // ids únicos de clipPath (vários Pachequinhos na mesma página)

function olhos(humor) {
  const pupila = (cx, cy, r = 4.6) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COR.olho}"/><circle cx="${cx + 1.6}" cy="${cy - 1.8}" r="${r * 0.36}" fill="#fff"/>`;
  const esclera = (cx, cy, r = 9.2) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>`;
  switch (humor) {
    case 'feliz':
    case 'festa':
      return `<path d="M38.5 56 q6.5 -8 13 0" stroke="${COR.olho}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
              <path d="M68.5 56 q6.5 -8 13 0" stroke="${COR.olho}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
    case 'triste':
      return `${esclera(45, 54)}${esclera(75, 54)}${pupila(45, 57)}${pupila(75, 57)}
              <path d="M36 50 q9 -5 18 1 v-6 h-18z" fill="${COR.pele}"/>
              <path d="M66 51 q9 -6 18 -1 v-5 h-18z" fill="${COR.pele}"/>
              <path d="M83 63 q2.2 5 0 8 q-2.2 -3 0 -8z" fill="#8ec5ee"/>`;
    case 'pensando':
      return `${esclera(45, 54)}${esclera(75, 54)}${pupila(48, 50)}${pupila(78, 50)}`;
    case 'carinho':
      // olhar fixo, semicerrado, pupilas miúdas cravadas em você
      return `${esclera(45, 55)}${esclera(75, 55)}${pupila(45, 57, 2.8)}${pupila(75, 57, 2.8)}
              <path d="M35 50 h20 v4 q-10 -2 -20 0z" fill="${COR.pele}"/>
              <path d="M65 50 h20 v4 q-10 -2 -20 0z" fill="${COR.pele}"/>
              <path d="M36 54 q9 -2.5 18 0" stroke="${COR.peleSombra}" stroke-width="2" fill="none"/>
              <path d="M66 54 q9 -2.5 18 0" stroke="${COR.peleSombra}" stroke-width="2" fill="none"/>`;
    case 'deboche':
      // um olho meio fechado, o outro de lado
      return `${esclera(45, 54)}${esclera(75, 54)}${pupila(49, 55)}${pupila(79, 55)}
              <path d="M35 49 h20 v6 q-10 -3 -20 0z" fill="${COR.pele}"/>`;
    case 'surpreso':
      return `${esclera(45, 54, 10)}${esclera(75, 54, 10)}${pupila(45, 54, 3.6)}${pupila(75, 54, 3.6)}`;
    default:
      return `${esclera(45, 54)}${esclera(75, 54)}${pupila(46, 55)}${pupila(76, 55)}`;
  }
}

function sobrancelhas(humor) {
  const s = (d) => `<path d="${d}" stroke="${COR.sobrancelha}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  switch (humor) {
    case 'triste':
      return s('M36 37 q6 -1 13 -5') + s('M71 32 q7 4 13 5');
    case 'pensando':
      return s('M36 38 q7 -2 13 -1') + s('M70 33 q7 -5 14 -1');
    case 'carinho':
      return s('M36 34 q6.5 -6 13 -1') + s('M71 33 q6.5 -5 13 1');
    case 'deboche':
      return s('M36 40 q7 -1 13 -2') + s('M70 31 q7 -6 14 -1');
    case 'surpreso':
    case 'festa':
      return s('M36 34 q6.5 -5 13 0') + s('M71 34 q6.5 -5 13 0');
    default:
      return s('M36 37 q6.5 -3.5 13 0') + s('M71 37 q6.5 -3.5 13 0');
  }
}

function boca(humor) {
  switch (humor) {
    case 'feliz':
      return `<path d="M52 72 q8 7.5 16 0 q-8 3 -16 0z" fill="${COR.boca}"/>`;
    case 'festa':
      return `<path d="M49.5 70.5 q10.5 15 21 0 q-10.5 3 -21 0z" fill="${COR.boca}"/>
              <path d="M54.5 77.5 q5.5 4.5 11 0 q-5.5 -2.5 -11 0z" fill="${COR.lingua}"/>`;
    case 'triste':
      return `<path d="M53 76 q7 -6 14 0" stroke="${COR.boca}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    case 'pensando':
      return `<path d="M54 74 q5 -1.5 12 1.5" stroke="${COR.boca}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    case 'carinho':
      // sorriso largo demais, com dentinhos
      return `<path d="M45 69 q15 15 30 0 q-15 4 -30 0z" fill="${COR.boca}"/>
              <path d="M49 70.3 q11 3 22 0 v2.6 q-11 3 -22 0z" fill="#fff"/>`;
    case 'deboche':
      return `<path d="M52 73 q9 2 16 -4" stroke="${COR.boca}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    case 'surpreso':
      return `<ellipse cx="60" cy="74.5" rx="4.2" ry="5.2" fill="${COR.boca}"/>`;
    default:
      return `<path d="M53 72 q7 5.5 14 0" stroke="${COR.boca}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  }
}

// Braços curtos e roliços, da cor da camisa, com a mão redonda.
function bracos(humor) {
  const braco = (d, mx, my) =>
    `<path d="${d}" stroke="${COR.camisa}" stroke-width="13" fill="none" stroke-linecap="round"/>
     <circle cx="${mx}" cy="${my}" r="6.6" fill="${COR.pele}"/><circle cx="${mx + 1.5}" cy="${my + 1.5}" r="4" fill="${COR.peleSombra}" opacity=".45"/>`;
  switch (humor) {
    case 'festa':
      return braco('M28 98 q-12 -10 -13 -28', 15, 66) + braco('M92 98 q12 -10 13 -28', 105, 66);
    case 'pensando':
      return braco('M28 100 q-8 12 -5 22', 23, 124) + braco('M91 98 q10 -4 1 -16', 90, 80);
    case 'triste':
      return braco('M29 101 q-5 13 -1 23', 28, 126) + braco('M91 101 q5 13 1 23', 92, 126);
    case 'carinho':
      // mãos juntinhas na frente, esfregando
      return braco('M30 100 q8 12 22 14', 52, 114) + braco('M90 100 q-8 12 -22 14', 68, 114);
    case 'deboche':
      return braco('M28 99 q-9 9 -7 21', 21, 122) + braco('M92 99 q-4 10 -16 10', 76, 109);
    case 'feliz':
      return braco('M28 99 q-11 6 -12 18', 16, 119) + braco('M92 99 q11 -4 14 -16', 106, 81);
    default:
      return braco('M28 99 q-9 9 -7 21', 21, 122) + braco('M92 99 q9 9 7 21', 99, 122);
  }
}

export function svg(humor = 'neutro', classe = '') {
  const id = `pq${++seq}`;
  const corado = ['feliz', 'festa', 'carinho'].includes(humor) ? 0.8 : 0.4;
  const bochechas = humor === 'triste' ? '' :
    `<ellipse cx="33" cy="68" rx="5.5" ry="3.6" fill="${COR.bochecha}" opacity="${corado}"/>
     <ellipse cx="87" cy="68" rx="5.5" ry="3.6" fill="${COR.bochecha}" opacity="${corado}"/>`;
  return `<svg class="pacheco ${classe} humor-${humor}" viewBox="0 0 120 150" role="img" aria-label="Pachequinho (${humor})">
  <defs>
    <clipPath id="${id}-cabeca"><ellipse cx="60" cy="52" rx="37" ry="35"/></clipPath>
    <clipPath id="${id}-corpo"><path d="M60 74 C86 74 100 92 100 112 C100 132 84 141 60 141 C36 141 20 132 20 112 C20 92 34 74 60 74Z"/></clipPath>
  </defs>
  <ellipse cx="60" cy="146.5" rx="33" ry="3.5" fill="#000" opacity=".22"/>
  <g class="pacheco-corpo">
    <ellipse cx="46" cy="140" rx="11" ry="6" fill="${COR.sapato}"/>
    <ellipse cx="74" cy="140" rx="11" ry="6" fill="${COR.sapato}"/>
    ${bracos(humor)}
    <g clip-path="url(#${id}-corpo)">
      <rect x="10" y="70" width="100" height="80" fill="${COR.camisa}"/>
      <ellipse cx="104" cy="116" rx="18" ry="34" fill="${COR.camisaSombra}"/>
      <ellipse cx="60" cy="78" rx="26" ry="6" fill="${COR.camisaSombra}" opacity=".9"/>
      <ellipse cx="57" cy="121" rx="25" ry="17" fill="${COR.camisaLuz}" opacity=".55"/>
      <path d="M40 126 q18 10 36 0" stroke="${COR.camisaSombra}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
    </g>
    <g transform="translate(51 95)" opacity=".9">
      <ellipse cx="9" cy="3" rx="9" ry="3" fill="#7d8592"/>
      <path d="M0 3 v10 a9 3 0 0 0 18 0 v-10" fill="#626a77"/>
      <path d="M0 8 a9 3 0 0 0 18 0" stroke="#7d8592" stroke-width="1.2" fill="none"/>
    </g>
  </g>
  <g class="pacheco-cabeca">
    <ellipse cx="23.5" cy="57" rx="6.5" ry="8" fill="${COR.peleSombra}"/>
    <ellipse cx="96.5" cy="57" rx="6.5" ry="8" fill="${COR.peleSombra}"/>
    <g clip-path="url(#${id}-cabeca)">
      <rect x="20" y="14" width="80" height="80" fill="${COR.pele}"/>
      <ellipse cx="103" cy="62" rx="20" ry="40" fill="${COR.peleSombra}" opacity=".9"/>
      <ellipse cx="60" cy="96" rx="34" ry="14" fill="${COR.peleSombra}" opacity=".55"/>
      <ellipse cx="44" cy="26" rx="14" ry="8" fill="${COR.peleBrilho}" opacity=".9" transform="rotate(-18 44 26)"/>
      <circle cx="62" cy="21" r="3" fill="${COR.peleBrilho}" opacity=".8"/>
    </g>
    ${sobrancelhas(humor)}
    <circle cx="45" cy="54" r="13.5" fill="${COR.lente}" opacity=".35"/>
    <circle cx="75" cy="54" r="13.5" fill="${COR.lente}" opacity=".35"/>
    <g class="pacheco-olhos" style="animation-delay:-${(Math.random() * 5).toFixed(2)}s">${olhos(humor)}</g>
    <circle cx="45" cy="54" r="13.5" fill="none" stroke="${COR.aro}" stroke-width="4.6"/>
    <circle cx="75" cy="54" r="13.5" fill="none" stroke="${COR.aro}" stroke-width="4.6"/>
    <path d="M40 47 q3 -3 7 -2.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M70 47 q3 -3 7 -2.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M57.5 52.5 q2.5 -3 5 0" stroke="${COR.aro}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <path d="M31.5 51.5 l-7 -2" stroke="${COR.aro}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M88.5 51.5 l7 -2" stroke="${COR.aro}" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="60" cy="64.5" rx="4.2" ry="3" fill="${COR.peleSombra}"/>
    ${bochechas}
    ${boca(humor)}
  </g>
  ${humor === 'pensando' ? '<g class="pacheco-balao"><circle cx="103" cy="24" r="3.2" fill="#9aa4b2"/><circle cx="111" cy="13" r="4.8" fill="#9aa4b2"/></g>' : ''}
  ${humor === 'festa' ? '<g class="confete"><rect x="6" y="24" width="5" height="5" rx="1" fill="#ddb04f" transform="rotate(20 8 26)"/><rect x="106" y="34" width="5" height="5" rx="1" fill="#5aae6b" transform="rotate(-25 108 36)"/><rect x="16" y="8" width="4" height="4" rx="1" fill="#d4675c"/><rect x="98" y="6" width="4" height="4" rx="1" fill="#5f9ed8"/></g>' : ''}
</svg>`;
}

// Falas. Tom: ironia seca, deboche carinhoso; quando ajuda, ajuda jogando na cara, com afeto meio assustador.
const FALAS = {
  acerto: [
    'Olha só, acertou. Vou anotar a data, isso não acontece sempre.',
    'Certo. Até relógio parado acerta duas vezes por dia, mas tudo bem.',
    'Uau. Tô quase impressionado. Quase.',
    'Acertou! Viu? Quando você pensa, até funciona.',
    'Muito bem. Vou fingir que não foi chute.',
    'COMMIT. Dessa vez eu deixo passar.',
    'Correto. Não se acostuma com elogio, hein.',
    'Acertou e nem precisou de mim. Que pena. Pra mim.',
  ],
  erro: [
    'Errou. Mas com uma convicção que eu até respeito.',
    'Interessante. Errado, mas interessante.',
    'Eu vi o que você fez. O banco também viu. Ninguém gostou.',
    'ROLLBACK nessa resposta, por favor.',
    'Calma, não chora. A explicação tá aí embaixo, mastigadinha.',
    'Essa resposta violou uma constraint: a do bom senso.',
    'Não se preocupa: eu vou te lembrar desse erro. Na revisão. Pra sempre.',
    'Tudo bem errar. Eu só vou ficar aqui, decepcionado, em silêncio.',
  ],
  sqlErro: [
    'O PostgreSQL te deixou um recado. Lê. Ele é mais paciente que eu.',
    'Até o banco desistiu dessa linha. Olha a mensagem, vai.',
    'Erro de banco é o PostgreSQL dizendo "tenta de novo, querido". Eu diria pior.',
  ],
  fim: [
    'Lição fechada. Tô orgulhoso. Um pouquinho. Não conta pra ninguém.',
    'Terminou! Vai tomar um café, você merece. Um pequeno.',
    'Viu como não doeu? Doeu um pouco. Mas passou.',
    'Mais uma no COMMIT. Quem diria. Eu não diria.',
  ],
  fimRuim: [
    'Bom... terminou. Isso já é alguma coisa.',
    'Os erros vão voltar na revisão. Eu faço questão. Com carinho.',
    'Não foi bonito, mas eu gosto de você mesmo assim. Infelizmente.',
  ],
  dica: [
    'Tá bom, eu ajudo. Mas olha nos meus olhos e admite que precisava.',
    'Toma, docinho. Eu sabia que você ia voltar correndo pra mim.',
    'Uma dica, de graça. Eu cobro depois. Em XP. Ou na sua alma.',
    'Shhh, tudo bem... o Pachequinho tá aqui. O Pachequinho sempre tá aqui.',
    'Lê devagar, meu anjo. Bem devagarinho. Eu espero. Eu sempre espero.',
  ],
  resposta: [
    'Aqui a resposta, mastigadinha. Abre a boquinha.',
    'Eu podia te deixar sofrendo. Mas eu te amo. De um jeito que você não entenderia.',
    'Copia, vai. Eu não conto pra ninguém. Só pra revisão. E eu vou lembrar. Pra sempre.',
    'Pronto, resolvi pra você. De novo. Como eu sempre faço. Como eu sempre vou fazer.',
  ],
  esperado: [
    'Isso aqui é o que eu esperava de você. Repara na diferença.',
    'O resultado certo. Fica olhando pra ele um pouquinho, que faz bem.',
    'Eu já sei a resposta. Eu sempre sei. Mas vou deixar você chegar lá, tá?',
  ],
  guia: [
    'Leu? Eu sei que não leu tudo. Lê de novo, eu espero aqui. Bem aqui.',
    'Escrevi isso com carinho. Muito carinho. Lê inteirinho, por mim.',
    'Agora pratica. Eu vou estar olhando. Com amor.',
  ],
  conta: [
    'Quer entrar pra turma? Tá bom. Eu vou ver seu ranking. Todo dia. Com atenção.',
    'Cria a conta, vai. Assim eu acompanho seu progresso de qualquer computador. De qualquer um.',
    'Usuário e senha. Anota a senha num lugar seguro. Não no post-it do monitor, eu tô vendo.',
  ],
  rankingTopo: [
    'Primeiro lugar. Aproveita, que isso é raro e eu vou lembrar quando cair.',
    'Topo do ranking? Tô fingindo que não fiquei emocionado. Não fiquei.',
    'Primeiro! Agora tem que defender. Sem pressão. Muita pressão.',
  ],
  rankingMeio: [
    'Meio da tabela. Nem lá, nem cá. Bem a sua cara.',
    'Tem gente na sua frente. Eu só tô comentando. Faz uma liçãozinha, vai.',
    'Posição decente. Decente é uma palavra bonita pra "dá pra melhorar".',
  ],
  rankingFundo: [
    'Lá embaixo, hein. Mas olha pelo lado bom: daqui só dá pra subir.',
    'Seus amigos estudaram. Você... existiu. Também é uma conquista.',
    'Último lugar tem uma vista linda de todo mundo. Aproveita e estuda.',
  ],
  rankingSozinho: [
    'Ranking de uma pessoa só. Você ganhou. Parabéns. Que triste.',
    'Sem amigos aqui ainda. Tudo bem, você tem a mim. Sempre vai ter a mim.',
    'Segue alguém, vai. Competir sozinho é só estudar com mais drama.',
  ],
  slogans: [
    'Modelo torto vira tabela torta.',
    'Dinheiro nunca é float.',
    'Escreva o WHERE antes do SET.',
    'O que precisa valer sempre mora no banco.',
    'Normalização é remédio, não etiqueta.',
    'Não decore. Pergunte ao domínio.',
    'Guarde a resposta, não o dado.',
    'Requisito sem elemento é furo; elemento sem requisito é enfeite.',
    'Toda escrita paga o índice.',
    'Quebrar a 3FN só vale documentado.',
    'A FK mora no lado N.',
    'N:N sempre vira tabela.',
    'Um SGBD não é um lugar de guardar: é um conjunto de garantias.',
    'Entidade é categoria, não ocorrência.',
    'SELECT * em produção? Eu tô vendo, tá.',
    'UPDATE sem WHERE é um jeito corajoso de começar a semana.',
  ],
};

export function fala(contexto) {
  const lista = FALAS[contexto] || FALAS.slogans;
  return lista[Math.floor(Math.random() * lista.length)];
}

// Pachequinho pequeno com um balão: usado quando ele "ajuda" (dica, resposta, resultado esperado).
export function balao(contexto, humor = 'carinho') {
  return `<div class="pq-balao"><div class="pq-mini">${svg(humor)}</div><div class="pq-texto">${fala(contexto)}</div></div>`;
}
