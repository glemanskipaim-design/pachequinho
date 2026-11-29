// Editor de avatar no modal: prévia grande, uma aba por categoria e as opções em miniatura (formas) ou amostras (cores).
import { CATEGORIAS, svgAvatar, normalizar, aleatorio } from './avatar.js';
import { esc } from './ui.js';
import * as anima from './anima.js';

export function abrirEditorAvatar({ atual, aoSalvar }) {
  const modal = document.querySelector('#modal');
  let cfg = normalizar(atual);
  let categoria = CATEGORIAS[0].id;

  modal.innerHTML = `<div class="modal-caixa editor-avatar">
    <header><h2>Seu avatar</h2><button class="icone" data-fechar aria-label="Fechar">✕</button></header>
    <div class="ea-corpo">
      <div class="ea-previa"><div class="ea-figura"></div><button class="btn-sec" data-a="sortear">🎲 Aleatório</button></div>
      <div class="ea-lado">
        <div class="ea-cats" role="tablist">${CATEGORIAS.map((c) => `<button role="tab" data-cat="${c.id}">${esc(c.nome)}</button>`).join('')}</div>
        <div class="ea-opcoes"></div>
      </div>
    </div>
    <div class="ea-pe"><button class="btn-sec" data-fechar>Cancelar</button><button class="btn" data-a="salvar">Salvar</button></div>
  </div>`;

  const figura = modal.querySelector('.ea-figura');
  const opcoes = modal.querySelector('.ea-opcoes');

  function desenharPrevia(pulsar = false) {
    figura.innerHTML = svgAvatar(cfg, { tamanho: 168 });
    if (pulsar) anima.batida(figura, 1.05, 320);
  }

  function desenharOpcoes() {
    const cat = CATEGORIAS.find((c) => c.id === categoria);
    modal.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cat === categoria)));
    opcoes.className = `ea-opcoes ${cat.tipo === 'cor' ? 'cores' : 'formas'}`;
    opcoes.innerHTML = cat.opcoes.map((o) => {
      const sel = cfg[cat.id] === o.id ? ' sel' : '';
      const miolo = cat.tipo === 'cor'
        ? `<span class="ea-amostra" style="background:${o.cor}"></span>`
        : svgAvatar({ ...cfg, [cat.id]: o.id }, { tamanho: 64 });
      return `<button class="ea-opcao${sel}" data-op="${o.id}" title="${esc(o.nome)}" aria-label="${esc(o.nome)}">${miolo}</button>`;
    }).join('');
  }

  async function fechar() {
    await anima.animar(modal, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in' });
    modal.classList.remove('aberto');
    modal.innerHTML = '';
    modal.onclick = null;
  }

  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest('[data-fechar]')) return fechar();
    const cat = e.target.closest('[data-cat]');
    if (cat) {
      categoria = cat.dataset.cat;
      desenharOpcoes();
      anima.cascata(opcoes.children, { passo: 18, duracao: 260 });
      return;
    }
    const op = e.target.closest('[data-op]');
    if (op) {
      cfg = normalizar({ ...cfg, [categoria]: op.dataset.op });
      desenharPrevia(true);
      desenharOpcoes();
      return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'sortear') {
      cfg = normalizar(aleatorio());
      desenharPrevia(true);
      desenharOpcoes();
    }
    if (a === 'salvar') {
      aoSalvar(cfg);
      fechar();
    }
  };

  desenharPrevia();
  desenharOpcoes();
  modal.classList.add('aberto');
  anima.pop(modal.querySelector('.modal-caixa'), { de: 0.94, duracao: 420 });
}
