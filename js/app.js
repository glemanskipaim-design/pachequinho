import { PGlite } from '../node_modules/@electric-sql/pglite/dist/index.js';
import { criarMotor } from './motor-sql.js';
import { SECOES, UNIDADES, indexar } from './conteudo/index.js';
import { esc, el, embaralhar, tabelaHtml, erroHtml, prepararEditor, formatarDuracao } from './ui.js';
import { svg, fala } from './pachequinho.js';
import { svgAvatar } from './avatar.js';
import { abrirEditorAvatar } from './editor-avatar.js';
import * as pwa from './pwa.js';
import * as nuvem from './nuvem.js';
import { telaAmigos } from './amigos.js';
import { configurar, iniciarSessao } from './sessao.js';
import * as estado from './estado.js';
import * as anima from './anima.js';
import * as sons from './sons.js';
import * as voz from './voz.js';

const { exercicios, conceitos, unidadeDoExercicio, secaoDaUnidade, numeroDaUnidade } = indexar();
const todasLicoes = UNIDADES.flatMap((u) => u.licoes.map((l) => ({ ...l, unidade: u })));
const TESTE_QUESTOES = 12;
const TESTE_MAX_SQL = 3;
let motor = null;
let aba = 'trilha';

const $ = (sel) => document.querySelector(sel);
const rotuloUnidade = (u) => `Seção ${secaoDaUnidade.get(u.id).numero} · Unidade ${numeroDaUnidade.get(u.id)}`;

// ---------- cabeçalho ----------

function desenharTopo() {
  const xpHoje = estado.xpHoje();
  const pct = Math.min(1, xpHoje / estado.META_DIARIA);
  const vencidos = estado.conceitosVencidos().length;
  const erros = estado.errosAbertos().length;
  const som = estado.get().som;
  $('#stats').innerHTML = `
    <button class="stat avatar-topo" data-a="avatar" title="Editar avatar" aria-label="Editar avatar">${svgAvatar(estado.get().avatar, { tamanho: 30 })}</button>
    <span class="stat" title="Dias seguidos estudando">🔥 <b>${estado.sequencia()}</b></span>
    <span class="stat" title="XP total">⚡ <b>${estado.get().xp}</b></span>
    <span class="stat meta" title="Meta de hoje: ${estado.META_DIARIA} XP">
      <svg viewBox="0 0 36 36" class="anel"><circle cx="18" cy="18" r="15" class="anel-fundo"/><circle cx="18" cy="18" r="15" class="anel-cheio" style="stroke-dasharray:${(pct * 94.2).toFixed(1)} 94.2"/></svg>
      <b>${xpHoje}</b>/${estado.META_DIARIA}</span>
    <button class="stat som" data-a="som" title="${som ? 'Silenciar sons' : 'Ligar sons'}" aria-label="${som ? 'Silenciar sons' : 'Ligar sons'}">${som ? '🔊' : '🔇'}</button>`;
  $('#stats [data-a=avatar]').addEventListener('click', editarAvatar);
  $('#stats [data-a=som]').addEventListener('click', () => {
    const ligado = estado.alternarSom();
    sons.configurarSom(ligado);
    if (ligado) sons.acerto();
    desenharTopo();
  });
  document.querySelectorAll('#abas button').forEach((b) => {
    b.classList.toggle('ativa', b.dataset.aba === aba);
    const badge = b.dataset.aba === 'revisao' ? vencidos : b.dataset.aba === 'erros' ? erros : 0;
    b.querySelector('.badge')?.remove();
    if (badge) b.append(el(`<span class="badge">${badge}</span>`));
  });
}

function editarAvatar() {
  abrirEditorAvatar({
    atual: estado.get().avatar,
    aoSalvar: (cfg) => {
      estado.definirAvatar(cfg);
      if (aba === 'amigos') desenhar();
      else desenharTopo();
    },
  });
}

function mudarAba(nova) {
  aba = nova;
  desenhar();
}

function desenhar() {
  desenharTopo();
  const alvo = $('#conteudo');
  const telas = { trilha, revisao, simulado, erros, progresso, console: consoleSql, amigos };
  alvo.innerHTML = '';
  telas[aba](alvo);
  window.scrollTo({ top: 0 });
  anima.cascata(alvo.querySelectorAll('.cartao, .secao-topo, .unidade, .fim-cards, .legenda'), { passo: 55 });
}

// ---------- trilha ----------

function proximaLicao() {
  return todasLicoes.find((l) => !estado.get().licoes[l.id]?.concluida) || null;
}

const licoesDaSecao = (s) => s.unidades.flatMap((u) => u.licoes);
const secaoConcluida = (s) => licoesDaSecao(s).every((l) => estado.get().licoes[l.id]?.concluida);

function trilha(alvo) {
  const prox = proximaLicao();
  const vencidos = estado.conceitosVencidos();
  const tela = el(`<div class="trilha-tela">
    <aside class="lado">
      <div class="cartao pacheco-cartao">
        <div class="pacheco-grande">${svg(prox ? 'neutro' : 'festa', 'respirando')}</div>
        <div class="balao">${esc(boasVindas(prox, vencidos.length))}</div>
        ${prox ? `<button class="btn largo" data-licao="${prox.id}">${estado.get().ultimaLicao ? 'Continuar' : 'Começar'}: ${esc(prox.titulo)}</button>` : ''}
        ${vencidos.length ? `<button class="btn-sec largo" data-ir="revisao">Revisar ${vencidos.length} conceito(s) vencido(s)</button>` : ''}
      </div>
      <div class="cartao dica-cartao"><div class="dica-rotulo">Frase do Pachequinho</div><div class="dica-texto">“${esc(fala('slogans'))}”</div></div>
      <div class="cartao">
        <div class="dica-rotulo">Como funciona</div>
        <ul class="como">
          <li>Cada lição mistura teoria (escolha, lacuna, ordem) e prática (SQL de verdade num PostgreSQL dentro do navegador).</li>
          <li>Já sabe uma parte? Use <b>Pular com teste</b> no começo da seção: com 80% de acerto, ela fica concluída.</li>
          <li>Errou? A questão volta no fim da lição, e o conceito volta na <b>Revisão</b> em minutos.</li>
          <li>Um conceito só fica <b>dominado</b> acertando de novo depois de um intervalo (10 min, 1 h, 6 h…).</li>
        </ul>
      </div>
    </aside>
    <div class="caminho"></div>
  </div>`);
  const caminho = tela.querySelector('.caminho');
  SECOES.forEach((s, iSecao) => {
    const concluida = secaoConcluida(s);
    const teste = estado.get().testes[s.id];
    caminho.append(el(`<header class="secao-topo ${concluida ? 'concluida' : ''}">
      <div class="secao-num">Seção ${iSecao + 1}</div>
      <h2>${esc(s.titulo)}${concluida ? ' <span class="secao-ok">✓</span>' : ''}</h2>
      <p>${esc(s.descricao)}</p>
      ${concluida ? '' : `<button class="btn-pular" data-teste="${s.id}">⏩ Pular com teste</button>${teste && !teste.passou ? `<span class="secao-ultimo">último teste: ${Math.round(teste.taxa * 100)}%</span>` : ''}`}
    </header>`));
    for (const u of s.unidades) caminho.append(blocoUnidade(u, prox));
  });
  tela.addEventListener('click', (e) => {
    const lic = e.target.closest('[data-licao]');
    if (lic) return abrirLicao(lic.dataset.licao);
    const g = e.target.closest('[data-guia]');
    if (g) return abrirGuia(g.dataset.guia);
    const t = e.target.closest('[data-teste]');
    if (t) return abrirTesteSecao(t.dataset.teste);
    const ir = e.target.closest('[data-ir]');
    if (ir) return mudarAba(ir.dataset.ir);
  });
  alvo.append(tela);
  const alvoScroll = tela.querySelector('.no.proximo');
  if (alvoScroll && estado.get().ultimaLicao) setTimeout(() => alvoScroll.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
}

function blocoUnidade(u, prox) {
  const feitas = u.licoes.filter((l) => estado.get().licoes[l.id]?.concluida).length;
  const bloco = el(`<section class="unidade" style="--cor:${u.cor}">
    <header class="unidade-topo">
      <div><div class="unidade-enc">${esc(rotuloUnidade(u))}</div><h2>${esc(u.titulo)}</h2></div>
      <div class="unidade-acoes"><span class="unidade-conta">${feitas}/${u.licoes.length}</span><button class="btn-guia" data-guia="${u.id}">📖 Guia</button></div>
    </header>
    <div class="nos"></div>
  </section>`);
  const nos = bloco.querySelector('.nos');
  u.licoes.forEach((l, i) => {
    const reg = estado.get().licoes[l.id];
    const estrelas = reg ? (reg.melhor >= 0.9 ? 3 : reg.melhor >= 0.7 ? 2 : 1) : 0;
    const eProx = prox && prox.id === l.id;
    const deslocamento = [0, 60, 90, 60, 0, -60, -90, -60][i % 8];
    nos.append(el(`<div class="no-linha" style="--x:${deslocamento}px">
      <button class="no ${reg?.concluida ? 'feito' : ''} ${eProx ? 'proximo' : ''}" data-licao="${l.id}" title="${esc(l.titulo)}">
        <span class="no-icone">${reg?.concluida ? '✓' : i + 1}</span>
      </button>
      <div class="no-rotulo"><b>${esc(l.titulo)}</b><span>${l.exercicios.length} questões${estrelas ? ` · <span class="estrelas">${'★'.repeat(estrelas)}<span class="apagada">${'★'.repeat(3 - estrelas)}</span></span>` : ''}</span></div>
      ${eProx ? '<div class="no-comece">COMECE</div>' : ''}
    </div>`));
  });
  return bloco;
}

function boasVindas(prox, vencidos) {
  if (!estado.get().ultimaLicao && !Object.keys(estado.get().testes).length) {
    return 'Oi. Eu sou o Pachequinho e vou te ensinar banco de dados, queira você ou não. Acha que já sabe o começo? Que bonitinho. Mostra pra mim no "Pular com teste".';
  }
  if (vencidos >= 5) return `Tem ${vencidos} conceitos que você esqueceu. Eu não esqueci nenhum. Vamos revisar, juntinhos?`;
  if (!prox) return 'Terminou a trilha inteira. Achou que ia se livrar de mim? Agora é Revisão, Erros e Simulado. Pra sempre.';
  return `Próxima parada: ${prox.unidade.titulo}. Eu tô de olho. ${fala('slogans')}`;
}

function abrirLicao(id) {
  const l = todasLicoes.find((x) => x.id === id);
  iniciarSessao({ titulo: l.titulo, exercicios: l.exercicios, modo: 'licao', idLicao: l.id, aoTerminar: desenhar });
}

// Teste de pular seção: questões sorteadas de todas as unidades da seção, com poucas de SQL.
function montarTesteSecao(s) {
  const porUnidade = s.unidades.map((u) => embaralhar(u.licoes.flatMap((l) => l.exercicios)));
  const escolhidos = [];
  let sqls = 0;
  for (let i = 0; escolhidos.length < TESTE_QUESTOES && porUnidade.some((l) => l.length); i++) {
    const lista = porUnidade[i % porUnidade.length];
    while (lista.length) {
      const ex = lista.shift();
      if (ex.type === 'sql' && sqls >= TESTE_MAX_SQL) continue;
      if (ex.type === 'sql') sqls += 1;
      escolhidos.push(ex);
      break;
    }
  }
  return embaralhar(escolhidos);
}

function abrirTesteSecao(idSecao) {
  const s = SECOES.find((x) => x.id === idSecao);
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-caixa estreito" style="--cor:var(--azul)">
    <header><div><div class="unidade-enc">Pular com teste</div><h2>${esc(s.titulo)}</h2></div><button class="icone" data-fechar>✕</button></header>
    <div class="teste-intro">${svg('neutro')}<div>
      <p>${TESTE_QUESTOES} questões sorteadas de toda a seção, sem dica e sem correção na hora.</p>
      <p>Com <b>80% ou mais</b>, todas as lições da seção ficam concluídas. Se não der, nada se perde: é só fazer as lições.</p>
    </div></div>
    <div class="linha-botoes fim-direita"><button class="btn-sec" data-fechar>Agora não</button><button class="btn" data-comecar>Começar teste</button></div>
  </div>`;
  modal.classList.add('aberto');
  anima.pop(modal.querySelector('.modal-caixa'), { de: 0.94, duracao: 420 });
  modal.onclick = async (e) => {
    if (e.target === modal || e.target.closest('[data-fechar]')) return fecharModal();
    if (e.target.closest('[data-comecar]')) {
      await fecharModal();
      iniciarSessao({
        titulo: `Teste: ${s.titulo}`,
        exercicios: montarTesteSecao(s),
        modo: 'teste',
        secao: { id: s.id, titulo: s.titulo, idsLicoes: licoesDaSecao(s).map((l) => l.id) },
        aoTerminar: desenhar,
      });
    }
  };
}

function abrirGuia(idUnidade) {
  const u = UNIDADES.find((x) => x.id === idUnidade);
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-caixa" style="--cor:${u.cor}">
    <header><div><div class="unidade-enc">${esc(rotuloUnidade(u))}</div><h2>Guia: ${esc(u.titulo)}</h2></div><button class="icone" data-fechar>✕</button></header>
    <button class="btn-voz" data-a="voz">🔊 Ouvir o Pachequinho</button>
    <ul class="guia">${u.guia.map((g) => `<li>${g}</li>`).join('')}</ul>
    <div class="guia-pe"><div class="guia-pacheco">${svg('carinho')}</div><p>${esc(fala('guia'))}</p><button class="btn" data-primeira="${u.licoes[0].id}">Praticar ${esc(u.titulo)}</button></div>
  </div>`;
  modal.classList.add('aberto');
  anima.pop(modal.querySelector('.modal-caixa'), { de: 0.94, duracao: 420 });
  anima.cascata(modal.querySelectorAll('.guia li'), { inicio: 120, passo: 40, duracao: 360 });
  const itens = [...modal.querySelectorAll('.guia li')];
  const btnVoz = modal.querySelector('[data-a=voz]');
  const pe = modal.querySelector('.guia-pacheco');
  const pararLeitura = () => {
    voz.parar();
    itens.forEach((li) => li.classList.remove('lendo'));
    pe.classList.remove('falando');
    if (btnVoz) btnVoz.textContent = '🔊 Ouvir o Pachequinho';
  };
  btnVoz?.addEventListener('click', async () => {
    if (voz.estaFalando()) return pararLeitura();
    btnVoz.textContent = '⏹ Parar';
    pe.classList.add('falando');
    await voz.lerGuia(u.id, u.guia, {
      aoItem: (i) => {
        itens.forEach((li, k) => li.classList.toggle('lendo', k === i));
        if (i >= 0) itens[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      },
      aoFim: pararLeitura,
    });
  });
  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest('[data-fechar]')) { pararLeitura(); fecharModal(); }
    const p = e.target.closest('[data-primeira]');
    if (p) {
      pararLeitura();
      fecharModal();
      const pendente = u.licoes.find((l) => !estado.get().licoes[l.id]?.concluida) || u.licoes[0];
      abrirLicao(pendente.id);
    }
  };
}

async function fecharModal() {
  const modal = $('#modal');
  await anima.animar(modal, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in' });
  modal.classList.remove('aberto');
  modal.innerHTML = '';
}

// ---------- revisão ----------

function escolherParaConceitos(listaConceitos, maximo) {
  const st = estado.get();
  const porConceito = new Map();
  for (const ex of exercicios.values()) {
    if (!porConceito.has(ex.concept)) porConceito.set(ex.concept, []);
    porConceito.get(ex.concept).push(ex);
  }
  const escolhidos = [];
  let rodada = 0;
  while (escolhidos.length < maximo && rodada < 3) {
    for (const c of listaConceitos) {
      if (escolhidos.length >= maximo) break;
      const candidatos = (porConceito.get(c) || []).filter((e) => !escolhidos.includes(e));
      if (!candidatos.length) continue;
      candidatos.sort((a, b) => {
        const ra = st.exercicios[a.id] || {};
        const rb = st.exercicios[b.id] || {};
        const erroA = ra.erros && !ra.ultimoCerto ? 0 : 1;
        const erroB = rb.erros && !rb.ultimoCerto ? 0 : 1;
        return erroA - erroB || (ra.ultimoAt || 0) - (rb.ultimoAt || 0);
      });
      escolhidos.push(candidatos[0]);
    }
    rodada += 1;
  }
  return escolhidos;
}

function revisao(alvo) {
  const vencidos = estado.conceitosVencidos();
  const prox = estado.quandoProximaRevisao();
  const vistos = Object.keys(estado.get().masteryByConcept).length;
  const tela = el(`<div class="tela-estreita">
    <div class="cartao destaque">
      <div class="pacheco-medio">${svg(vencidos.length ? 'pensando' : 'feliz')}</div>
      <div>
        <h2>Revisão espaçada</h2>
        ${vencidos.length
          ? `<p>${vencidos.length} conceito(s) no ponto de revisar. Revisar na hora certa é o que faz o conteúdo ficar até o dia 1º.</p>
             <button class="btn" data-a="revisar">Revisar agora (${Math.min(12, Math.max(vencidos.length, 6))} questões)</button>`
          : vistos
            ? `<p>Nada vencido agora. ${prox ? `Próxima revisão em <b>${formatarDuracao(prox - Date.now())}</b>.` : ''} Enquanto isso, avance na trilha ou treine os erros.</p>`
            : '<p>A revisão começa depois das primeiras lições: os conceitos que você vê entram aqui no tempo certo.</p>'}
      </div>
    </div>
    ${vencidos.length ? `<div class="cartao"><div class="dica-rotulo">Vencidos</div><div class="chips">${vencidos
      .map((c) => `<span class="chip estado-${estado.get().masteryByConcept[c].state}">${esc(conceitos.get(c)?.nome || c)}</span>`)
      .join('')}</div></div>` : ''}
  </div>`);
  tela.querySelector('[data-a=revisar]')?.addEventListener('click', () => {
    const lista = escolherParaConceitos(vencidos, Math.min(12, Math.max(vencidos.length, 6)));
    iniciarSessao({ titulo: 'Revisão', exercicios: lista, modo: 'revisao', aoTerminar: desenhar });
  });
  alvo.append(tela);
}

// ---------- caderno de erros ----------

function erros(alvo) {
  const abertos = estado.errosAbertos().map((id) => exercicios.get(id)).filter(Boolean);
  const porUnidade = new Map();
  for (const ex of abertos) {
    const u = unidadeDoExercicio.get(ex.id);
    if (!porUnidade.has(u)) porUnidade.set(u, []);
    porUnidade.get(u).push(ex);
  }
  const tela = el(`<div class="tela-estreita">
    <div class="cartao destaque">
      <div class="pacheco-medio">${svg(abertos.length ? 'surpreso' : 'festa')}</div>
      <div><h2>Caderno de erros</h2>
      ${abertos.length
        ? `<p>${abertos.length} questão(ões) que você errou e ainda não acertou depois. Uma questão sai daqui quando você acerta de primeira.</p><button class="btn" data-a="treinar">Treinar os erros</button>`
        : '<p>Caderno limpo! Quando errar algo, a questão aparece aqui.</p>'}</div>
    </div>
    ${[...porUnidade.entries()].map(([uid, lista]) => {
      const u = UNIDADES.find((x) => x.id === uid);
      return `<div class="cartao" style="--cor:${u.cor}"><div class="dica-rotulo">${esc(rotuloUnidade(u))} · ${esc(u.titulo)}</div>
        <ul class="lista-erros">${lista.map((ex) => `<li><span class="chip">${esc(conceitos.get(ex.concept)?.nome)}</span> ${ex.prompt.replace(/<[^>]+>/g, '').slice(0, 120)}</li>`).join('')}</ul></div>`;
    }).join('')}
  </div>`);
  tela.querySelector('[data-a=treinar]')?.addEventListener('click', () => {
    iniciarSessao({ titulo: 'Treino de erros', exercicios: embaralhar(abertos).slice(0, 15), modo: 'erros', aoTerminar: desenhar });
  });
  alvo.append(tela);
}

// ---------- simulado ----------

function montarSimulado(total = 20) {
  const porUnidade = UNIDADES.map((u) => embaralhar(u.licoes.flatMap((l) => l.exercicios)));
  const escolhidos = [];
  let sqls = 0;
  let i = 0;
  while (escolhidos.length < total && porUnidade.some((l) => l.length)) {
    const lista = porUnidade[i % porUnidade.length];
    i += 1;
    while (lista.length) {
      const ex = lista.shift();
      if (ex.type === 'sql' && sqls >= 6) continue;
      if (ex.type === 'sql') sqls += 1;
      escolhidos.push(ex);
      break;
    }
  }
  return embaralhar(escolhidos);
}

function simulado(alvo) {
  const hist = estado.get().simulados.slice(-5).reverse();
  const tela = el(`<div class="tela-estreita">
    <div class="cartao destaque">
      <div class="pacheco-medio">${svg('neutro')}</div>
      <div><h2>Simulado geral</h2>
        <p>20 questões sorteadas de todas as unidades (até 6 de SQL), sem dica e sem correção na hora. No fim, você vê o resultado por unidade e o gabarito comentado.</p>
        <button class="btn" data-a="iniciar">Começar simulado</button></div>
    </div>
    ${hist.length ? `<div class="cartao"><div class="dica-rotulo">Últimos simulados</div>${hist.map((s) => `
      <div class="sim-hist"><b>${Math.round((s.acertos / s.total) * 100)}%</b> <span>${s.acertos}/${s.total} · ${new Date(s.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
      <div class="sim-unidades">${Object.entries(s.porUnidade).map(([uid, v]) => {
        const u = UNIDADES.find((x) => x.id === uid);
        return `<span class="chip" style="--cor:${u?.cor}" title="${esc(u?.titulo)}">${esc(u?.titulo || uid)}: ${v.acertos}/${v.total}</span>`;
      }).join('')}</div></div>`).join('')}</div>` : ''}
  </div>`);
  tela.querySelector('[data-a=iniciar]').addEventListener('click', () => {
    iniciarSessao({ titulo: 'Simulado', exercicios: montarSimulado(), modo: 'simulado', aoTerminar: desenhar });
  });
  alvo.append(tela);
}

// ---------- progresso ----------

function progresso(alvo) {
  const st = estado.get();
  const rotulo = { 'nao-introduzido': 'não visto', aprendendo: 'aprendendo', praticado: 'praticado', dominado: 'dominado' };
  const licoesFeitas = Object.values(st.licoes).filter((l) => l.concluida).length;
  const resp = Object.values(st.exercicios);
  const totResp = resp.reduce((s, r) => s + r.vistos, 0);
  const totAcer = resp.reduce((s, r) => s + r.acertos, 0);
  const tela = el(`<div class="tela-estreita">
    <div class="fim-cards largos">
      <div class="fim-card"><b>${licoesFeitas}/${todasLicoes.length}</b><span>lições</span></div>
      <div class="fim-card"><b>${totResp ? Math.round((totAcer / totResp) * 100) : 0}%</b><span>acerto geral</span></div>
      <div class="fim-card"><b>${Object.values(st.masteryByConcept).filter((r) => r.state === 'dominado').length}/${conceitos.size}</b><span>conceitos dominados</span></div>
      <div class="fim-card"><b>${st.xp}</b><span>XP</span></div>
    </div>
    <div class="legenda"><span class="chip estado-nao-introduzido">não visto</span><span class="chip estado-aprendendo">aprendendo</span><span class="chip estado-praticado">praticado</span><span class="chip estado-dominado">dominado</span></div>
    ${UNIDADES.map((u) => `<div class="cartao" style="--cor:${u.cor}"><div class="dica-rotulo">${esc(rotuloUnidade(u))} · ${esc(u.titulo)}</div>
      <div class="chips">${Object.entries(u.conceitos).map(([id, nome]) => {
        const r = st.masteryByConcept[id];
        const s = r?.state || 'nao-introduzido';
        return `<span class="chip estado-${s}" title="${rotulo[s]}${r ? ` · ${r.correct}/${r.seen} acertos` : ''}">${esc(nome)}</span>`;
      }).join('')}</div></div>`).join('')}
    ${cartaoInstalar()}
    <div class="cartao">
      <div class="dica-rotulo">Backup do progresso</div>
      <p class="nota">O progresso fica salvo neste navegador. Exporte para levar a outro navegador ou guardar.</p>
      <div class="linha-botoes">
        <button class="btn-sec" data-a="exportar">Exportar</button>
        <label class="btn-sec">Importar<input type="file" accept=".json" hidden data-a="importar"></label>
        <button class="btn-sec perigo" data-a="zerar">Zerar progresso</button>
      </div>
      <div class="zerar-confirma escondido">Apagar todo o progresso? <button class="btn-sec perigo" data-a="zerar-sim">Sim, apagar</button><button class="btn-sec" data-a="zerar-nao">Não</button></div>
      <div class="msg-backup nota"></div>
    </div>
  </div>`);
  tela.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'exportar') {
      const blob = new Blob([estado.exportar()], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `pachequinho-progresso-${estado.hoje()}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    }
    if (a === 'instalar') pwa.instalar();
    if (a === 'zerar') tela.querySelector('.zerar-confirma').classList.remove('escondido');
    if (a === 'zerar-nao') tela.querySelector('.zerar-confirma').classList.add('escondido');
    if (a === 'zerar-sim') { estado.zerar(); desenhar(); }
  });
  tela.querySelector('[data-a=importar]').addEventListener('change', async (e) => {
    const arq = e.target.files[0];
    if (!arq) return;
    try {
      estado.importar(await arq.text());
      desenhar();
    } catch (err) {
      tela.querySelector('.msg-backup').textContent = err.message;
    }
  });
  alvo.append(tela);
}

function cartaoInstalar() {
  if (pwa.instalado()) return '';
  const botao = pwa.podeInstalar()
    ? '<button class="btn" data-a="instalar">Instalar o Pachequinho</button>'
    : '<p class="nota">No Chrome ou no Edge: menu ⋮ → <b>Transmitir, salvar e compartilhar</b> → <b>Instalar página como app</b> (ou o ícone de instalar na barra de endereço).</p>';
  return `<div class="cartao">
      <div class="dica-rotulo">Instalar como app</div>
      <p class="nota">Vira um aplicativo com ícone próprio, abre em janela separada e funciona sem internet (o ranking precisa de internet).</p>
      ${botao}
    </div>`;
}

// ---------- amigos (nuvem) ----------

function amigos(alvo) {
  telaAmigos(alvo, { estado, abrirEditor: editarAvatar, aoEntrar: puxarDaNuvem, redesenhar: desenhar });
}

// Junta o progresso da conta com o deste navegador e já devolve o resultado para a nuvem.
async function puxarDaNuvem() {
  const mesclado = await nuvem.puxarEMesclar(estado.get());
  estado.substituir(mesclado);
  sons.configurarSom(estado.get().som);
  // envia já (sem esperar o agendamento), para o ranking mostrar o XP certo na primeira tela
  await nuvem.enviar(estado.get(), estado.sequencia()).catch(() => {});
  desenhar();
}

function ligarNuvem() {
  if (!nuvem.configurada()) return;
  estado.aoSalvar(() => nuvem.agendarEnvio(estado.get, estado.sequencia));
  if (!nuvem.temSessaoSalva()) return;
  nuvem.usuarioAtual()
    .then((perfil) => perfil && puxarDaNuvem())
    .catch(() => { /* offline: continua local e sincroniza no próximo salvamento */ });
}

// ---------- console SQL ----------

let historicoConsole = "SELECT l.titulo, e.nome AS editora\nFROM livro l\nJOIN editora e ON e.id_editora = l.id_editora\nORDER BY l.titulo;";

function consoleSql(alvo) {
  const tela = el(`<div class="console-tela">
    <div class="cartao">
      <div class="console-topo"><div><h2>Console SQL</h2><p class="nota">Um PostgreSQL de verdade com o banco da biblioteca. Pode testar qualquer coisa: o que você mudar fica até clicar em "Resetar banco".</p></div>
      <div class="linha-botoes"><button class="btn" data-a="rodar">▶ Executar <kbd>Ctrl+Enter</kbd></button><button class="btn-sec" data-a="tabelas">Tabelas</button><button class="btn-sec" data-a="resetar">Resetar banco</button></div></div>
      <textarea class="sql-editor" spellcheck="false"></textarea>
      <div class="sql-saida"></div>
    </div>
  </div>`);
  const ta = tela.querySelector('textarea');
  const saida = tela.querySelector('.sql-saida');
  ta.value = historicoConsole;
  const rodar = async () => {
    historicoConsole = ta.value;
    saida.innerHTML = '<div class="carregando"><span class="pontos"><i></i><i></i><i></i></span>Executando…</div>';
    const r = await motor.console(ta.value);
    if (!r.ok) { saida.innerHTML = erroHtml(r.erro); return; }
    saida.innerHTML = r.resultados.map((t, i) => tabelaHtml(t, { titulo: r.resultados.length > 1 ? `Comando ${i + 1}` : 'Resultado', limite: 200 })).join('') || '<div class="res-comando">Nada a mostrar.</div>';
  };
  prepararEditor(ta, rodar);
  tela.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'rodar') rodar();
    if (a === 'tabelas') $('#painel-tabelas').classList.add('aberto');
    if (a === 'resetar') {
      await motor.resetarConsole();
      saida.innerHTML = '<div class="res-comando">Banco voltou ao estado original.</div>';
    }
  });
  alvo.append(tela);
}

// ---------- painel de tabelas ----------

async function montarPainelTabelas() {
  const r = await motor.executar(`SELECT c.table_name, c.column_name, c.data_type, c.is_nullable,
      (SELECT string_agg(DISTINCT tc.constraint_type, ',')
         FROM information_schema.key_column_usage k
         JOIN information_schema.table_constraints tc ON tc.constraint_name = k.constraint_name AND tc.table_name = k.table_name
        WHERE k.table_name = c.table_name AND k.column_name = c.column_name) AS chaves,
      (SELECT ccu.table_name FROM information_schema.key_column_usage k
         JOIN information_schema.referential_constraints rc ON rc.constraint_name = k.constraint_name
         JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.unique_constraint_name
        WHERE k.table_name = c.table_name AND k.column_name = c.column_name LIMIT 1) AS referencia
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
    ORDER BY c.table_name, c.ordinal_position`);
  const tabelas = new Map();
  for (const [t, col, tipo, nulo, chaves, ref] of r.ultima.linhas) {
    if (!tabelas.has(t)) tabelas.set(t, []);
    tabelas.get(t).push({ col, tipo, nulo, chaves: chaves || '', ref });
  }
  const ordem = ['editora', 'autor', 'categoria', 'livro', 'livro_autor', 'exemplar', 'usuario', 'usuario_telefone', 'emprestimo', 'multa', 'reserva', 'acesso_log'];
  const painel = $('#painel-tabelas');
  painel.innerHTML = `<header><h3>Tabelas da biblioteca</h3><button class="icone" data-fechar>✕</button></header>
    <p class="nota">PK = chave primária · FK → tabela referenciada · * = NOT NULL. acesso_log tem 20.000 linhas (01/09 a 07/12/2026) e não tem índice além da PK.</p>
    ${ordem.filter((t) => tabelas.has(t)).map((t) => `<div class="tab-def"><div class="tab-nome">${t}</div><ul>${tabelas.get(t).map((c) => `<li>
      <span class="tab-col ${c.chaves.includes('PRIMARY') ? 'pk' : ''}">${c.col}${c.nulo === 'NO' ? '*' : ''}</span>
      <span class="tab-tipo">${c.tipo.replace('character varying', 'varchar').replace('timestamp with time zone', 'timestamptz')}</span>
      ${c.chaves.includes('PRIMARY') ? '<span class="tag pk">PK</span>' : ''}${c.ref ? `<span class="tag fk">FK → ${c.ref}</span>` : ''}${c.chaves.includes('UNIQUE') ? '<span class="tag uq">UNIQUE</span>' : ''}
    </li>`).join('')}</ul></div>`).join('')}`;
  painel.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) painel.classList.remove('aberto'); });
}

// ---------- início ----------

async function iniciar() {
  $('#carregando').innerHTML = `<div class="carregando-caixa">${svg('pensando', 'respirando')}<p>Ligando o PostgreSQL…</p><span class="nota">Primeira vez pode levar alguns segundos.</span></div>`;
  try {
    const seed = await (await fetch('banco/seed.sql')).text();
    motor = await criarMotor(PGlite, seed);
  } catch (e) {
    $('#carregando').innerHTML = `<div class="carregando-caixa">${svg('triste')}<p>Não consegui ligar o PostgreSQL.</p><pre>${esc(e.message || e)}</pre><span class="nota">Abra pelo iniciar.cmd (precisa do servidor local; abrir o index.html direto não funciona).</span></div>`;
    return;
  }
  configurar({ motor, conceitos, unidadeDoExercicio, unidades: UNIDADES, exercicios });
  await montarPainelTabelas();
  $('#carregando').remove();
  document.querySelectorAll('#abas button').forEach((b) => b.addEventListener('click', () => mudarAba(b.dataset.aba)));
  desenhar();
  setInterval(desenharTopo, 60000);
  pwa.iniciarPwa();
  ligarNuvem();
  pwa.aoMudarInstalacao(() => { if (aba === 'progresso') desenhar(); });
}

iniciar();
