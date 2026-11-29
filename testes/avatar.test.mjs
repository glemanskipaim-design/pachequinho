// Avatar: catálogo fechado, normalização defensiva (o avatar alheio vem da nuvem) e SVG bem formado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIAS, normalizar, aleatorio, svgAvatar } from '../js/avatar.js';

const ids = (cat) => CATEGORIAS.find((c) => c.id === cat).opcoes.map((o) => o.id);

test('normalizar fica só com as chaves do catálogo e troca valor desconhecido pelo padrão', () => {
  const r = normalizar({ pele: 'retinta', cabelo: 'invalido', extra: 'x', oculos: 42 });
  assert.deepEqual(Object.keys(r).sort(), CATEGORIAS.map((c) => c.id).sort());
  assert.equal(r.pele, 'retinta');
  assert.equal(r.cabelo, ids('cabelo')[0]);
  assert.equal(r.oculos, ids('oculos')[0]);
  assert.ok(!('extra' in r));
});

test('normalizar aguenta null, string e array', () => {
  for (const lixo of [null, undefined, 'abc', [], 7]) assert.deepEqual(normalizar(lixo), normalizar({}));
});

test('texto malicioso nunca chega ao SVG', () => {
  const ataque = '"/><script>alert(1)</script>';
  const cfg = Object.fromEntries(CATEGORIAS.map((c) => [c.id, ataque]));
  const s = svgAvatar(cfg);
  assert.ok(!s.includes('<script'), 'script entrou no SVG');
  assert.ok(!s.includes('alert'), 'texto do atacante entrou no SVG');
});

test('aleatorio sempre dá um avatar válido', () => {
  let semente = 1;
  const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) {
    const a = aleatorio(rnd);
    assert.deepEqual(normalizar(a), a);
  }
});

// Confere aninhamento de tags (sem DOM no Node): toda tag aberta fecha na ordem certa.
function bemFormado(svg) {
  const pilha = [];
  for (const [, fecha, nome, auto] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (auto) continue;
    if (!fecha) pilha.push(nome);
    else if (pilha.pop() !== nome) return false;
  }
  return pilha.length === 0;
}

test('todas as opções de todas as categorias geram SVG bem formado', () => {
  for (const c of CATEGORIAS) {
    for (const o of c.opcoes) {
      for (const base of [{}, { cabelo: 'comprido', acessorio: 'bone' }, { acessorio: 'gorro', expressao: 'deboche' }]) {
        const s = svgAvatar({ ...base, [c.id]: o.id });
        assert.ok(bemFormado(s), `${c.id}=${o.id} com ${JSON.stringify(base)} gerou SVG malformado`);
        assert.ok(!/undefined|NaN/.test(s), `${c.id}=${o.id} tem undefined/NaN`);
      }
    }
  }
});

test('ids de clipPath não se repetem entre avatares na mesma página', () => {
  const a = svgAvatar({}).match(/id="([^"]+)"/g);
  const b = svgAvatar({}).match(/id="([^"]+)"/g);
  assert.ok(a.every((id) => !b.includes(id)));
});
