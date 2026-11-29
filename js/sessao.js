// Executor de sessões (lição, revisão, treino de erros, simulado, teste de seção) e os 4 tipos de exercício.
import { esc, el, embaralhar, tabelaHtml, erroHtml, prepararEditor } from './ui.js';
import { svg, fala, balao } from './pachequinho.js';
import * as estado from './estado.js';
import * as anima from './anima.js';
import * as sons from './sons.js';

const NOME_TIPO = { mc: 'Múltipla escolha', fill: 'Complete', order: 'Coloque em ordem', sql: 'SQL na prática' };

let ctx = null; // { motor, esquemaHtml, conceitos, unidadeDoExercicio, unidades }
export function configurar(contexto) {
  ctx = contexto;
}

const normalizar = (s) => String(s).trim().replace(/\s+/g, ' ').replace(/\s*;$/, '').toUpperCase();

// ---------- renderizadores ----------

function renderMc(ex, area) {
  const opcoes = embaralhar(ex.opcoes);
  let escolhida = null;
  const lista = el(`<div class="mc-lista">${opcoes
    .map((o, i) => `<button class="mc-opcao" data-i="${i}"><span class="mc-tecla">${i + 1}</span><span>${o.t}</span></button>`)
    .join('')}</div>`);
  area.append(lista);
  const botoes = [...lista.querySelectorAll('.mc-opcao')];
  const escolher = (i) => {
    if (lista.classList.contains('travado')) return;
    if (escolhida !== i) { anima.pop(botoes[i], { de: 0.96, duracao: 300 }); sons.toque(); }
    escolhida = i;
    botoes.forEach((b, j) => b.classList.toggle('escolhida', j === i));
    area.dispatchEvent(new CustomEvent('pronto'));
  };
  botoes.forEach((b, i) => b.addEventListener('click', () => { escolher(i); b.blur(); }));
  return {
    tecla(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= opcoes.length) { escolher(n - 1); return true; }
      return false;
    },
    pronto: () => escolhida !== null,
    async corrigir() {
      lista.classList.add('travado');
      const o = opcoes[escolhida];
      const certa = opcoes.find((x) => x.ok);
      botoes.forEach((b, j) => {
        if (opcoes[j].ok) b.classList.add('certa');
        else if (j === escolhida) b.classList.add('errada');
      });
      if (o.ok) anima.batida(botoes[escolhida], 1.03);
      else anima.tremor(botoes[escolhida]);
      const detalhe = o.ok
        ? `${o.por}${ex.exp ? `<p>${ex.exp}</p>` : ''}`
        : `<p><b>Por que não:</b> ${o.por}</p><p><b>Certa:</b> ${certa.t}. ${certa.por}</p>${ex.exp ? `<p>${ex.exp}</p>` : ''}`;
      return { certo: !!o.ok, detalhe, resposta: o.t, gabarito: certa.t };
    },
  };
}

function renderFill(ex, area) {
  const input = el(`<input class="fill-input" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(ex.placeholder || 'sua resposta')}">`);
  area.append(input);
  setTimeout(() => input.focus(), 50);
  input.addEventListener('input', () => area.dispatchEvent(new CustomEvent('pronto')));
  return {
    pronto: () => input.value.trim().length > 0,
    async corrigir() {
      input.disabled = true;
      const r = normalizar(input.value);
      const certo = ex.answers.some((a) => normalizar(a) === r);
      input.classList.add(certo ? 'certa' : 'errada');
      if (certo) anima.batida(input, 1.03);
      else anima.tremor(input);
      const detalhe = `${certo ? '' : `<p><b>Resposta:</b> <code>${esc(ex.answers[0])}</code></p>`}${ex.exp ? `<p>${ex.exp}</p>` : ''}`;
      return { certo, detalhe, resposta: input.value, gabarito: ex.answers[0] };
    },
  };
}

function renderOrder(ex, area) {
  let banco = embaralhar(ex.pieces.map((p, i) => ({ p, i })));
  if (banco.every((x, k) => x.i === k)) banco = banco.reverse();
  const escolhidas = [];
  const caixa = el('<div class="ord"><div class="ord-resposta"></div><div class="ord-banco"></div></div>');
  area.append(caixa);
  const resp = caixa.querySelector('.ord-resposta');
  const bnc = caixa.querySelector('.ord-banco');
  let travado = false;
  const pecas = () => [...caixa.querySelectorAll('.ord-peca')];
  // A peça "voa" entre o banco e a resposta (FLIP).
  const mover = (de, para, k) => {
    if (travado) return;
    sons.toque();
    anima.flip(pecas, () => {
      para.push(de.splice(k, 1)[0]);
      desenhar();
    });
  };
  const desenhar = () => {
    resp.innerHTML = escolhidas.length ? '' : '<span class="ord-vazio">Toque nas peças abaixo, na ordem certa</span>';
    escolhidas.forEach((x, k) => {
      const b = el(`<button class="ord-peca" data-flip="${x.i}">${esc(x.p)}</button>`);
      b.addEventListener('click', () => mover(escolhidas, banco, k));
      resp.append(b);
    });
    bnc.innerHTML = '';
    banco.forEach((x, k) => {
      const b = el(`<button class="ord-peca" data-flip="${x.i}">${esc(x.p)}</button>`);
      b.addEventListener('click', () => mover(banco, escolhidas, k));
      bnc.append(b);
    });
    area.dispatchEvent(new CustomEvent('pronto'));
  };
  desenhar();
  return {
    pronto: () => banco.length === 0,
    async corrigir() {
      travado = true;
      const certo = escolhidas.every((x, k) => x.i === k);
      resp.classList.add(certo ? 'certa' : 'errada');
      if (certo) anima.cascata(resp.querySelectorAll('.ord-peca'), { passo: 50, duracao: 300 });
      else anima.tremor(resp);
      const detalhe = `${certo ? '' : `<p><b>Ordem certa:</b></p><ol class="ord-gabarito">${ex.pieces.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>`}${ex.exp ? `<p>${ex.exp}</p>` : ''}`;
      return { certo, detalhe, resposta: escolhidas.map((x) => x.p).join(' → '), gabarito: ex.pieces.join(' → ') };
    },
  };
}

function renderSql(ex, area, { simulado }) {
  const caixa = el(`<div class="sql">
    <textarea class="sql-editor" spellcheck="false" autocapitalize="off"></textarea>
    <div class="sql-acoes">
      <button class="btn-sec" data-a="executar" title="Ctrl+Enter">▶ Executar <kbd>Ctrl+Enter</kbd></button>
      <button class="btn-sec" data-a="tabelas">Tabelas</button>
      ${ex.hint && !simulado ? '<button class="btn-sec" data-a="dica">Dica</button>' : ''}
      ${simulado ? '' : '<button class="btn-sec" data-a="esperado">Resultado esperado</button>'}
      ${simulado ? '' : '<button class="btn-sec escondido" data-a="resposta">Ver resposta</button>'}
      <button class="btn-sec" data-a="restaurar" title="Volta o código inicial">↺</button>
    </div>
    <div class="sql-dica escondido"></div>
    ${ex.setup ? `<details class="sql-detalhe"><summary>Preparo que roda antes do seu código</summary><pre><code>${esc(ex.setup)}</code></pre></details>` : ''}
    ${ex.check && !simulado ? `<details class="sql-detalhe"><summary>Como este exercício é corrigido</summary><p>Depois do seu código, o app roda a conferência abaixo e compara a saída dela com a do gabarito.</p><pre><code>${esc(ex.check)}</code></pre></details>` : ''}
    <div class="sql-saida"></div>
  </div>`);
  area.append(caixa);
  const ta = caixa.querySelector('textarea');
  const saida = caixa.querySelector('.sql-saida');
  ta.value = ex.starter || '';
  let rodando = false;

  const executar = async () => {
    if (rodando) return;
    rodando = true;
    saida.innerHTML = '<div class="carregando"><span class="pontos"><i></i><i></i><i></i></span>Executando no PostgreSQL…</div>';
    const r = await ctx.motor.executar(ta.value, ex.setup);
    rodando = false;
    if (!r.ok) { saida.innerHTML = erroHtml(r.erro); return; }
    const tabelas = r.resultados.length ? r.resultados : [];
    saida.innerHTML = tabelas.length
      ? tabelas.map((t, i) => tabelaHtml(t, { titulo: tabelas.length > 1 ? `Comando ${i + 1}` : 'Seu resultado' })).join('')
      : '<div class="res-comando">Nada a mostrar.</div>';
  };
  prepararEditor(ta, executar);
  ta.addEventListener('input', () => area.dispatchEvent(new CustomEvent('pronto')));

  caixa.querySelector('.sql-acoes').addEventListener('click', async (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    if (a === 'executar') executar();
    if (a === 'tabelas') abrirTabelas();
    if (a === 'restaurar') { ta.value = ex.starter || ''; ta.dispatchEvent(new Event('input')); }
    if (a === 'dica') {
      const d = caixa.querySelector('.sql-dica');
      d.innerHTML = `${balao('dica')}<div class="dica-texto-sql">💡 ${esc(ex.hint)}</div>`;
      d.classList.toggle('escondido');
    }
    if (a === 'esperado') {
      saida.innerHTML = '<div class="carregando"><span class="pontos"><i></i><i></i><i></i></span>Rodando o gabarito…</div>';
      const g = await ctx.motor.gabarito(ex);
      saida.innerHTML = balao('esperado', 'deboche') + (g.ok ? tabelaHtml(g.ultima, { titulo: ex.check ? 'Saída esperada da conferência' : 'Resultado esperado' }) : erroHtml(g.erro));
    }
    if (a === 'resposta') {
      saida.innerHTML = `${balao('resposta')}<div class="res-titulo">Uma resposta possível</div><pre class="sql-gabarito"><code>${esc(ex.solution)}</code></pre>
        <button class="btn-sec" data-a="usar">Copiar para o editor</button>`;
      saida.querySelector('[data-a=usar]').addEventListener('click', () => { ta.value = ex.solution; ta.dispatchEvent(new Event('input')); });
    }
  });

  return {
    sql: true,
    focar: () => ta.focus(),
    pronto: () => ta.value.trim().length > 0,
    liberarResposta: () => caixa.querySelector('[data-a=resposta]')?.classList.remove('escondido'),
    async corrigir() {
      saida.innerHTML = '<div class="carregando"><span class="pontos"><i></i><i></i><i></i></span>Corrigindo no PostgreSQL…</div>';
      const r = await ctx.motor.corrigir(ex, ta.value);
      if (r.certo) {
        saida.innerHTML = tabelaHtml(r.obtido, { titulo: 'Seu resultado (igual ao esperado)' });
        return { certo: true, detalhe: ex.exp ? `<p>${ex.exp}</p>` : '', resposta: ta.value };
      }
      let detalhe = '';
      if (r.erro) {
        saida.innerHTML = erroHtml(r.erro) + (r.etapaComErro === 'conferencia' ? '<p class="nota">O erro aconteceu na conferência, depois do seu código: algo que ela precisa (tabela, coluna, function, trigger) não ficou como o enunciado pede.</p>' : '');
        detalhe = `<p>${esc(fala('sqlErro'))}</p>`;
      } else {
        saida.innerHTML = `<div class="comparar">${tabelaHtml(r.obtido, { titulo: 'Seu resultado' })}${tabelaHtml(r.esperado, { titulo: 'Esperado' })}</div>`;
        detalhe = `<p>${esc(r.motivo || 'O resultado não bate com o esperado.')}</p>`;
      }
      return { certo: false, detalhe, resposta: ta.value, gabarito: ex.solution };
    },
  };
}

function abrirTabelas() {
  const painel = document.getElementById('painel-tabelas');
  painel.classList.add('aberto');
}

// ---------- sessão ----------

export function iniciarSessao({ titulo, exercicios, modo = 'licao', idLicao = null, secao = null, aoTerminar }) {
  sons.configurarSom(estado.get().som);
  const raiz = document.getElementById('sessao');
  // simulado e teste de seção: sem dica nem correção durante, gabarito comentado no fim
  const simulado = modo === 'simulado' || modo === 'teste';
  const fila = exercicios.map((ex) => ({ ex, refeito: false }));
  const resultados = new Map(); // id -> { certo (1ª tentativa), resposta, gabarito, detalhe }
  const inicio = Date.now();
  let pos = 0;
  let xpSessao = 0;
  let atual = null;
  let fase = 'responder'; // responder | feedback
  let tentativasSql = 0;
  let seguidas = 0; // acertos de primeira em sequência (combo)
  let trocando = false;

  raiz.innerHTML = '';
  raiz.classList.add('aberta');
  document.body.classList.add('em-sessao');
  // A tela de trás não pode receber foco nem Enter enquanto a sessão está aberta.
  const fundo = ['.topo', '#abas', '#conteudo'].map((s) => document.querySelector(s));
  fundo.forEach((n) => { n.inert = true; });
  document.activeElement?.blur?.();

  const casca = el(`<div class="sessao-casca">
    <header class="sessao-topo">
      <button class="icone" data-a="sair" aria-label="Sair">✕</button>
      <div class="barra"><div class="barra-cheia"></div><div class="combo"></div></div>
      <span class="sessao-contador"></span>
    </header>
    <div class="sessao-sair escondido">Sair agora? O que você respondeu já conta para a revisão. <button class="btn-sec" data-a="confirmar-sair">Sair</button><button class="btn" data-a="ficar">Continuar</button></div>
    <main class="sessao-corpo"></main>
    <footer class="sessao-rodape">
      <div class="feedback"></div>
      <div class="rodape-botoes">
        <button class="btn-sec escondido" data-a="pular">Continuar mesmo assim</button>
        <button class="btn" data-a="principal" disabled>Verificar</button>
      </div>
    </footer>
  </div>`);
  raiz.append(casca);
  if (!anima.reduzMovimento()) {
    casca.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 400, easing: anima.EASE_SAIDA });
  }
  const corpo = casca.querySelector('.sessao-corpo');
  const rodape = casca.querySelector('.sessao-rodape');
  const feedback = casca.querySelector('.feedback');
  const btn = casca.querySelector('[data-a=principal]');
  const btnPular = casca.querySelector('[data-a=pular]');

  const total = () => fila.length;
  const atualizarBarra = () => {
    casca.querySelector('.barra-cheia').style.width = `${(pos / total()) * 100}%`;
    casca.querySelector('.sessao-contador').textContent = `${Math.min(pos + 1, total())}/${total()}`;
  };

  async function mostrar() {
    if (pos >= fila.length) return terminar();
    trocando = true;
    fase = 'responder';
    tentativasSql = 0;
    atualizarBarra();
    rodape.className = 'sessao-rodape';
    feedback.innerHTML = '';
    btnPular.classList.add('escondido');
    btn.textContent = simulado ? 'Responder' : 'Verificar';
    btn.disabled = true;
    await anima.trocar(corpo, renderizarExercicio);
    trocando = false;
  }

  function renderizarExercicio() {
    const { ex, refeito } = fila[pos];
    const conceito = ctx.conceitos.get(ex.concept);
    const unidade = ctx.unidades.find((u) => u.id === ctx.unidadeDoExercicio.get(ex.id));
    corpo.innerHTML = `<div class="ex-cabeca"><span class="ex-tipo">${NOME_TIPO[ex.type]}</span>
        <span class="ex-conceito" style="--cor:${unidade?.cor || '#888'}">${esc(unidade?.titulo || '')} · ${esc(conceito?.nome || ex.concept)}</span>
        ${refeito ? '<span class="ex-refeito">de novo</span>' : ''}</div>
      <div class="ex-enunciado">${ex.prompt}</div>
      ${ex.code ? `<pre class="ex-codigo"><code>${esc(ex.code)}</code></pre>` : ''}
      <div class="ex-area"></div>`;
    const area = corpo.querySelector('.ex-area');
    const render = { mc: renderMc, fill: renderFill, order: renderOrder, sql: renderSql }[ex.type];
    atual = render(ex, area, { simulado });
    area.addEventListener('pronto', () => { if (fase === 'responder') btn.disabled = !atual.pronto(); });
    corpo.scrollTop = 0;
  }

  async function verificar() {
    const { ex, refeito } = fila[pos];
    btn.disabled = true;
    const r = await atual.corrigir();
    const primeira = !resultados.has(ex.id);
    if (primeira) {
      resultados.set(ex.id, r);
      estado.registrarResposta(ex, r.certo);
    }
    if (r.certo) xpSessao += primeira && !refeito && tentativasSql === 0 ? 10 : 5;
    estado.salvar();
    if (primeira) seguidas = r.certo ? seguidas + 1 : 0;

    if (simulado) {
      sons.toque();
      pos += 1;
      return mostrar();
    }

    if (r.certo) sons.acerto();
    else sons.erro();

    fase = 'feedback';
    rodape.className = `sessao-rodape ${r.certo ? 'ok' : 'erro'}`;
    feedback.innerHTML = `<div class="fb-pacheco">${svg(r.certo ? 'feliz' : Math.random() < 0.5 ? 'deboche' : 'triste')}</div>
      <div class="fb-texto"><div class="fb-titulo">${esc(fala(r.certo ? 'acerto' : 'erro'))}</div>
      <div class="fb-detalhe">${r.detalhe || ''}</div></div>`;
    anima.subir(feedback, 360);
    anima.pop(feedback.querySelector('.fb-pacheco'), { de: 0.3, duracao: 480, atraso: 60 });
    anima.batida(feedback.querySelector('.fb-titulo'), 1.06, 380);
    if (r.certo) {
      const cheia = casca.querySelector('.barra-cheia');
      cheia.classList.remove('brilha');
      void cheia.offsetWidth; // reinicia a animação do brilho
      cheia.classList.add('brilha');
      if (primeira && seguidas >= 3) mostrarCombo(seguidas);
    }

    if (!r.certo && ex.type === 'sql') {
      tentativasSql += 1;
      atual.liberarResposta();
      btn.textContent = 'Tentar de novo';
      btnPular.classList.remove('escondido');
    } else {
      if (!r.certo && !refeito) fila.push({ ex, refeito: true });
      btn.textContent = 'Continuar';
    }
    btn.disabled = false;
    btn.focus();
  }

  function mostrarCombo(n) {
    const combo = casca.querySelector('.combo');
    combo.textContent = `🔥 ${n} seguidas!`;
    combo.classList.remove('ativo');
    void combo.offsetWidth;
    combo.classList.add('ativo');
    setTimeout(() => sons.combo(), 250);
  }

  function avancar() {
    if (trocando) return;
    pos += 1;
    mostrar();
  }

  function terminar() {
    const lista = [...resultados.entries()];
    const acertos = lista.filter(([, r]) => r.certo).length;
    const taxa = lista.length ? acertos / lista.length : 0;
    if (modo === 'licao') {
      xpSessao += 5 + (taxa === 1 ? 5 : 0);
      estado.concluirLicao(idLicao, taxa);
    }
    estado.ganharXp(xpSessao);
    estado.marcarDiaAtivo();
    let passouTeste = null;
    if (modo === 'teste') passouTeste = estado.registrarTesteSecao(secao.id, secao.idsLicoes, taxa);
    if (modo === 'simulado') {
      const porUnidade = {};
      for (const [id, r] of lista) {
        const u = ctx.unidadeDoExercicio.get(id);
        porUnidade[u] = porUnidade[u] || { acertos: 0, total: 0 };
        porUnidade[u].total += 1;
        if (r.certo) porUnidade[u].acertos += 1;
      }
      estado.registrarSimulado({ at: Date.now(), acertos, total: lista.length, porUnidade });
    }
    estado.salvar();
    const estrelas = taxa >= 0.9 ? 3 : taxa >= 0.7 ? 2 : 1;
    const minutos = Math.max(1, Math.round((Date.now() - inicio) / 60000));
    casca.querySelector('.barra-cheia').style.width = '100%';
    rodape.className = 'sessao-rodape';
    feedback.innerHTML = '';
    btnPular.classList.add('escondido');
    btn.textContent = modo === 'teste' && passouTeste ? 'Ir para a próxima seção' : 'Voltar à trilha';
    btn.disabled = false;
    fase = 'fim';
    const conceitosTocados = [...new Set(lista.map(([id]) => ctx.exercicios.get(id).concept))];
    const nomeEstado = { aprendendo: 'aprendendo', praticado: 'praticado', dominado: 'dominado' };
    corpo.innerHTML = `<div class="fim">
      <div class="fim-pacheco">${svg(taxa >= 0.7 ? 'festa' : 'pensando', 'pulando')}</div>
      <h2>${esc(tituloDoFim(passouTeste))}</h2>
      <p class="fim-fala">${esc(falaDoFim(taxa, passouTeste))}</p>
      <div class="fim-cards">
        <div class="fim-card"><b data-contar="${Math.round(taxa * 100)}" data-suf="%">${Math.round(taxa * 100)}%</b><span>acerto de 1ª</span></div>
        <div class="fim-card xp"><b data-contar="${xpSessao}" data-pre="+">+${xpSessao}</b><span>XP</span></div>
        <div class="fim-card"><b>${minutos} min</b><span>tempo</span></div>
        ${modo === 'licao' ? `<div class="fim-card"><b class="estrelas">${[0, 1, 2].map((k) => `<span class="estrela ${k < estrelas ? 'acesa' : 'apagada'}">★</span>`).join('')}</b><span>estrelas</span></div>` : ''}
      </div>
      <div class="fim-conceitos">${conceitosTocados
        .map((c) => {
          const reg = estado.get().masteryByConcept[c];
          return `<span class="chip estado-${reg?.state}">${esc(ctx.conceitos.get(c)?.nome || c)} · ${nomeEstado[reg?.state] || ''}</span>`;
        })
        .join('')}</div>
      ${simulado ? revisaoDoSimulado(lista) : ''}
    </div>`;
    animarFim(taxa);
  }

  function tituloDoFim(passou) {
    if (modo === 'teste') return passou ? `Seção "${secao.titulo}" concluída!` : 'Ainda não deu para pular';
    if (modo === 'simulado') return 'Simulado concluído';
    return titulo;
  }

  function falaDoFim(taxa, passou) {
    if (modo === 'teste') {
      return passou
        ? 'Passou. Tá, você sabia. Podia ter avisado antes, né? Marquei a seção inteira como concluída. E o que você errou eu guardei. Pra revisão. Com carinho.'
        : `Precisava de 80%, você fez ${Math.round(taxa * 100)}%. Achou que ia pular, né? Que fofo. Faz as lições, eu te espero lá. Eu sempre espero.`;
    }
    return fala(taxa >= 0.7 ? 'fim' : 'fimRuim');
  }

  function animarFim(taxa) {
    sons.fim(taxa >= 0.7);
    const fim = corpo.querySelector('.fim');
    anima.entrarDeLado(corpo, 60);
    anima.pop(fim.querySelector('.fim-pacheco'), { de: 0.2, duracao: 600 });
    anima.cascata([fim.querySelector('h2'), fim.querySelector('.fim-fala')], { inicio: 150 });
    anima.cascata(fim.querySelectorAll('.fim-card'), { inicio: 300, passo: 90 });
    fim.querySelectorAll('[data-contar]').forEach((b) => {
      anima.contarAte(b, Number(b.dataset.contar), { prefixo: b.dataset.pre || '', sufixo: b.dataset.suf || '', atraso: 350, duracao: 1000 });
    });
    fim.querySelectorAll('.estrela.acesa').forEach((s, k) => anima.pop(s, { de: 0, duracao: 450, atraso: 800 + k * 220 }));
    anima.cascata(fim.querySelectorAll('.fim-conceitos .chip, .sim-item'), { inicio: 700, passo: 40 });
    if (taxa >= 0.7) setTimeout(() => anima.confete(fim.querySelector('.fim-pacheco')), 450);
  }

  function revisaoDoSimulado(lista) {
    return `<div class="sim-revisao"><h3>Revisão das questões</h3>${lista
      .map(([id, r], i) => {
        const ex = ctx.exercicios.get(id);
        return `<details class="sim-item ${r.certo ? 'ok' : 'erro'}"><summary><span>${r.certo ? '✔' : '✘'}</span> ${i + 1}. ${ex.prompt.replace(/<[^>]+>/g, '').slice(0, 110)}…</summary>
          <div class="sim-corpo">${ex.code ? `<pre class="ex-codigo"><code>${esc(ex.code)}</code></pre>` : ''}
          ${r.certo ? '' : `<p><b>Sua resposta:</b></p><pre class="sim-resp">${esc(r.resposta)}</pre>`}
          <p><b>Gabarito:</b></p><pre class="sim-resp">${esc(r.gabarito || ex.solution || '')}</pre>
          ${r.detalhe && ex.type !== 'sql' ? `<div class="fb-detalhe">${r.detalhe}</div>` : ''}</div></details>`;
      })
      .join('')}</div>`;
  }

  async function fechar() {
    if (!anima.reduzMovimento()) {
      await casca.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(24px)' }],
        { duration: 220, easing: anima.EASE_ENTRA, fill: 'forwards' }).finished.catch(() => {});
    }
    raiz.classList.remove('aberta');
    document.body.classList.remove('em-sessao');
    fundo.forEach((n) => { n.inert = false; });
    raiz.innerHTML = '';
    document.removeEventListener('keydown', teclado);
    aoTerminar && aoTerminar();
  }

  btn.addEventListener('click', () => {
    if (fase === 'responder') return verificar();
    if (fase === 'fim') return fechar();
    const { ex } = fila[pos];
    if (ex.type === 'sql' && rodape.classList.contains('erro')) {
      // tentar de novo: volta ao editor
      fase = 'responder';
      rodape.className = 'sessao-rodape';
      feedback.innerHTML = '';
      btnPular.classList.add('escondido');
      btn.textContent = 'Verificar';
      btn.disabled = !atual.pronto();
      atual.focar();
      return;
    }
    avancar();
  });
  btnPular.addEventListener('click', avancar);
  casca.querySelector('[data-a=sair]').addEventListener('click', () => {
    if (fase === 'fim' || resultados.size === 0) return fechar();
    casca.querySelector('.sessao-sair').classList.toggle('escondido');
  });
  casca.querySelector('[data-a=ficar]').addEventListener('click', () => casca.querySelector('.sessao-sair').classList.add('escondido'));
  casca.querySelector('[data-a=confirmar-sair]').addEventListener('click', () => {
    estado.marcarDiaAtivo();
    estado.ganharXp(xpSessao);
    estado.salvar();
    fechar();
  });

  function teclado(e) {
    if (e.target.tagName === 'TEXTAREA') return;
    if (fase === 'responder' && atual && atual.tecla && e.target.tagName !== 'INPUT' && atual.tecla(e)) return;
    if (e.key === 'Enter' && !btn.disabled) {
      const botaoDaSessao = e.target.tagName === 'BUTTON' && e.target !== btn && raiz.contains(e.target);
      if (botaoDaSessao) return;
      e.preventDefault();
      btn.click();
    }
    if (e.key === 'Escape') document.getElementById('painel-tabelas').classList.remove('aberto');
  }
  document.addEventListener('keydown', teclado);

  mostrar();
}
