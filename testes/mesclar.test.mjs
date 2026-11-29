// Mescla do progresso local com o da nuvem e XP da semana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesclar } from '../js/mesclar.js';
import { xpDaSemana, inicioDaSemana } from '../js/semana.js';

const local = {
  xp: 50,
  xpPorDia: { '2026-11-20': 30, '2026-11-21': 20 },
  diasAtivos: ['2026-11-20', '2026-11-21'],
  licoes: { a: { concluida: true, melhor: 0.8, vezes: 2 }, b: { concluida: false, melhor: 0.4, vezes: 1 } },
  exercicios: { e1: { vistos: 3, acertos: 2, erros: 1, ultimoAt: 200, ultimoCerto: true } },
  masteryByConcept: { c1: { seen: 2, nivel: 1, lastAt: 100 } },
  simulados: [{ at: 10, acertos: 5, total: 20 }],
  testes: { s1: { at: 5, taxa: 0.9, passou: true } },
  som: false,
  ultimaLicao: 'a',
  avatar: { pele: 'clara' },
};
const nuvem = {
  xp: 70,
  xpPorDia: { '2026-11-20': 10, '2026-11-22': 60 },
  diasAtivos: ['2026-11-22', '2026-11-20'],
  licoes: { b: { concluida: true, melhor: 0.7, vezes: 1 }, c: { concluida: true, melhor: 1, vezes: 1 } },
  exercicios: { e1: { vistos: 1, acertos: 0, erros: 1, ultimoAt: 300, ultimoCerto: false } },
  masteryByConcept: { c1: { seen: 5, nivel: 3, lastAt: 50 } },
  simulados: [{ at: 10, acertos: 5, total: 20 }, { at: 20, acertos: 15, total: 20 }],
  testes: { s1: { at: 9, taxa: 0.5, passou: false } },
  som: true,
  avatar: { pele: 'retinta' },
};

test('XP por dia fica com o maior de cada dia, e o total cobre a soma', () => {
  const m = mesclar(local, nuvem);
  assert.deepEqual(m.xpPorDia, { '2026-11-20': 30, '2026-11-21': 20, '2026-11-22': 60 });
  assert.equal(m.xp, 110);
  assert.deepEqual(m.diasAtivos, ['2026-11-20', '2026-11-21', '2026-11-22']);
});

test('lições: concluída em qualquer lado vale, melhor nota e mais vezes', () => {
  const m = mesclar(local, nuvem);
  assert.deepEqual(m.licoes.b, { concluida: true, melhor: 0.7, vezes: 1 });
  assert.deepEqual(m.licoes.a, local.licoes.a);
  assert.deepEqual(m.licoes.c, nuvem.licoes.c);
});

test('exercícios e maestria: fica o registro mais recente', () => {
  const m = mesclar(local, nuvem);
  assert.equal(m.exercicios.e1.ultimoAt, 300);
  assert.equal(m.masteryByConcept.c1.lastAt, 100);
});

test('simulados sem duplicar, testes com o mais recente mas "passou" não se perde', () => {
  const m = mesclar(local, nuvem);
  assert.deepEqual(m.simulados.map((s) => s.at), [10, 20]);
  assert.equal(m.testes.s1.at, 9);
  assert.equal(m.testes.s1.passou, true);
});

test('avatar vem da nuvem, som é deste navegador', () => {
  const m = mesclar(local, nuvem);
  assert.deepEqual(m.avatar, { pele: 'retinta' });
  assert.equal(m.som, false);
  assert.deepEqual(mesclar(local, {}).avatar, { pele: 'clara' });
});

test('idempotente e aguenta lados vazios ou lixo', () => {
  const m = mesclar(local, nuvem);
  assert.deepEqual(mesclar(m, nuvem), m);
  assert.equal(mesclar({}, {}).xp, 0);
  assert.equal(mesclar(null, undefined).xp, 0);
  assert.deepEqual(mesclar(local, null).xpPorDia, local.xpPorDia);
});

test('semana começa na segunda-feira', () => {
  assert.equal(inicioDaSemana(new Date(2026, 10, 29)), '2026-11-23'); // domingo
  assert.equal(inicioDaSemana(new Date(2026, 10, 30)), '2026-11-30'); // segunda
  assert.equal(inicioDaSemana(new Date(2026, 11, 2)), '2026-11-30'); // quarta
});

test('XP da semana soma de segunda até hoje', () => {
  const dias = { '2026-11-22': 100, '2026-11-23': 10, '2026-11-25': 15, '2026-11-29': 5, '2026-11-30': 40 };
  assert.deepEqual(xpDaSemana(dias, new Date(2026, 10, 29, 23, 59)), { semana: '2026-11-23', xp: 30 });
  assert.deepEqual(xpDaSemana(dias, new Date(2026, 10, 30, 0, 1)), { semana: '2026-11-30', xp: 40 });
});
