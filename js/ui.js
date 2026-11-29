// Pequenos utilitários de interface.
export function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function celula(v) {
  if (v === null || v === undefined) return '<td class="nulo">NULL</td>';
  if (typeof v === 'boolean') return `<td class="bool">${v}</td>`;
  if (v instanceof Date) return `<td>${esc(v.toISOString())}</td>`;
  if (typeof v === 'object') return `<td>${esc(JSON.stringify(v))}</td>`;
  return `<td>${esc(v)}</td>`;
}

export function tabelaHtml(tabela, { titulo = '', limite = 60 } = {}) {
  if (!tabela) return '';
  if (!tabela.colunas.length) {
    const n = tabela.afetadas;
    return `<div class="res-comando">${titulo ? `<b>${esc(titulo)}</b> · ` : ''}comando executado${n ? ` (${n} linha${n === 1 ? '' : 's'} afetada${n === 1 ? '' : 's'})` : ''}</div>`;
  }
  const linhas = tabela.linhas.slice(0, limite);
  const resto = tabela.linhas.length - linhas.length;
  return `<div class="res-tabela">
    ${titulo ? `<div class="res-titulo">${esc(titulo)} <span>${tabela.linhas.length} linha${tabela.linhas.length === 1 ? '' : 's'}</span></div>` : ''}
    <div class="res-rolagem"><table>
      <thead><tr>${tabela.colunas.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${linhas.map((l) => `<tr>${l.map(celula).join('')}</tr>`).join('') || `<tr><td class="vazio" colspan="${tabela.colunas.length}">(nenhuma linha)</td></tr>`}</tbody>
    </table></div>
    ${resto > 0 ? `<div class="res-mais">+ ${resto} linha${resto === 1 ? '' : 's'}</div>` : ''}
  </div>`;
}

export function erroHtml(erro) {
  if (!erro) return '';
  return `<div class="res-erro"><div class="res-erro-msg"><b>ERRO${erro.codigo ? ` ${esc(erro.codigo)}` : ''}:</b> ${esc(erro.mensagem)}</div>
    ${erro.dica ? `<div class="res-erro-dica">${esc(erro.dica)}</div>` : ''}</div>`;
}

export function formatarDuracao(ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return 'menos de 1 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  if (h < 24) return resto ? `${h} h ${resto} min` : `${h} h`;
  return `${Math.round(h / 24)} dia(s)`;
}

// Editor simples: Tab insere 2 espaços, Ctrl+Enter dispara aoExecutar.
export function prepararEditor(textarea, aoExecutar) {
  const ajustar = () => {
    textarea.style.height = 'auto';
    textarea.style.height = Math.max(140, textarea.scrollHeight + 4) + 'px';
  };
  textarea.addEventListener('input', ajustar);
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b, value } = textarea;
      textarea.value = value.slice(0, a) + '  ' + value.slice(b);
      textarea.selectionStart = textarea.selectionEnd = a + 2;
      ajustar();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      aoExecutar();
    }
  });
  requestAnimationFrame(ajustar);
}
