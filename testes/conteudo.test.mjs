// Confere o conteúdo inteiro: estrutura de cada exercício e, para os de SQL,
// que o gabarito roda no PostgreSQL (PGlite), passa na própria correção e que o código inicial NÃO passa.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { criarMotor } from '../js/motor-sql.js';
import { UNIDADES, SECOES } from '../js/conteudo/index.js';

const seed = readFileSync(new URL('../banco/seed.sql', import.meta.url), 'utf8');
const motor = await criarMotor(PGlite, seed);
after(() => motor.fechar());

const todos = UNIDADES.flatMap((u) => u.licoes.flatMap((l) => l.exercicios.map((ex) => ({ u, l, ex }))));

test('ids únicos e conceitos declarados', () => {
  const vistos = new Set();
  for (const { u, ex } of todos) {
    assert.ok(!vistos.has(ex.id), `id repetido: ${ex.id}`);
    vistos.add(ex.id);
    assert.ok(u.conceitos[ex.concept], `${ex.id}: conceito "${ex.concept}" não existe em ${u.id}`);
    assert.ok(ex.prompt && ex.prompt.length > 10, `${ex.id}: enunciado vazio`);
  }
  for (const u of UNIDADES) {
    const usados = new Set(u.licoes.flatMap((l) => l.exercicios.map((e) => e.concept)));
    for (const c of Object.keys(u.conceitos)) assert.ok(usados.has(c), `${u.id}: conceito ${c} sem exercício`);
  }
});

// O app é para estudo geral: nada de avaliação, encontro, slide ou professor da disciplina.
const PROIBIDO = /\bAV[12]\b|\bprova\b|Encontro|\bEnc\.|\bslides?\b|o professor|\baula\b|semSlide|encontro:/i;

test('conteúdo e interface não citam avaliação, encontros, slides nem professor', () => {
  const arquivos = [
    ...['index.html', 'README.md', 'js/app.js', 'js/sessao.js', 'js/estado.js', 'js/pachequinho.js', 'js/avatar.js', 'js/editor-avatar.js', 'js/amigos.js', 'js/nuvem.js', 'supabase/schema.sql'],
  ];
  for (const arq of arquivos) {
    const texto = readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');
    const linha = texto.split('\n').find((l) => PROIBIDO.test(l));
    assert.equal(linha, undefined, `${arq} cita: ${linha && linha.trim()}`);
  }
  for (const u of UNIDADES) {
    const texto = JSON.stringify(u);
    const achado = texto.match(new RegExp(`.{0,40}(${PROIBIDO.source}).{0,40}`, 'i'));
    assert.equal(achado, null, `${u.id} cita: ${achado && achado[0]}`);
  }
});

test('todas as unidades estão em alguma seção, uma vez só', () => {
  const ids = SECOES.flatMap((s) => s.unidades.map((u) => u.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, UNIDADES.length);
});

test('estrutura por tipo', () => {
  for (const { ex } of todos) {
    if (ex.type === 'mc') {
      assert.ok(ex.opcoes.length >= 2, `${ex.id}: poucas opções`);
      assert.equal(ex.opcoes.filter((o) => o.ok).length, 1, `${ex.id}: precisa de exatamente 1 opção certa`);
      for (const o of ex.opcoes) assert.ok(o.por, `${ex.id}: opção sem explicação ("${o.t}")`);
    } else if (ex.type === 'fill') {
      assert.ok(ex.answers && ex.answers.length, `${ex.id}: sem respostas`);
    } else if (ex.type === 'order') {
      assert.ok(ex.pieces && ex.pieces.length >= 3, `${ex.id}: poucas peças`);
      assert.equal(new Set(ex.pieces).size, ex.pieces.length, `${ex.id}: peças repetidas`);
    } else if (ex.type === 'sql') {
      assert.ok(ex.solution && ex.starter !== undefined, `${ex.id}: sem gabarito/starter`);
    } else {
      assert.fail(`${ex.id}: tipo desconhecido ${ex.type}`);
    }
  }
});

for (const { ex } of todos.filter((t) => t.ex.type === 'sql')) {
  test(`SQL ${ex.id}`, async () => {
    const g = await motor.gabarito(ex);
    assert.ok(g.ok, `${ex.id}: gabarito com erro: ${g.erro && g.erro.mensagem}`);
    assert.ok(g.ultima && g.ultima.colunas.length, `${ex.id}: gabarito não devolve tabela`);
    assert.ok(g.ultima.linhas.length > 0 || ex.vazioOk, `${ex.id}: gabarito devolve 0 linhas`);
    const certo = await motor.corrigir(ex, ex.solution);
    assert.ok(certo.certo, `${ex.id}: gabarito não passa na correção (${certo.motivo || certo.erro?.mensagem})`);
    if (ex.starter && ex.starter.trim()) {
      const inicial = await motor.corrigir(ex, ex.starter);
      assert.ok(!inicial.certo, `${ex.id}: o código inicial já passa`);
    }
    for (const alt of ex.alternativas || []) {
      const r = await motor.corrigir(ex, alt);
      assert.ok(r.certo, `${ex.id}: solução alternativa não passa: ${alt} (${r.motivo || r.erro?.mensagem})`);
    }
    for (const errada of ex.erradas || []) {
      const r = await motor.corrigir(ex, errada);
      assert.ok(!r.certo, `${ex.id}: solução errada passou: ${errada}`);
    }
  });
}

test('áudios do Guia em dia com o texto (senão: npm run vozes)', async () => {
  const { createHash } = await import('node:crypto');
  const { existsSync } = await import('node:fs');
  const { paraFala, ABERTURAS } = await import('../js/voz.js');
  const manifesto = JSON.parse(readFileSync(new URL('../audio/manifest.json', import.meta.url), 'utf8'));
  const hash = (t) => createHash('sha1').update(t).digest('hex').slice(0, 12);
  const esperado = [
    ...ABERTURAS.map((t, i) => [`abertura-${i}`, hash(t)]),
    ...UNIDADES.flatMap((u) => u.guia.map((g, i) => [`${u.id}-${i}`, hash(paraFala(g))])),
  ];
  for (const [id, h] of esperado) {
    assert.equal(manifesto[id], h, `áudio ${id} desatualizado ou ausente: rode npm run vozes`);
    assert.ok(existsSync(new URL(`../audio/${id}.mp3`, import.meta.url)), `falta audio/${id}.mp3: rode npm run vozes`);
  }
});
