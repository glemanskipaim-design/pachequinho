// Aba Amigos: entrar/criar conta, seu perfil, buscar e seguir pessoas, ranking (semana/total, todos/seguindo).
// Tudo que vem de outra pessoa passa por esc() (texto) e pelo normalizar() do avatar (dentro do svgAvatar).
import * as nuvem from './nuvem.js';
import { svgAvatar } from './avatar.js';
import { balao } from './pachequinho.js';
import { esc, el } from './ui.js';
import * as anima from './anima.js';

const MEDALHA = ['🥇', '🥈', '🥉'];
const prefs = { periodo: 'semana', filtro: 'todos', modoConta: 'entrar' };

// ctx: { estado, abrirEditor(), aoEntrar(): Promise, redesenhar() }
export function telaAmigos(alvo, ctx) {
  const tela = el('<div class="tela-estreita amigos"></div>');
  alvo.append(tela);
  if (!nuvem.configurada()) {
    tela.innerHTML = `<div class="cartao"><div class="dica-rotulo">Amigos e ranking</div>
      ${balao('rankingSozinho', 'deboche')}
      <p class="nota">A nuvem ainda não foi ligada neste site, então por enquanto é só você e eu. O resto do app funciona normal.</p></div>`;
    return;
  }
  tela.innerHTML = '<div class="cartao amigos-carregando"><p class="nota">Falando com a nuvem…</p></div>';
  nuvem.usuarioAtual()
    .then((perfil) => (perfil ? telaLogado(tela, ctx, perfil) : telaConta(tela, ctx)))
    .catch((e) => {
      tela.innerHTML = `<div class="cartao"><div class="dica-rotulo">Amigos e ranking</div>${balao('rankingSozinho', 'triste')}
        <p class="nota">${esc(e.message)}</p><button class="btn-sec" data-a="tentar">Tentar de novo</button></div>`;
      tela.querySelector('[data-a=tentar]').onclick = () => ctx.redesenhar();
    });
}

function telaConta(tela, ctx) {
  const criar = prefs.modoConta === 'criar';
  tela.innerHTML = `<div class="cartao conta">
    <div class="conta-abas" role="tablist">
      <button role="tab" data-modo="entrar" aria-selected="${!criar}">Entrar</button>
      <button role="tab" data-modo="criar" aria-selected="${criar}">Criar conta</button>
    </div>
    ${balao('conta', 'deboche')}
    <form class="conta-form" autocomplete="on">
      <label>@usuario<input name="usuario" required minlength="3" maxlength="21" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="ex.: maria_silva"></label>
      ${criar ? '<label>Nome que aparece no ranking<input name="nome" required maxlength="30" autocomplete="nickname" placeholder="ex.: Maria"></label>' : ''}
      <label>Senha<input name="senha" type="password" required minlength="6" autocomplete="${criar ? 'new-password' : 'current-password'}"></label>
      ${criar ? '<p class="nota">Sem e-mail: anote a senha, porque não tem como recuperar. Seu progresso deste navegador vai junto para a conta.</p>' : '<p class="nota">Ao entrar, o progresso deste navegador e o da conta se juntam; nada se perde.</p>'}
      <div class="conta-erro" role="alert"></div>
      <button class="btn" type="submit">${criar ? 'Criar conta' : 'Entrar'}</button>
    </form>
  </div>`;
  tela.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
    prefs.modoConta = b.dataset.modo;
    telaConta(tela, ctx);
  }));
  const form = tela.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    const botao = form.querySelector('[type=submit]');
    const erro = form.querySelector('.conta-erro');
    botao.disabled = true;
    erro.textContent = '';
    try {
      if (criar) await nuvem.cadastrar(dados);
      else await nuvem.entrar(dados);
      await ctx.aoEntrar();
    } catch (err) {
      erro.textContent = err.message;
      anima.tremor(form);
      botao.disabled = false;
    }
  });
}

async function telaLogado(tela, ctx, perfil) {
  const st = ctx.estado.get();
  tela.innerHTML = `<div class="cartao perfil-cartao">
      <div class="perfil-avatar">${svgAvatar(st.avatar, { tamanho: 76 })}</div>
      <div class="perfil-info"><b>${esc(perfil.nome)}</b><span class="nota">@${esc(perfil.usuario)}</span><span class="nota perfil-seguindo"></span></div>
      <div class="perfil-botoes"><button class="btn-sec" data-a="avatar">Editar avatar</button><button class="btn-sec" data-a="sair">Sair</button></div>
    </div>
    <div class="cartao">
      <div class="dica-rotulo">Encontrar pessoas</div>
      <input class="busca" type="search" placeholder="Buscar @usuario" autocapitalize="none" spellcheck="false" aria-label="Buscar @usuario">
      <ul class="lista-pessoas busca-res"></ul>
    </div>
    <div class="cartao ranking-cartao">
      <div class="ranking-topo">
        <div class="dica-rotulo">Ranking</div>
        <div class="segmentos">
          <button data-periodo="semana">Semana</button><button data-periodo="total">Total</button>
        </div>
        <div class="segmentos">
          <button data-filtro="todos">Todos</button><button data-filtro="seguindo">Seguindo</button>
        </div>
      </div>
      <div class="ranking-fala"></div>
      <ol class="lista-pessoas ranking-lista"><li class="nota">Carregando…</li></ol>
    </div>`;

  let segue = new Set();
  const marcarSeguindo = () => { tela.querySelector('.perfil-seguindo').textContent = `seguindo ${segue.size}`; };

  const linhaPessoa = (p, { posicao = null, coluna = null } = {}) => {
    const eu = p.id === perfil.id;
    const botao = eu ? '' : segue.has(p.id)
      ? `<button class="btn-sec seguindo" data-deixar="${esc(p.id)}">Seguindo</button>`
      : `<button class="btn-sec" data-seguir="${esc(p.id)}">Seguir</button>`;
    const pos = posicao ? `<span class="pos">${posicao <= 3 ? MEDALHA[posicao - 1] : posicao}</span>` : '';
    const xp = coluna ? `<span class="xp">${Number(p[coluna]) || 0} XP</span>` : `<span class="nota">${Number(p.xp_total) || 0} XP</span>`;
    return `<li class="${eu ? 'eu' : ''}">${pos}${svgAvatar(p.avatar, { tamanho: 40 })}
      <span class="quem"><b>${esc(p.nome)}${eu ? ' (você)' : ''}</b><span class="nota">@${esc(p.usuario)}${p.sequencia ? ` · 🔥 ${Number(p.sequencia)}` : ''}</span></span>
      ${xp}${coluna ? '' : botao}</li>`;
  };

  async function desenharRanking() {
    tela.querySelectorAll('[data-periodo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.periodo === prefs.periodo)));
    tela.querySelectorAll('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === prefs.filtro)));
    const lista = tela.querySelector('.ranking-lista');
    try {
      const r = await nuvem.ranking(prefs);
      const itens = r.linhas.map((p, i) => linhaPessoa(p, { posicao: i + 1, coluna: r.coluna }));
      if (!r.linhas.some((p) => p.id === perfil.id) && r.minhaLinha) {
        itens.push(`<li class="reticencias nota">…</li>${linhaPessoa(r.minhaLinha, { posicao: r.posicao, coluna: r.coluna })}`);
      }
      lista.innerHTML = itens.join('');
      anima.cascata(lista.children, { passo: 30, duracao: 300 });
      const sozinho = r.linhas.length <= 1;
      const contexto = sozinho ? 'rankingSozinho' : r.posicao === 1 ? 'rankingTopo' : r.posicao <= Math.ceil(r.linhas.length / 2) ? 'rankingMeio' : 'rankingFundo';
      tela.querySelector('.ranking-fala').innerHTML = balao(contexto, r.posicao === 1 && !sozinho ? 'surpreso' : 'deboche');
    } catch (e) {
      lista.innerHTML = `<li class="nota">${esc(e.message)}</li>`;
    }
  }

  let buscaTimer = null;
  tela.querySelector('.busca').addEventListener('input', (e) => {
    clearTimeout(buscaTimer);
    buscaTimer = setTimeout(async () => {
      const res = tela.querySelector('.busca-res');
      try {
        const achados = await nuvem.buscar(e.target.value);
        res.innerHTML = achados.length ? achados.map((p) => linhaPessoa(p)).join('')
          : e.target.value.trim().length >= 2 ? '<li class="nota">Ninguém com esse @usuario. Ainda.</li>' : '';
      } catch (err) {
        res.innerHTML = `<li class="nota">${esc(err.message)}</li>`;
      }
    }, 300);
  });

  tela.addEventListener('click', async (e) => {
    const alvo = e.target.closest('button');
    if (!alvo) return;
    if (alvo.dataset.a === 'avatar') return ctx.abrirEditor();
    if (alvo.dataset.a === 'sair') {
      await nuvem.sair();
      return ctx.redesenhar();
    }
    if (alvo.dataset.periodo) { prefs.periodo = alvo.dataset.periodo; return desenharRanking(); }
    if (alvo.dataset.filtro) { prefs.filtro = alvo.dataset.filtro; return desenharRanking(); }
    const seguirId = alvo.dataset.seguir;
    const deixarId = alvo.dataset.deixar;
    if (!seguirId && !deixarId) return;
    alvo.disabled = true;
    try {
      if (seguirId) { await nuvem.seguir(seguirId); segue.add(seguirId); } else { await nuvem.deixarDeSeguir(deixarId); segue.delete(deixarId); }
      marcarSeguindo();
      tela.querySelector('.busca').dispatchEvent(new Event('input'));
      desenharRanking();
    } catch (err) {
      alvo.disabled = false;
      alvo.title = err.message;
      anima.tremor(alvo);
    }
  });

  try {
    segue = await nuvem.seguindo();
  } catch { /* segue vazio: a lista ainda aparece */ }
  marcarSeguindo();
  desenharRanking();
}
